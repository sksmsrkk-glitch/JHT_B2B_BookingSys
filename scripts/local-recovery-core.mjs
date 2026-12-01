import fs from 'node:fs';
import path from 'node:path';
import {createHash, randomUUID} from 'node:crypto';
import {DatabaseSync, backup} from 'node:sqlite';
import {createRequire} from 'node:module';

const require = createRequire(import.meta.url);
const FORMAT = 'jht-local-recovery/1';
const MAX_FILES = 100000, MAX_BYTES = 16 * 1024 ** 3;
const hash = value => createHash('sha256').update(value).digest('hex');
const sqlName = name => '"' + name.replaceAll('"', '""') + '"';
const canonicalSql = text => (text ?? '').replaceAll('\r\n', '\n');
const sqlitePath = file => path.toNamespacedPath(path.resolve(file));
const auxiliary = name => /\.sqlite-(?:shm|wal|journal)$/.test(name);
const parse = file => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
const fail = (code, message = code) => { throw Object.assign(new Error(message), {code}); };
const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function inside(root, target, allowRoot = false) {
  const relative = path.relative(path.resolve(root), path.resolve(target));
  if ((!allowRoot && !relative) || relative.startsWith('..') || path.isAbsolute(relative)) fail('RECOVERY_PATH');
  return path.resolve(target);
}
function noLinks(root, target) {
  inside(root, target, true);
  let current = path.resolve(root);
  if (fs.lstatSync(current).isSymbolicLink()) fail('RECOVERY_LINK');
  for (const part of path.relative(current, path.resolve(target)).split(path.sep).filter(Boolean)) {
    current = path.join(current, part);
    if (fs.existsSync(current) && fs.lstatSync(current).isSymbolicLink()) fail('RECOVERY_LINK');
  }
}
function relativePath(value) {
  if (typeof value !== 'string' || !value || value.includes('\\') || value.includes(':') || value.includes('\0') || path.posix.isAbsolute(value) || value.split('/').some(x => !x || x === '.' || x === '..')) fail('RECOVERY_PATH');
  return value;
}
function fileAt(root, relative) {
  const target = inside(root, path.resolve(root, relativePath(relative)));
  noLinks(root, target);
  return target;
}
function writeExclusive(file, value) {
  const fd = fs.openSync(file, 'wx');
  try { fs.writeFileSync(fd, typeof value === 'string' ? value : JSON.stringify(value, null, 2) + '\n'); fs.fsyncSync(fd); }
  finally { fs.closeSync(fd); }
}
export function recoveryContext(workspace = process.cwd()) {
  const project = fs.realpathSync(workspace), runtime = path.join(project, '.sites-runtime');
  if (!fs.existsSync(runtime)) fail('RECOVERY_WORKSPACE');
  noLinks(project, runtime);
  return {project, runtime, root: path.join(runtime, 'recovery'), wrangler: require('wrangler/package.json').version};
}
function stopped(runtime) {
  if (runtime.mode !== 'api-off' || runtime.sanitized !== true || runtime.mailAndAIConfigured !== false || runtime.inspectorUrl !== null || !Number.isSafeInteger(runtime.pid) || runtime.pid <= 0 || !runtime.runtimeId) fail('RECOVERY_RUNTIME');
  try { process.kill(runtime.pid, 0); }
  catch (error) { if (error.code === 'ESRCH') return; fail('RECOVERY_PROCESS_UNVERIFIED'); }
  fail('RECOVERY_WORKER_RUNNING', 'Stop the owned local Worker before taking a snapshot.');
}
function migrationProfile(context) {
  const dir = path.join(context.project, 'drizzle');
  const files = fs.readdirSync(dir).filter(n => /^\d{4}.*\.sql$/.test(n)).sort();
  if (!files.length) fail('RECOVERY_SCHEMA');
  const migrations = files.map(name => ({name, sha256: hash(canonicalSql(fs.readFileSync(path.join(dir, name), 'utf8')))}));
  const db = new DatabaseSync(':memory:');
  try {
    for (const name of files) db.exec(fs.readFileSync(path.join(dir, name), 'utf8'));
    return {migrations, digest: hash(JSON.stringify(migrations)), objects: schemaObjects(db, true)};
  } finally { db.close(); }
}
function schemaObjects(db, domainOnly = false) {
  return db.prepare("SELECT type,name,sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY type,name").all()
    .filter(row => !domainOnly || !row.name.startsWith('_cf_'))
    .map(row => ({type: row.type, name: row.name, sha256: hash(canonicalSql(row.sql))}));
}
function encoded(value) {
  if (typeof value === 'bigint') return ['integer', value.toString()];
  if (value instanceof Uint8Array) return ['blob', Buffer.from(value).toString('base64')];
  return [value === null ? 'null' : typeof value, value];
}
function databaseAudit(file) {
  const db = new DatabaseSync(sqlitePath(file), {readOnly: true});
  try {
    const integrity = db.prepare('PRAGMA integrity_check').all();
    if (integrity.length !== 1 || Object.values(integrity[0])[0] !== 'ok') fail('RECOVERY_SQLITE_INTEGRITY');
    if (db.prepare('PRAGMA foreign_key_check').all().length) fail('RECOVERY_FOREIGN_KEYS');
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all().map(({name}) => {
      const columns = db.prepare('PRAGMA table_info(' + sqlName(name) + ')').all().map(c => c.name);
      if (!columns.length) fail('RECOVERY_SQLITE_SCHEMA');
      const rows = db.prepare('SELECT * FROM ' + sqlName(name) + ' ORDER BY ' + columns.map(c => sqlName(c) + ' COLLATE BINARY').join(','));
      rows.setReadBigInts(true);
      const digest = createHash('sha256'); let count = 0;
      for (const row of rows.iterate()) { digest.update(JSON.stringify(columns.map(c => encoded(row[c]))) + '\n'); count++; }
      return {name, rows: count, sha256: digest.digest('hex')};
    });
    return {objects: schemaObjects(db), tables, integrity: 'ok', foreignKeyViolations: 0};
  } finally { db.close(); }
}
async function fileHash(file) {
  const digest = createHash('sha256');
  for await (const chunk of fs.createReadStream(file)) digest.update(chunk);
  return digest.digest('hex');
}
async function inventory(root, {source = false} = {}) {
  const names = [];
  function walk(dir) {
    noLinks(root, dir);
    for (const item of fs.readdirSync(dir, {withFileTypes: true})) {
      const file = path.join(dir, item.name);
      if (item.isSymbolicLink()) fail('RECOVERY_LINK');
      if (item.isDirectory()) walk(file);
      else if (item.isFile()) {
        const relative = path.relative(root, file).replaceAll('\\', '/');
        if (source && (/\.sqlite-shm$/.test(relative) || /\.sqlite-(?:wal|journal)$/.test(relative) && fs.statSync(file).size === 0)) continue;
        if (/^(?:\.env(?:\..*)?|\.dev\.vars)$/i.test(item.name)) fail('RECOVERY_SECRET_FILE');
        names.push(relative);
      } else fail('RECOVERY_FILE_TYPE');
    }
  }
  walk(root); names.sort();
  if (names.length > MAX_FILES) fail('RECOVERY_SIZE');
  const entries = []; let bytes = 0;
  for (const name of names) {
    const file = fileAt(root, name), size = fs.statSync(file).size;
    bytes += size; if (bytes > MAX_BYTES) fail('RECOVERY_SIZE');
    entries.push({path: name, bytes: size, sha256: await fileHash(file)});
  }
  return entries;
}
function ownedFixture(context, manifestPath, runtimePath) {
  const manifestFile = inside(context.runtime, path.resolve(manifestPath)), runtimeFile = inside(context.runtime, path.resolve(runtimePath));
  noLinks(context.runtime, manifestFile); noLinks(context.runtime, runtimeFile);
  const fixture = parse(manifestFile), runtime = parse(runtimeFile), folder = inside(context.runtime, path.resolve(fixture.folder));
  if (path.dirname(manifestFile) !== folder && path.basename(manifestFile) !== 'regression-current.json' || !path.basename(folder).startsWith('regression-') || path.resolve(fixture.persistTo) !== path.join(folder, 'state') || path.resolve(fixture.sqlFile) !== path.join(folder, 'schema.sql') || path.resolve(runtime.persistTo) !== path.resolve(fixture.persistTo)) fail('RECOVERY_FIXTURE');
  noLinks(context.runtime, fixture.persistTo); stopped(runtime);
  noLinks(context.runtime, path.join(folder, 'worker/wrangler.json')); noLinks(context.runtime, path.join(folder, 'worker/.dev.vars')); noLinks(context.runtime, fixture.sqlFile);
  const config = parse(path.join(folder, 'worker/wrangler.json'));
  if (!config.name?.startsWith('jht-local-') || !equal(config.vars, {ADMIN_USER_IDS: 'qa-admin'}) || config.env || fs.readFileSync(path.join(folder, 'worker/.dev.vars'), 'utf8') !== '' || config.d1_databases?.length !== 1 || config.r2_buckets?.length !== 1 || [...config.d1_databases, ...config.r2_buckets].some(b => b.remote !== false)) fail('RECOVERY_LOCAL_BINDINGS');
  const d1 = 'v3/d1/miniflare-D1DatabaseObject', r2 = 'v3/r2/miniflare-R2BucketObject';
  const dbFile = dir => fs.readdirSync(path.join(fixture.persistTo, dir)).filter(n => /^[a-f0-9]{64}\.sqlite$/.test(n));
  const domain = dbFile(d1), objects = dbFile(r2), bucket = config.r2_buckets[0].bucket_name;
  if (domain.length !== 1 || objects.length !== 1 || !/^[a-z0-9][a-z0-9-]{0,100}$/.test(bucket)) fail('RECOVERY_STORAGE_LAYOUT');
  return {fixture, runtime, layout: {domainDatabase: 'state/' + d1 + '/' + domain[0], objectDatabase: 'state/' + r2 + '/' + objects[0], objectBlobs: 'state/v3/r2/' + bucket + '/blobs'}};
}
function validateLayout(layout) {
  if (!layout || !/^state\/v3\/d1\/miniflare-D1DatabaseObject\/[a-f0-9]{64}\.sqlite$/.test(layout.domainDatabase ?? '') || !/^state\/v3\/r2\/miniflare-R2BucketObject\/[a-f0-9]{64}\.sqlite$/.test(layout.objectDatabase ?? '') || !/^state\/v3\/r2\/[a-z0-9][a-z0-9-]{0,100}\/blobs$/.test(layout.objectBlobs ?? '')) fail('RECOVERY_STORAGE_LAYOUT');
}
function references(root, layout, files) {
  const db = new DatabaseSync(sqlitePath(fileAt(root, layout.objectDatabase)), {readOnly: true}), entries = new Map(files.map(f => [f.path, f]));
  let count = 0;
  try {
    for (const table of ['_mf_objects', '_mf_multipart_parts']) {
      const columns = db.prepare('PRAGMA table_info(' + sqlName(table) + ')').all().map(x => x.name);
      if (!columns.includes('blob_id') || !columns.includes('size')) fail('RECOVERY_STORAGE_LAYOUT');
      for (const row of db.prepare('SELECT blob_id,size FROM ' + sqlName(table) + ' WHERE blob_id IS NOT NULL').all()) {
        if (typeof row.blob_id !== 'string' || !/^[a-zA-Z0-9_-]{1,200}$/.test(row.blob_id)) fail('RECOVERY_BLOB_REFERENCE');
        const file = entries.get(layout.objectBlobs + '/' + row.blob_id);
        if (!file || file.bytes !== row.size) fail('RECOVERY_BLOB_REFERENCE');
        count++;
      }
    }
    return {references: count};
  } finally { db.close(); }
}
function documentReferences(root, layout, files) {
  const domain = new DatabaseSync(sqlitePath(fileAt(root, layout.domainDatabase)), {readOnly: true}), objects = new DatabaseSync(sqlitePath(fileAt(root, layout.objectDatabase)), {readOnly: true});
  try {
    const entries = new Map(files.map(f => [f.path, f])), keys = new Map(objects.prepare('SELECT key,blob_id,size FROM _mf_objects').all().map(row => [row.key, row]));
    const queries = [
      ['booking_documents', "SELECT confirmation_key key,confirmation_hash sha256,confirmation_size bytes FROM booking_documents WHERE status='READY' UNION ALL SELECT invoice_key,invoice_hash,invoice_size FROM booking_documents WHERE status='READY'"],
      ['order_documents', "SELECT confirmation_key key,confirmation_hash sha256,confirmation_size bytes FROM order_documents WHERE status='READY' AND allow_confirmation=1 UNION ALL SELECT invoice_key,invoice_hash,invoice_size FROM order_documents WHERE status='READY' AND allow_invoice=1"],
      ...['agent_vouchers', 'supplier_vouchers', 'financial_notes', 'ticket_documents', 'voucher_finance_prints'].map(table => [table, 'SELECT object_key key,sha256,bytes FROM ' + table + " WHERE status='READY'"]),
      ['financial_note_invoice_links', 'SELECT object_key key,sha256,bytes FROM financial_note_invoice_links'],
      ['order_quote_content', "SELECT json_extract(p.value,'$.objectKey') key,json_extract(p.value,'$.sha256') sha256,json_extract(p.value,'$.bytes') bytes,q.id snapshot_quote_id FROM order_quotes q JOIN json_each(q.document,'$.contentSnapshots') p WHERE json_extract(q.document,'$.contentSnapshotFormat')='JHT_ORDER_QUOTE_CONTENT_V1'"],
      ['order_document_snapshots', "SELECT json_extract(p.value,'$.objectKey') key,json_extract(p.value,'$.sha256') sha256,json_extract(p.value,'$.bytes') bytes,d.order_id snapshot_order_id FROM order_documents d JOIN json_each(d.order_snapshot,'$.parts') p WHERE json_extract(d.order_snapshot,'$.format')='JHT_ORDER_DOCUMENT_PARTS_V1' UNION ALL SELECT json_extract(p.value,'$.objectKey'),json_extract(p.value,'$.sha256'),json_extract(p.value,'$.bytes'),a.order_id FROM order_document_archives a JOIN json_each(json_extract(a.record,'$.order_snapshot'),'$.parts') p WHERE json_extract(json_extract(a.record,'$.order_snapshot'),'$.format')='JHT_ORDER_DOCUMENT_PARTS_V1'"]
    ];
    return queries.map(([table, query]) => {
      const rows = domain.prepare(query).all();
      for (const row of rows) {
        if (table === 'order_quote_content' && (!/^[a-zA-Z0-9_-]{1,80}$/.test(row.snapshot_quote_id) || !/^[a-f0-9]{64}$/.test(row.sha256) || !Number.isSafeInteger(row.bytes) || row.bytes < 2 || row.bytes > 2000000 || row.key !== 'order-quote-product-content/' + row.snapshot_quote_id + '/' + row.sha256 + '.json')) fail('RECOVERY_DOCUMENT_REFERENCE');
        if (table === 'order_document_snapshots' && (!/^[a-zA-Z0-9_-]{1,100}$/.test(row.snapshot_order_id) || !/^[a-f0-9]{64}$/.test(row.sha256) || !Number.isSafeInteger(row.bytes) || row.bytes < 1 || row.bytes > 2000000 || row.key !== 'order-document-snapshots/' + row.snapshot_order_id + '/' + row.sha256 + '.json')) fail('RECOVERY_DOCUMENT_REFERENCE');
        const object = keys.get(row.key), file = object && entries.get(layout.objectBlobs + '/' + object.blob_id);
        if (!file || object.size !== row.bytes || file.bytes !== row.bytes || file.sha256 !== row.sha256) fail('RECOVERY_DOCUMENT_REFERENCE');
      }
      return {table, references: rows.length};
    });
  } finally { domain.close(); objects.close(); }
}
function reserve(context, prefix) {
  fs.mkdirSync(context.root, {recursive: true}); noLinks(context.runtime, context.root);
  const dir = inside(context.root, path.join(context.root, prefix + randomUUID()));
  fs.mkdirSync(dir); writeExclusive(path.join(dir, 'INCOMPLETE.json'), {format: FORMAT, createdAt: new Date().toISOString()});
  return dir;
}
function complete(root, name, document) {
  const bytes = JSON.stringify(document, null, 2) + '\n', sha256 = hash(bytes);
  writeExclusive(path.join(root, name), bytes);
  writeExclusive(path.join(root, 'COMPLETE.json'), {format: FORMAT, manifest: name, sha256});
  fs.unlinkSync(path.join(root, 'INCOMPLETE.json'));
  return sha256;
}
function schemaMatches(audit, profile) {
  const objects = audit.objects.filter(o => !o.name.startsWith('_cf_'));
  if (!equal(objects, profile.objects)) fail('RECOVERY_SCHEMA_MISMATCH');
}
// Database validation uses an expendable copy: SQLite may create WAL/SHM files
// even for read-only connections. Verification must not alter a sealed snapshot.
function detachedAudit(context, file) {
  const scratch = reserve(context, 'verify-'), copy = path.join(scratch, 'database.sqlite');
  try { fs.copyFileSync(file, copy, fs.constants.COPYFILE_EXCL); return databaseAudit(copy); }
  finally { noLinks(context.root, scratch); inside(context.root, scratch); fs.rmSync(scratch, {recursive: true, force: true}); }
}
function detachedReferences(context, root, layout, files) {
  const scratch = reserve(context, 'verify-');
  try {
    for (const relative of [layout.objectDatabase, layout.domainDatabase]) {
      const copy = fileAt(scratch, relative);
      fs.mkdirSync(path.dirname(copy), {recursive: true}); fs.copyFileSync(fileAt(root, relative), copy, fs.constants.COPYFILE_EXCL);
    }
    return {...references(scratch, layout, files), documents: documentReferences(scratch, layout, files)};
  } finally { noLinks(context.root, scratch); inside(context.root, scratch); fs.rmSync(scratch, {recursive: true, force: true}); }
}
const sortedFiles = files => [...files].sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
async function checkFileSet(root, files, markers) {
  const actual = (await inventory(root)).filter(f => !markers.includes(f.path));
  if (!equal(actual, sortedFiles(files))) fail('RECOVERY_FILE_SET');
}
export async function captureLocalSnapshot({context = recoveryContext(), fixtureManifest, runtimeManifest, onProgress = () => {}}) {
  const source = ownedFixture(context, fixtureManifest, runtimeManifest), profile = migrationProfile(context);
  if (source.fixture.migrationFiles !== profile.migrations.length) fail('RECOVERY_SCHEMA_MISMATCH');
  const sourceSchemaHash = await fileHash(source.fixture.sqlFile), before = await inventory(source.fixture.persistTo, {source: true}), output = reserve(context, 'snapshot-'), databases = [];
  try {
    for (const entry of before) {
      if (auxiliary(entry.path)) continue;
      const from = fileAt(source.fixture.persistTo, entry.path), relative = 'state/' + entry.path, to = fileAt(output, relative);
      fs.mkdirSync(path.dirname(to), {recursive: true});
      if (entry.path.endsWith('.sqlite')) {
        const sourceAudit = databaseAudit(from), db = new DatabaseSync(sqlitePath(from), {readOnly: true});
        try { await backup(db, sqlitePath(to)); } finally { db.close(); }
        const audit = detachedAudit(context, to);
        if (!equal(sourceAudit, audit)) fail('RECOVERY_DATABASE_CHANGED');
        if (relative === source.layout.domainDatabase) schemaMatches(audit, profile);
        databases.push({path: relative, ...audit});
      } else fs.copyFileSync(from, to, fs.constants.COPYFILE_EXCL);
      await onProgress({phase: 'capture', copied: relative});
    }
    fs.copyFileSync(source.fixture.sqlFile, path.join(output, 'schema.sql'), fs.constants.COPYFILE_EXCL);
    const after = await inventory(source.fixture.persistTo, {source: true});
    stopped(source.runtime);
    if (!equal(before, after) || await fileHash(source.fixture.sqlFile) !== sourceSchemaHash || await fileHash(path.join(output, 'schema.sql')) !== sourceSchemaHash || migrationProfile(context).digest !== profile.digest) fail('RECOVERY_SOURCE_CHANGED');
    const files = (await inventory(output)).filter(f => f.path !== 'INCOMPLETE.json');
    const objectReferences = detachedReferences(context, output, source.layout, files);
    await checkFileSet(output, files, ['INCOMPLETE.json']);
    const manifest = {format: FORMAT, createdAt: new Date().toISOString(), producer: {node: process.versions.node, wrangler: context.wrangler}, scope: 'OWNED_SYNTHETIC_LOCAL_ONLY', source: {fixtureFolder: source.fixture.folder, runtimeId: source.runtime.runtimeId, stoppedPid: source.runtime.pid}, schema: {migrations: profile.migrations, digest: profile.digest, sqlSha256: sourceSchemaHash}, layout: source.layout, databases, objectReferences, files, bytes: files.reduce((n, f) => n + f.bytes, 0)};
    const sha256 = complete(output, 'snapshot.json', manifest);
    return {snapshot: output, manifestSha256: sha256, files: files.length, bytes: manifest.bytes, databases: databases.length, domainTables: profile.objects.filter(o => o.type === 'table').length, populatedDomainTables: databases.find(d => d.path === source.layout.domainDatabase).tables.filter(t => !t.name.startsWith('_cf_') && !t.name.startsWith('sqlite_') && t.rows > 0).length};
  } catch (error) { error.incompleteDirectory = output; throw error; }
}
export async function verifyLocalSnapshot({context = recoveryContext(), snapshot, manifestSha256}) {
  const root = inside(context.root, path.resolve(snapshot)); noLinks(context.root, root);
  if (!/^[a-f0-9]{64}$/.test(manifestSha256 ?? '')) fail('RECOVERY_EXPECTED_HASH');
  if (fs.existsSync(path.join(root, 'INCOMPLETE.json')) || !fs.existsSync(path.join(root, 'COMPLETE.json'))) fail('RECOVERY_INCOMPLETE');
  const bytes = fs.readFileSync(path.join(root, 'snapshot.json'));
  if (hash(bytes) !== manifestSha256) fail('RECOVERY_MANIFEST_HASH');
  const manifest = JSON.parse(bytes), marker = parse(path.join(root, 'COMPLETE.json'));
  if (manifest.format !== FORMAT || manifest.scope !== 'OWNED_SYNTHETIC_LOCAL_ONLY' || !equal(marker, {format: FORMAT, manifest: 'snapshot.json', sha256: manifestSha256})) fail('RECOVERY_FORMAT');
  validateLayout(manifest.layout);
  const profile = migrationProfile(context);
  if (manifest.producer?.wrangler !== context.wrangler || manifest.schema?.digest !== profile.digest || !equal(manifest.schema.migrations, profile.migrations)) fail('RECOVERY_COMPATIBILITY');
  if (!Array.isArray(manifest.files) || !manifest.files.length || manifest.files.length > MAX_FILES || !Array.isArray(manifest.databases)) fail('RECOVERY_MANIFEST');
  const seen = new Set(); let total = 0;
  for (const f of manifest.files) {
    const relative = relativePath(f.path), key = relative.toLowerCase();
    if (relative !== 'schema.sql' && !relative.startsWith('state/') || auxiliary(relative) || seen.has(key) || !Number.isSafeInteger(f.bytes) || f.bytes < 0 || !/^[a-f0-9]{64}$/.test(f.sha256)) fail('RECOVERY_MANIFEST');
    seen.add(key); total += f.bytes;
    if (total > MAX_BYTES) fail('RECOVERY_SIZE');
    const file = fileAt(root, relative);
    if (!fs.existsSync(file) || !fs.lstatSync(file).isFile() || fs.statSync(file).size !== f.bytes || await fileHash(file) !== f.sha256) fail('RECOVERY_FILE_HASH');
  }
  if (total !== manifest.bytes || await fileHash(fileAt(root, 'schema.sql')) !== manifest.schema.sqlSha256) fail('RECOVERY_MANIFEST');
  await checkFileSet(root, manifest.files, ['snapshot.json', 'COMPLETE.json']);
  const databasePaths = new Set();
  for (const d of manifest.databases) {
    const key = relativePath(d.path).toLowerCase();
    if (!seen.has(key) || !d.path.endsWith('.sqlite') || databasePaths.has(key)) fail('RECOVERY_MANIFEST');
    databasePaths.add(key);
    const audit = detachedAudit(context, fileAt(root, d.path));
    if (!equal(audit, {objects: d.objects, tables: d.tables, integrity: d.integrity, foreignKeyViolations: d.foreignKeyViolations})) fail('RECOVERY_DATABASE_HASH');
    if (d.path === manifest.layout.domainDatabase) schemaMatches(audit, profile);
  }
  if (!equal([...databasePaths].sort(), manifest.files.filter(f => f.path.endsWith('.sqlite')).map(f => f.path.toLowerCase()).sort())) fail('RECOVERY_MANIFEST');
  if (!manifest.databases.some(d => d.path === manifest.layout.domainDatabase) || !manifest.databases.some(d => d.path === manifest.layout.objectDatabase)) fail('RECOVERY_STORAGE_LAYOUT');
  if (!equal(detachedReferences(context, root, manifest.layout, manifest.files), manifest.objectReferences)) fail('RECOVERY_BLOB_REFERENCE');
  await checkFileSet(root, manifest.files, ['snapshot.json', 'COMPLETE.json']);
  if (await fileHash(path.join(root, 'snapshot.json')) !== manifestSha256) fail('RECOVERY_MANIFEST_HASH');
  return {snapshot: root, manifestSha256, manifest};
}
export async function restoreLocalSnapshot({context = recoveryContext(), snapshot, manifestSha256, destination, onProgress = () => {}}) {
  const verified = await verifyLocalSnapshot({context, snapshot, manifestSha256});
  const folder = inside(context.runtime, path.resolve(destination)); noLinks(context.runtime, folder);
  if (!/^regression-recovered-[a-zA-Z0-9-]+$/.test(path.basename(folder)) || path.dirname(folder) !== context.runtime || fs.existsSync(folder)) fail('RECOVERY_DESTINATION');
  fs.mkdirSync(folder); writeExclusive(path.join(folder, 'RECOVERY_INCOMPLETE.json'), {format: FORMAT, manifestSha256});
  try {
    for (const entry of verified.manifest.files) {
      const from = fileAt(verified.snapshot, entry.path), to = fileAt(folder, entry.path);
      fs.mkdirSync(path.dirname(to), {recursive: true}); fs.copyFileSync(from, to, fs.constants.COPYFILE_EXCL);
      if (await fileHash(to) !== entry.sha256) fail('RECOVERY_FILE_HASH');
      await onProgress({phase: 'restore', copied: entry.path});
    }
    for (const d of verified.manifest.databases) {
      if (!equal(detachedAudit(context, fileAt(folder, d.path)), {objects: d.objects, tables: d.tables, integrity: d.integrity, foreignKeyViolations: d.foreignKeyViolations})) fail('RECOVERY_DATABASE_HASH');
    }
    await checkFileSet(folder, verified.manifest.files, ['RECOVERY_INCOMPLETE.json']);
    if (await fileHash(path.join(verified.snapshot, 'snapshot.json')) !== manifestSha256) fail('RECOVERY_MANIFEST_HASH');
    if (migrationProfile(context).digest !== verified.manifest.schema.digest) fail('RECOVERY_COMPATIBILITY');
    const fixture = {folder, persistTo: path.join(folder, 'state'), sqlFile: path.join(folder, 'schema.sql'), migrationFiles: verified.manifest.schema.migrations.length, scope: 'RESTORED owned synthetic local fixture only; never production. Validate isolated api-off operation before use.'};
    writeExclusive(path.join(folder, 'init.complete'), 'Restored verified snapshot ' + manifestSha256 + '\n');
    writeExclusive(path.join(folder, 'manifest.json'), fixture);
    writeExclusive(path.join(folder, 'RECOVERY_COMPLETE.json'), {format: FORMAT, manifestSha256, files: verified.manifest.files.length, bytes: verified.manifest.bytes});
    fs.unlinkSync(path.join(folder, 'RECOVERY_INCOMPLETE.json'));
    return {fixtureManifest: path.join(folder, 'manifest.json'), manifestSha256, files: verified.manifest.files.length, bytes: verified.manifest.bytes, activated: false};
  } catch (error) { error.incompleteDirectory = folder; throw error; }
}
