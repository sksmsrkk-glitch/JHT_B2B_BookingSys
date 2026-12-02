import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash, randomUUID} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {DatabaseSync} from 'node:sqlite';
import {recoveryContext, captureLocalSnapshot, verifyLocalSnapshot, restoreLocalSnapshot} from './local-recovery-core.mjs';

const workspace = fs.realpathSync(process.cwd()), parent = path.join(workspace, '.sites-runtime');
fs.mkdirSync(parent, {recursive: true});
const project = path.join(parent, 'recovery-tests-' + randomUUID()); fs.mkdirSync(project);
fs.mkdirSync(path.join(project, '.sites-runtime')); fs.mkdirSync(path.join(project, 'drizzle'));
const migrations = fs.readdirSync(path.join(workspace, 'drizzle')).filter(n => /^\d{4}.*\.sql$/.test(n)).sort();
for (const f of migrations) fs.copyFileSync(path.join(workspace, 'drizzle', f), path.join(project, 'drizzle', f));
const context = recoveryContext(project), sha = b => createHash('sha256').update(b).digest('hex');
const sqlitePath = file => path.toNamespacedPath(path.resolve(file));
const q = n => '"' + n.replaceAll('"', '""') + '"', id = () => randomUUID();
const stoppedChild = spawnSync(process.execPath, ['-e', 'process.exit(0)'], {windowsHide: true});
assert.equal(stoppedChild.status, 0); assert.ok(stoppedChild.pid > 0);
let passed = 0;
async function check(name, fn) { await fn(); console.log('PASS ' + name); passed++; }
async function rejects(fn, code) { await assert.rejects(fn, e => e.code === code, code); }
function insert(db, table, data) {
  const row = {...data};
  for (const c of db.prepare('PRAGMA table_info(' + q(table) + ')').all()) if (c.notnull && c.dflt_value === null && !(c.name in row)) row[c.name] = c.type === 'INTEGER' ? 0 : '';
  const keys = Object.keys(row); db.prepare('INSERT INTO ' + q(table) + '(' + keys.map(q).join(',') + ') VALUES(' + keys.map(() => '?').join(',') + ')').run(...keys.map(k => row[k]));
}
function fixture() {
  const folder = path.join(context.runtime, 'regression-' + id()), state = path.join(folder, 'state');
  const domain = 'v3/d1/miniflare-D1DatabaseObject/' + 'a'.repeat(64) + '.sqlite', object = 'v3/r2/miniflare-R2BucketObject/' + 'b'.repeat(64) + '.sqlite', blobs = 'v3/r2/synthetic-r2/blobs';
  for (const p of [path.dirname(domain), path.dirname(object), blobs]) fs.mkdirSync(path.join(state, p), {recursive: true});
  fs.mkdirSync(path.join(folder, 'worker'));
  const sql = migrations.map(n => fs.readFileSync(path.join(project, 'drizzle', n), 'utf8')).join('\n\n'), sqlFile = path.join(folder, 'schema.sql'); fs.writeFileSync(sqlFile, sql);
  const db = new DatabaseSync(sqlitePath(path.join(state, domain))); db.exec(sql);
  insert(db,'transfer_vehicle_state',{id:'global',revision:1,document:JSON.stringify({channels:[],mappings:[]}),updated_at:1});
  insert(db, 'bookings', {id: 'same-booking-id', reference: 'JHT-UNCHANGED', owner_id: 'same-sub-id', quote_id: 'same-quote', idempotency_key: 'same-key', fingerprint: 'same-fingerprint', status: 'CONFIRMED', product_id: 'same-product', product_title: 'Synthetic tour', service_date: '2027-01-01', travelers: 2, total: 12345, currency: 'KRW', snapshot: '{}'});
  const pdf = Buffer.from('%PDF-1.7\nSYNTHETIC PRESERVED DOCUMENT\n%%EOF\n'), blobId = 'original-pdf-blob'; fs.writeFileSync(path.join(state, blobs, blobId), pdf);
  fs.writeFileSync(path.join(state, blobs, 'unreferenced-retained-blob'), 'Do not discard retained objects.');
  insert(db, 'booking_documents', {booking_id: 'same-booking-id', id: 'same-document-id', status: 'READY', confirmation_key: 'same-confirmation-key', invoice_key: 'same-invoice-key', confirmation_hash: sha(pdf), invoice_hash: sha(pdf), confirmation_size: pdf.length, invoice_size: pdf.length, issuer_snapshot: '{}', booking_snapshot: '{}'});
  for (const status of ['UNKNOWN', 'SENDING']) insert(db, 'booking_emails', {id: status, booking_id: 'same-booking-id', document_id: 'same-document-id', request_key: 'same-' + status, sequence: status === 'UNKNOWN' ? 1 : 2, status, provider_id: 'synthetic-provider-id-' + status, lease_token: 'preserved-lease', lease_until: 12345});
  const snapshotBytes=Buffer.from(JSON.stringify({product:{id:'same-product',content:{richSections:{importantNotifications:'Owned retained order notice'}}}})),snapshotBlob='retained-order-source',snapshotHash=sha(snapshotBytes),snapshotKey='order-document-snapshots/same-order/'+snapshotHash+'.json';
  fs.writeFileSync(path.join(state,blobs,snapshotBlob),snapshotBytes);
  const marker=JSON.stringify({format:'JHT_ORDER_DOCUMENT_PARTS_V1',orderId:'same-order',fingerprint:'a'.repeat(64),order:{id:'same-order',items:[{id:'same-booking-id'}]},parts:[{bookingId:'same-booking-id',objectKey:snapshotKey,sha256:snapshotHash,bytes:snapshotBytes.length}]});
  insert(db,'orders',{id:'same-order',reference:'OWNED-ORDER',owner_id:'same-sub-id',quote_id:'owned-order-quote',request_key:'owned-order-key',fingerprint:'owned-order-fp',contact:'{}'});
  insert(db,'order_documents',{order_id:'same-order',id:'retained-order-document',fingerprint:'a'.repeat(64),status:'PENDING',issuer_snapshot:'{}',order_snapshot:marker});
  insert(db,'order_document_archives',{id:'retained-order-archive',order_id:'same-order',edition:1,record:JSON.stringify({order_snapshot:marker})});
  const quoteBytes=Buffer.from(JSON.stringify({content:{richSections:{importantNotifications:'Owned frozen quote notice'}}})),quoteBlob='retained-quote-content',quoteHash=sha(quoteBytes),quoteId='retained-quote',quoteKey='order-quote-product-content/'+quoteId+'/'+quoteHash+'.json';
  fs.writeFileSync(path.join(state,blobs,quoteBlob),quoteBytes);
  const quoteDocument={items:[{key:'owned-line',snapshot:{product:{id:'same-product',title:'Owned product'}}}],total:1000,currency:'KRW',contentSnapshotFormat:'JHT_ORDER_QUOTE_CONTENT_V1',contentSnapshotQuoteId:quoteId,contentSnapshots:[{lineKey:'owned-line',productId:'same-product',objectKey:quoteKey,sha256:quoteHash,bytes:quoteBytes.length,productKeys:['id','title','content']}]};
  insert(db,'order_quotes',{id:quoteId,owner_id:'same-sub-id',document:JSON.stringify(quoteDocument)});
  db.close();
  const r2 = new DatabaseSync(sqlitePath(path.join(state, object)));
  r2.exec('CREATE TABLE _mf_objects(key TEXT PRIMARY KEY,blob_id TEXT,size INTEGER); CREATE TABLE _mf_multipart_parts(upload_id TEXT,blob_id TEXT,size INTEGER); CREATE TABLE _mf_multipart_uploads(upload_id TEXT,state INTEGER)');
  for (const key of ['same-confirmation-key', 'same-invoice-key']) r2.prepare('INSERT INTO _mf_objects VALUES(?,?,?)').run(key, blobId, pdf.length);
  r2.prepare('INSERT INTO _mf_objects VALUES(?,?,?)').run(snapshotKey,snapshotBlob,snapshotBytes.length);
  r2.prepare('INSERT INTO _mf_objects VALUES(?,?,?)').run(quoteKey,quoteBlob,quoteBytes.length);
  r2.prepare('INSERT INTO _mf_multipart_parts VALUES(?,?,?)').run('partial-upload', blobId, pdf.length); r2.prepare('INSERT INTO _mf_multipart_uploads VALUES(?,?)').run('partial-upload', 0); r2.close();
  const metadata = path.join(state, 'v3/d1/miniflare-D1DatabaseObject/metadata.sqlite'), wal = new DatabaseSync(sqlitePath(metadata));
  wal.exec('PRAGMA journal_mode=WAL; PRAGMA wal_autocheckpoint=0; CREATE TABLE preserved(i INTEGER,b BLOB,r REAL,n TEXT);');
  wal.prepare('INSERT INTO preserved VALUES(?,?,?,?)').run(9007199254740993n, Buffer.from([0, 255, 127]), 0.125, null);
  const manifest = {folder, persistTo: state, sqlFile, migrationFiles: migrations.length}, fixtureManifest = path.join(folder, 'manifest.json'), runtimeManifest = path.join(folder, 'runtime.json');
  fs.writeFileSync(fixtureManifest, JSON.stringify(manifest));
  fs.writeFileSync(runtimeManifest, JSON.stringify({pid: stoppedChild.pid, runtimeId: id(), mode: 'api-off', sanitized: true, mailAndAIConfigured: false, inspectorUrl: null, persistTo: state}));
  fs.writeFileSync(path.join(folder, 'worker/wrangler.json'), JSON.stringify({name: 'jht-local-synthetic-recovery', vars: {ADMIN_USER_IDS: 'qa-admin'}, d1_databases: [{remote: false}], r2_buckets: [{bucket_name: 'synthetic-r2', remote: false}]}));
  fs.writeFileSync(path.join(folder, 'worker/.dev.vars'), '');
  return {folder, state, domain, object, blobs, pdf, wal, metadata, fixtureManifest, runtimeManifest,snapshotBytes,snapshotBlob,snapshotKey,quoteId,quoteKey};
}
const active = fixture(), capture = options => captureLocalSnapshot({context, fixtureManifest: active.fixtureManifest, runtimeManifest: active.runtimeManifest, ...options});
let saved;
function cloneSnapshot() {
  const destination = path.join(context.root, 'snapshot-test-' + id()); fs.cpSync(saved.snapshot, destination, {recursive: true, errorOnExist: true, force: false});
  return {context, snapshot: destination, manifestSha256: saved.manifestSha256};
}
function reseal(options, change) {
  const file = path.join(options.snapshot, 'snapshot.json'), manifest = JSON.parse(fs.readFileSync(file, 'utf8')); change(manifest);
  const bytes = JSON.stringify(manifest, null, 2) + '\n'; fs.writeFileSync(file, bytes); options.manifestSha256 = sha(bytes);
  fs.writeFileSync(path.join(options.snapshot, 'COMPLETE.json'), JSON.stringify({format: manifest.format, manifest: 'snapshot.json', sha256: options.manifestSha256}));
}
const destination = () => path.join(context.runtime, 'regression-recovered-' + id());
try {
  await check('cold snapshot preserves committed WAL, all migration schema objects, R2 parts and retained objects', async () => {
    assert.ok(fs.statSync(active.metadata + '-wal').size > 0); saved = await capture();
    assert.equal(saved.domainTables, 179); assert.equal(saved.databases, 3);
    assert.ok(!JSON.parse(fs.readFileSync(path.join(saved.snapshot, 'snapshot.json'), 'utf8')).files.some(f => /\.sqlite-(wal|shm)$/.test(f.path)));
  });
  await check('verify leaves the sealed snapshot byte-for-byte unchanged', async () => {
    const before = fs.readdirSync(saved.snapshot, {recursive: true}).sort();
    const v = await verifyLocalSnapshot({context, ...saved}); assert.equal(v.manifest.objectReferences.references, 5);
    assert.equal(v.manifest.objectReferences.documents.find(d => d.table === 'booking_documents').references, 2);
    assert.equal(v.manifest.objectReferences.documents.find(d=>d.table==='order_document_snapshots').references,2);
    assert.equal(v.manifest.objectReferences.documents.find(d=>d.table==='order_quote_content').references,1);
    assert.deepEqual(fs.readdirSync(saved.snapshot, {recursive: true}).sort(), before);
  });
  await check('fresh inactive restore retains booking IDs, exact integer/blob types, original PDF and unknown provider states', async () => {
    const to = destination(), r = await restoreLocalSnapshot({context, ...saved, destination: to}); assert.equal(r.activated, false);
    assert.ok(!fs.existsSync(path.join(context.runtime, 'regression-current.json')));
    const db = new DatabaseSync(sqlitePath(path.join(to, 'state', active.domain)), {readOnly: true});
    assert.deepEqual({...db.prepare('SELECT id,reference,total FROM bookings').get()}, {id: 'same-booking-id', reference: 'JHT-UNCHANGED', total: 12345});
    assert.deepEqual(db.prepare('SELECT status,provider_id,lease_token FROM booking_emails ORDER BY status').all().map(x => ({...x})), ['SENDING', 'UNKNOWN'].map(status => ({status, provider_id: 'synthetic-provider-id-' + status, lease_token: 'preserved-lease'}))); db.close();
    const meta = new DatabaseSync(sqlitePath(path.join(to, 'state/v3/d1/miniflare-D1DatabaseObject/metadata.sqlite')), {readOnly: true}), stmt = meta.prepare('SELECT * FROM preserved'); stmt.setReadBigInts(true); const row = stmt.get(); assert.equal(row.i, 9007199254740993n); assert.deepEqual(Buffer.from(row.b), Buffer.from([0, 255, 127])); assert.equal(row.r, 0.125); assert.equal(row.n, null); meta.close();
    assert.deepEqual(fs.readFileSync(path.join(to, 'state', active.blobs, 'original-pdf-blob')), active.pdf); assert.ok(fs.existsSync(path.join(to, 'init.complete')));
  });
  await check('the real CLI accepts capture/verify/restore and rejects missing or repeated digest arguments', async () => {
    const cli = (...args) => spawnSync(process.execPath, [path.join(workspace, 'scripts/local-recovery.mjs'), ...args], {cwd: project, encoding: 'utf8', windowsHide: true});
    const capture = cli('capture', '--fixture', active.fixtureManifest, '--runtime', active.runtimeManifest); assert.equal(capture.status, 0, capture.stderr); const c = JSON.parse(capture.stdout);
    const verify = cli('verify', '--snapshot', c.snapshot, '--manifest-sha256', c.manifestSha256); assert.equal(verify.status, 0, verify.stderr); assert.equal(JSON.parse(verify.stdout).valid, true);
    const restore = cli('restore', '--snapshot', c.snapshot, '--manifest-sha256', c.manifestSha256, '--destination', destination()); assert.equal(restore.status, 0, restore.stderr); assert.equal(JSON.parse(restore.stdout).activated, false);
    for (const arguments_ of [['verify', '--snapshot', c.snapshot], ['verify', '--snapshot', c.snapshot, '--manifest-sha256', c.manifestSha256, '--manifest-sha256', c.manifestSha256]]) { const result = cli(...arguments_); assert.equal(result.status, 1); assert.equal(JSON.parse(result.stderr).code, 'RECOVERY_ARGUMENTS'); }
  });
  await check('a trusted manifest digest is mandatory and tampering cannot be self-approved', async () => {
    await rejects(() => verifyLocalSnapshot({context, snapshot: saved.snapshot}), 'RECOVERY_EXPECTED_HASH');
    const v = cloneSnapshot(); fs.appendFileSync(path.join(v.snapshot, 'snapshot.json'), ' '); await rejects(() => verifyLocalSnapshot(v), 'RECOVERY_MANIFEST_HASH');
  });
  await check('same-length corrupted PDF is detected before restore creates a destination', async () => {
    const v = cloneSnapshot(), to = destination(), blob = path.join(v.snapshot, 'state', active.blobs, 'original-pdf-blob'), data = fs.readFileSync(blob); data[5] ^= 1; fs.writeFileSync(blob, data);
    await rejects(() => restoreLocalSnapshot({...v, destination: to}), 'RECOVERY_FILE_HASH'); assert.ok(!fs.existsSync(to));
  });
  await check('changing a database row and updating its file hash cannot bypass the independent row audit', async () => {
    const v = cloneSnapshot(), name = 'state/' + active.domain, file = path.join(v.snapshot, name), db = new DatabaseSync(sqlitePath(file)); db.prepare('UPDATE bookings SET total=?').run(12346); db.close();
    reseal(v, manifest => { const entry = manifest.files.find(f => f.path === name); entry.bytes = fs.statSync(file).size; entry.sha256 = sha(fs.readFileSync(file)); manifest.bytes = manifest.files.reduce((n, f) => n + f.bytes, 0); });
    await rejects(() => verifyLocalSnapshot(v), 'RECOVERY_DATABASE_HASH');
  });
  await check('missing physical R2 object and missing D1 document references are refused independently', async () => {
    const v = cloneSnapshot(); fs.unlinkSync(path.join(v.snapshot, 'state', active.blobs, 'original-pdf-blob')); await rejects(() => verifyLocalSnapshot(v), 'RECOVERY_FILE_HASH');
    const bad = fixture(); bad.wal.close(); const r = new DatabaseSync(sqlitePath(path.join(bad.state, bad.object))); r.prepare('DELETE FROM _mf_objects WHERE key=?').run('same-invoice-key'); r.close();
    await rejects(() => captureLocalSnapshot({context, fixtureManifest: bad.fixtureManifest, runtimeManifest: bad.runtimeManifest}), 'RECOVERY_DOCUMENT_REFERENCE');
  });
  await check('missing retained order source blocks capture even when its unreferenced physical blob still exists',async()=>{
    const bad=fixture();bad.wal.close();const objects=new DatabaseSync(sqlitePath(path.join(bad.state,bad.object)));objects.prepare('DELETE FROM _mf_objects WHERE key=?').run(bad.snapshotKey);objects.close();assert.ok(fs.existsSync(path.join(bad.state,bad.blobs,bad.snapshotBlob)));await rejects(()=>captureLocalSnapshot({context,fixtureManifest:bad.fixtureManifest,runtimeManifest:bad.runtimeManifest}),'RECOVERY_DOCUMENT_REFERENCE');
  });
  await check('same-length corruption of a retained order snapshot fails the independent reference hash',async()=>{
    const bad=fixture();bad.wal.close();const file=path.join(bad.state,bad.blobs,bad.snapshotBlob),bytes=fs.readFileSync(file);bytes[5]^=1;fs.writeFileSync(file,bytes);await rejects(()=>captureLocalSnapshot({context,fixtureManifest:bad.fixtureManifest,runtimeManifest:bad.runtimeManifest}),'RECOVERY_DOCUMENT_REFERENCE');
  });
  await check('archived order snapshot references cannot cross the private owning order prefix',async()=>{
    const bad=fixture();bad.wal.close();const db=new DatabaseSync(sqlitePath(path.join(bad.state,bad.domain))),record=JSON.parse(db.prepare('SELECT record FROM order_document_archives').get().record),marker=JSON.parse(record.order_snapshot);marker.parts[0].objectKey=marker.parts[0].objectKey.replace('/same-order/','/other-order/');insert(db,'order_document_archives',{id:'bad-private-prefix',order_id:'same-order',edition:2,record:JSON.stringify({order_snapshot:JSON.stringify(marker)})});db.close();await rejects(()=>captureLocalSnapshot({context,fixtureManifest:bad.fixtureManifest,runtimeManifest:bad.runtimeManifest}),'RECOVERY_DOCUMENT_REFERENCE');
  });
  await check('missing retained quote content cannot be ignored during cold recovery',async()=>{
    const bad=fixture();bad.wal.close();const objects=new DatabaseSync(sqlitePath(path.join(bad.state,bad.object)));objects.prepare('DELETE FROM _mf_objects WHERE key=?').run(bad.quoteKey);objects.close();await rejects(()=>captureLocalSnapshot({context,fixtureManifest:bad.fixtureManifest,runtimeManifest:bad.runtimeManifest}),'RECOVERY_DOCUMENT_REFERENCE');
  });
  await check('quote content references cannot cross another quote private prefix',async()=>{
    const bad=fixture();bad.wal.close();const db=new DatabaseSync(sqlitePath(path.join(bad.state,bad.domain))),document=JSON.parse(db.prepare('SELECT document FROM order_quotes WHERE id=?').get(bad.quoteId).document);document.contentSnapshots[0].objectKey=bad.quoteKey.replace('/'+bad.quoteId+'/','/other-quote/');db.prepare('UPDATE order_quotes SET document=? WHERE id=?').run(JSON.stringify(document),bad.quoteId);db.close();await rejects(()=>captureLocalSnapshot({context,fixtureManifest:bad.fixtureManifest,runtimeManifest:bad.runtimeManifest}),'RECOVERY_DOCUMENT_REFERENCE');
  });
  await check('R2 multipart references cannot point to missing blobs', async () => {
    const bad = fixture(); bad.wal.close(); const r = new DatabaseSync(sqlitePath(path.join(bad.state, bad.object))); r.prepare('UPDATE _mf_multipart_parts SET blob_id=?').run('missing-part'); r.close();
    await rejects(() => captureLocalSnapshot({context, fixtureManifest: bad.fixtureManifest, runtimeManifest: bad.runtimeManifest}), 'RECOVERY_BLOB_REFERENCE');
  });
  await check('an existing PDF with the wrong D1 document hash prevents completion', async () => {
    const bad = fixture(); bad.wal.close(); const db = new DatabaseSync(sqlitePath(path.join(bad.state, bad.domain))); db.prepare('UPDATE booking_documents SET invoice_hash=?').run('0'.repeat(64)); db.close();
    await rejects(() => captureLocalSnapshot({context, fixtureManifest: bad.fixtureManifest, runtimeManifest: bad.runtimeManifest}), 'RECOVERY_DOCUMENT_REFERENCE');
  });
  await check('all SQLite files require exactly one complete database audit', async () => {
    for (const change of [m => m.databases.pop(), m => m.databases.push(m.databases[0])]) { const v = cloneSnapshot(); reseal(v, change); await rejects(() => verifyLocalSnapshot(v), 'RECOVERY_MANIFEST'); }
  });
  await check('parent traversal, duplicate files and unsupported storage layout are rejected with even a new digest', async () => {
    for (const [change, code] of [[m => m.files[0].path = '../outside', 'RECOVERY_PATH'], [m => m.files.push(m.files[0]), 'RECOVERY_MANIFEST'], [m => m.layout.domainDatabase = 'state/../outside.sqlite', 'RECOVERY_STORAGE_LAYOUT']]) { const v = cloneSnapshot(); reseal(v, change); await rejects(() => verifyLocalSnapshot(v), code); }
  });
  await check('unlisted files, SQLite auxiliary files and junctions are rejected', async () => {
    for (const name of ['unexpected.txt', 'state/foreign.sqlite-shm']) { const v = cloneSnapshot(); fs.writeFileSync(path.join(v.snapshot, name), 'extra'); await rejects(() => verifyLocalSnapshot(v), 'RECOVERY_FILE_SET'); }
    const v = cloneSnapshot(); fs.symlinkSync(active.folder, path.join(v.snapshot, 'outside-link'), process.platform === 'win32' ? 'junction' : 'dir'); await rejects(() => verifyLocalSnapshot(v), 'RECOVERY_LINK');
  });
  await check('schema version and Wrangler storage version mismatch require explicit migration, never guessing', async () => {
    for (const change of [m => m.producer.wrangler = 'different', m => m.schema.digest = '0'.repeat(64)]) { const v = cloneSnapshot(); reseal(v, change); await rejects(() => verifyLocalSnapshot(v), 'RECOVERY_COMPATIBILITY'); }
  });
  await check('live local Worker and provider-configured bindings cannot be captured', async () => {
    const bad = fixture(); bad.wal.close(); const runtime = JSON.parse(fs.readFileSync(bad.runtimeManifest, 'utf8')); runtime.pid = process.pid; fs.writeFileSync(bad.runtimeManifest, JSON.stringify(runtime));
    await rejects(() => captureLocalSnapshot({context, fixtureManifest: bad.fixtureManifest, runtimeManifest: bad.runtimeManifest}), 'RECOVERY_WORKER_RUNNING');
    runtime.pid = stoppedChild.pid; fs.writeFileSync(bad.runtimeManifest, JSON.stringify(runtime)); fs.writeFileSync(path.join(bad.folder, 'worker/.dev.vars'), 'MAIL_SYNTHETIC=1');
    await rejects(() => captureLocalSnapshot({context, fixtureManifest: bad.fixtureManifest, runtimeManifest: bad.runtimeManifest}), 'RECOVERY_LOCAL_BINDINGS');
  });
  await check('an existing folder, original source and paths outside runtime cannot be overwritten', async () => {
    const existing = destination(); fs.mkdirSync(existing); fs.writeFileSync(path.join(existing, 'keep'), 'unchanged');
    for (const [to, code] of [[existing, 'RECOVERY_DESTINATION'], [active.folder, 'RECOVERY_DESTINATION'], [path.join(project, 'regression-recovered-outside'), 'RECOVERY_PATH']]) await rejects(() => restoreLocalSnapshot({context, ...saved, destination: to}), code);
    assert.equal(fs.readFileSync(path.join(existing, 'keep'), 'utf8'), 'unchanged');
  });
  await check('interrupted capture remains visibly incomplete and is never verified', async () => {
    let directory; try { await capture({onProgress: () => { throw Error('Synthetic interruption'); }}); assert.fail('must interrupt'); } catch (e) { assert.equal(e.message, 'Synthetic interruption'); directory = e.incompleteDirectory; }
    assert.ok(fs.existsSync(path.join(directory, 'INCOMPLETE.json'))); await rejects(() => verifyLocalSnapshot({context, snapshot: directory, manifestSha256: saved.manifestSha256}), 'RECOVERY_INCOMPLETE');
  });
  await check('interrupted restore leaves no completed fixture and never switches the active pointer', async () => {
    const to = destination(); await assert.rejects(() => restoreLocalSnapshot({context, ...saved, destination: to, onProgress: () => { throw Error('Synthetic interruption'); }}), /Synthetic interruption/);
    assert.ok(fs.existsSync(path.join(to, 'RECOVERY_INCOMPLETE.json'))); assert.ok(!fs.existsSync(path.join(to, 'manifest.json'))); assert.ok(!fs.existsSync(path.join(to, 'RECOVERY_COMPLETE.json'))); assert.ok(!fs.existsSync(path.join(context.runtime, 'regression-current.json')));
  });
  await check('unexpected files introduced during restore prevent its completion marker', async () => {
    const to = destination(); let changed = false;
    await rejects(() => restoreLocalSnapshot({context, ...saved, destination: to, onProgress: () => { if (!changed) { changed = true; fs.writeFileSync(path.join(to, 'unexpected.txt'), 'unexpected'); } }}), 'RECOVERY_FILE_SET');
    assert.ok(fs.existsSync(path.join(to, 'RECOVERY_INCOMPLETE.json'))); assert.ok(!fs.existsSync(path.join(to, 'init.complete')));
  });
  await check('source changes during capture cannot become a completed backup', async () => {
    let changed = false; await rejects(() => capture({onProgress: () => { if (!changed) { changed = true; fs.appendFileSync(path.join(active.state, active.blobs, 'unreferenced-retained-blob'), 'changed'); } }}), 'RECOVERY_SOURCE_CHANGED');
  });
  await check('foreign-key corruption and undocumented D1 schema changes prevent capture', async () => {
    const bad = fixture(); bad.wal.close(); const db = new DatabaseSync(sqlitePath(path.join(bad.state, bad.domain))); db.exec('CREATE TABLE unexpected(id INTEGER)'); db.close();
    await rejects(() => captureLocalSnapshot({context, fixtureManifest: bad.fixtureManifest, runtimeManifest: bad.runtimeManifest}), 'RECOVERY_SCHEMA_MISMATCH');
    const foreign = fixture(); foreign.wal.close(); const meta = new DatabaseSync(sqlitePath(foreign.metadata)); meta.exec('PRAGMA foreign_keys=OFF; CREATE TABLE parent(id INTEGER PRIMARY KEY); CREATE TABLE child(id INTEGER REFERENCES parent(id)); INSERT INTO child VALUES(99)'); meta.close();
    await rejects(() => captureLocalSnapshot({context, fixtureManifest: foreign.fixtureManifest, runtimeManifest: foreign.runtimeManifest}), 'RECOVERY_FOREIGN_KEYS');
  });
  console.log('PASS local recovery ' + passed + ' meaningful filesystem/SQLite checks; local only; no provider or production access');
} finally { active.wal.close(); }
