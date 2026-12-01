import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';

// A separate cold-recovery drill, never part of verify-all: that runner must keep
// its one original Worker alive. This script creates no data and calls no provider.
const args = process.argv.slice(2);
if (args.length !== 4 || args[0] !== '--restore-receipt' || args[2] !== '--scenario') throw Error('Use --restore-receipt <local-restore-result.json> --scenario <cancellation-operation-http-qa.json>');
const read = file => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
const restore = read(args[1]), scenario = read(args[3]), fixture = read('.sites-runtime/regression-current.json'), runtime = read('.sites-runtime/local-worker-runtime-current.json');
const origin = 'http://127.0.0.1:8787', owned = path.resolve('.sites-runtime');
assert.equal(restore.activated, false);
assert.equal(path.dirname(restore.fixtureManifest), fixture.folder);
assert.ok(path.resolve(fixture.folder).startsWith(owned + path.sep));
assert.match(path.basename(fixture.folder), /^regression-recovered-/);
assert.equal(path.resolve(fixture.persistTo), path.join(fixture.folder, 'state'));
assert.notEqual(fixture.folder, scenario.fixture, 'The original regression fixture must never serve this drill.');
assert.ok(!fs.existsSync(path.join(fixture.folder, 'RECOVERY_INCOMPLETE.json')));
assert.equal(read(path.join(fixture.folder, 'RECOVERY_COMPLETE.json')).manifestSha256, restore.manifestSha256);
assert.equal(runtime.persistTo, fixture.persistTo); assert.equal(runtime.mode, 'api-off'); assert.equal(runtime.sanitized, true); assert.equal(runtime.mailAndAIConfigured, false); assert.equal(runtime.inspectorUrl, null); process.kill(runtime.pid, 0);
const openDomain = state => { const directory = path.join(state, 'v3/d1/miniflare-D1DatabaseObject'), names = fs.readdirSync(directory).filter(n => /^[a-f0-9]{64}\.sqlite$/.test(n)); assert.equal(names.length, 1); return new DatabaseSync(path.toNamespacedPath(path.join(directory, names[0])), {readOnly: true}); };
const db = openDomain(fixture.persistTo), source = openDomain(path.join(scenario.fixture, 'state'));
const sha = b => createHash('sha256').update(b).digest('hex'), quoteName = n => '"' + n.replaceAll('"', '""') + '"';
// Independent before/after comparison: sorted JSON rows rather than the backup
// verifier's SQL ordering and type-tag stream; no expected count is substituted.
function allRows(database) {
  return database.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' ORDER BY name").all().map(({name}) => {
    const statement = database.prepare('SELECT * FROM ' + quoteName(name)); statement.setReadBigInts(true);
    const rows = statement.all().map(row => JSON.stringify(row, (_, v) => typeof v === 'bigint' ? {integer: String(v)} : v)).sort();
    return {table: name, count: rows.length, sha256: sha(rows.join('\n'))};
  });
}
const schemaDatabase=new DatabaseSync(':memory:');schemaDatabase.exec(fs.readFileSync(fixture.sqlFile,'utf8'));
const expectedTables=schemaDatabase.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' ORDER BY name").all().map(r=>r.name);schemaDatabase.close();
const baseline = allRows(db), original = allRows(source); assert.deepEqual(baseline.map(row=>row.table),expectedTables); assert.deepEqual(baseline, original);
const auth = u => u ? {'oai-authenticated-user-id': u.id, 'oai-authenticated-user-email': u.email, 'X-JHT-Subject': u.id} : {};
let passed = 0; const pdfs = [];
async function check(name, fn) { await fn(); console.log('PASS ' + name); passed++; }
async function api(route, user = scenario.root, body) {
  const response = await fetch(origin + route, {method: body ? 'POST' : 'GET', headers: {...auth(user), ...(body ? {Origin: origin, 'Content-Type': 'application/json'} : {})}, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(90000)});
  return {status: response.status, data: await response.json()};
}
const good = response => { assert.equal(response.status, 200, JSON.stringify(response.data)); return response.data; };
const overrides = document => Object.fromEntries(document.lines.filter(l => l.estimate.amount !== null && l.estimate.amount > 0).map(l => [l.bookingId, l.overrideReason]));
async function download(url, user, expected, name) {
  const response = await fetch(origin + url, {headers: auth(user), signal: AbortSignal.timeout(90000)}), bytes = Buffer.from(await response.arrayBuffer());
  assert.equal(response.status, 200); assert.equal(bytes.subarray(0, 5).toString(), '%PDF-'); assert.equal(sha(bytes), expected.sha256); assert.equal(bytes.length, expected.bytes);
  pdfs.push({name, sha256: sha(bytes), bytes: bytes.length}); return bytes;
}
try {
  await check('all restored table contents independently match the original stopped fixture', async () => { assert.deepEqual(baseline, original); });
  await check('front owner, Master and admin retain the same booking ID/reference/cancelled status', async () => {
    for (const user of [scenario.root, scenario.master, scenario.sub]) {
      const detail = good(await api('/api/bookings/detail?bookingId=' + scenario.booking.id, user)); assert.equal(detail.booking.id, scenario.booking.id); assert.equal(detail.booking.reference, scenario.booking.reference); assert.equal(detail.booking.status, 'CANCELLED');
      if (user !== scenario.root) assert.ok(!JSON.stringify(detail.history).includes('PRIVATE waived policy fee'));
    }
  });
  await check('restored anonymous and foreign-tenant callers cannot read bookings or ledgers', async () => {
    assert.equal((await api('/api/bookings/detail?bookingId=' + scenario.booking.id, null)).status, 401);
    for (const route of ['/api/bookings/detail?bookingId=', '/api/settlements/detail?bookingId=']) assert.equal((await api(route + scenario.booking.id, scenario.foreign)).status, 404);
  });
  await check('restored booking cash and refund obligation retain their original independent amounts', async () => {
    const ledger = good(await api('/api/settlements/detail?bookingId=' + scenario.booking.id, scenario.sub)); assert.equal(ledger.charge, 0); assert.equal(ledger.netReceived, 20000); assert.equal(ledger.refundDue, 20000);
  });
  await check('current cancelled service PDFs remain blocked after recovery', async () => {
    for (const kind of ['confirmation', 'invoice']) { const response = await fetch(origin + '/api/bookings/document?' + new URLSearchParams({bookingId: scenario.booking.id, kind}), {headers: auth(scenario.sub)}); await response.arrayBuffer(); assert.equal(response.status, 410); }
  });
  await check('front and admin download the same retained original invoice and credit-note bytes', async () => {
    const note = good(await api('/api/financial-notes?bookingId=' + scenario.booking.id, scenario.sub)).notes.find(n => n.cause === 'CANCELLATION'); assert.equal(note.signedAmount, -20000); assert.equal(note.status, 'READY');
    for (const [name, url] of [['original-invoice', note.originals[0].url], ['cancellation-credit', note.url]]) {
      const expected = scenario.pdfs.find(p => p.name === name); assert.ok(expected); const front = await download(url, scenario.sub, expected, name + '-front'), admin = await download(url, scenario.root, expected, name + '-admin'); assert.deepEqual(front, admin);
      const denied = await fetch(origin + url, {headers: auth(scenario.foreign)}); await denied.arrayBuffer(); assert.equal(denied.status, 404);
    }
  });
  await check('an existing confirmed booking still exposes identical current PDFs to its owning front and admin', async () => {
    const record = db.prepare("SELECT b.id,b.reference,b.owner_id,a.email FROM bookings b JOIN booking_documents d ON d.booking_id=b.id JOIN partner_accounts a ON a.user_id=b.owner_id AND a.status='ACTIVE' JOIN partner_agencies g ON g.id=a.agency_id AND g.status='APPROVED' WHERE b.status='CONFIRMED' AND d.status='READY' AND d.confirmation_version=b.status_version ORDER BY b.created_at DESC LIMIT 1").get(); assert.ok(record);
    const owner = {id: record.owner_id, email: record.email}, front = good(await api('/api/bookings/detail?bookingId=' + record.id, owner)), admin = good(await api('/api/bookings/detail?bookingId=' + record.id)); assert.equal(front.booking.id, admin.booking.id); assert.equal(front.booking.reference, record.reference);
    for (const file of front.documents.files) { assert.equal(admin.documents.files.find(f => f.kind === file.kind).url, file.url); const expected = {sha256: file.sha256, bytes: file.size}; assert.deepEqual(await download(file.url, owner, expected, 'current-' + file.kind + '-front'), await download(file.url, scenario.root, expected, 'current-' + file.kind + '-admin')); }
    assert.equal(front.documents.files.length, 2);
  });
  await check('completed direct cancellation replays its original key after restore without using a new preview', async () => {
    const review = db.prepare('SELECT * FROM cancellation_operation_reviews WHERE scope_id=?').get(scenario.booking.id), event = db.prepare('SELECT * FROM booking_status_events WHERE id=?').get(review.booking_event_id), quote = JSON.parse(db.prepare('SELECT document FROM cancellation_operation_quotes WHERE id=?').get(review.quote_id).document), document = JSON.parse(review.document);
    assert.equal(review.actor, scenario.operator.id); assert.ok(quote.expiresAt < Date.now(), 'Exercise recovery of the expired historical preview.');
    const body = {bookingId: scenario.booking.id, targetStatus: 'CANCELLED', expectedVersion: Number(quote.targetVersion), reason: event.reason, requestKey: event.request_key, policyQuoteId: review.quote_id, policyReviewed: true, policyOverrides: overrides(document)};
    const response = good(await api('/api/admin/bookings/status', scenario.operator, body)); assert.equal(response.replayed, true); assert.equal(response.booking.status, 'CANCELLED');
  });
  await check('completed whole-order cancellation replays the original operation and all child states', async () => {
    const review = db.prepare("SELECT * FROM cancellation_operation_reviews WHERE scope_kind='ORDER' AND scope_id=?").get(scenario.orderId), operation = db.prepare('SELECT * FROM order_operations WHERE id=?').get(review.order_operation_id), quote = JSON.parse(db.prepare('SELECT document FROM cancellation_operation_quotes WHERE id=?').get(review.quote_id).document);
    assert.equal(review.actor, scenario.root.id);
    const body = {orderId: scenario.orderId, targetStatus: 'CANCELLED', versionToken: quote.targetVersion, reason: operation.reason, reviewed: true, requestKey: operation.request_key, policyQuoteId: review.quote_id, policyReviewed: true, policyOverrides: overrides(JSON.parse(review.document))};
    const response = good(await api('/api/admin/orders/status', scenario.root, body)); assert.equal(response.replayed, true); assert.ok(response.items.every(i => i.booking.status === 'CANCELLED'));
  });
  await check('shared inventory remains identical across both restored packages', async () => {
    const values = [];
    for (const optionId of ['a', 'b']) { const query = new URLSearchParams({productId: scenario.productId, optionId, slotId: 'am', from: scenario.day, to: scenario.day, view: 'calendar'}); values.push(good(await api('/api/availability?' + query, null)).days[0].remaining); }
    assert.equal(values[0], values[1]); assert.ok(Number.isSafeInteger(values[0]));
  });
  await check('all restored tables remain unchanged: no duplicate stock release, credit, ledger or operation', async () => { assert.deepEqual(allRows(db), baseline); assert.deepEqual(allRows(source), original); });
  const after = read('.sites-runtime/local-worker-runtime-current.json'); assert.equal(after.runtimeId, runtime.runtimeId); assert.equal(after.reloadEvents, runtime.reloadEvents);
  const result = {at: new Date().toISOString(), passed, fixture: fixture.folder, originalFixture: scenario.fixture, manifestSha256: restore.manifestSha256, runtimeId: runtime.runtimeId, reloadEvents: runtime.reloadEvents, tables: baseline.length, allTablesUnchanged: true, originalTablesUnchanged: true, pdfs, scope: 'Restored synthetic local api-off HTTP only. Exact completed-operation recovery, no new booking/cash/provider/mail/AI/production action.'};
  fs.writeFileSync('.sites-runtime/local-recovery-http-qa.json', JSON.stringify(result, null, 2)); console.log(JSON.stringify({passed, tables: baseline.length, downloadedPdfs: pdfs.length, allTablesUnchanged: true}));
} finally { db.close(); source.close(); }
