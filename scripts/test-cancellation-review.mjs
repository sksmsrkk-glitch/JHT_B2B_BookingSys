import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';

// Explicit fixture preparation for successful operator cancellations. Raw API
// helpers never inject this review, so authorization and missing-review tests
// continue to exercise the actual boundary. Prepare before starting a race and
// retain the returned body for retries; a retry must not create another quote.
export async function reviewedCancellationBody(origin, input, user, {scope = 'BOOKING', waiverReason = 'Synthetic explicitly reviewed zero-fee exception'} = {}) {
  assert.match(origin, /^http:\/\/(?:127\.0\.0\.1|localhost):\d+$/);
  assert.equal(input.targetStatus, 'CANCELLED');
  assert.ok(user?.id && user?.email, 'A concrete synthetic operator is required');
  assert.ok(['BOOKING', 'ORDER'].includes(scope));
  assert.equal(input.policyQuoteId, undefined, 'Retain an already prepared body for replay');
  const fixture = JSON.parse(await fs.readFile('.sites-runtime/regression-current.json', 'utf8'));
  const runtime = JSON.parse(await fs.readFile('.sites-runtime/local-worker-runtime-current.json', 'utf8'));
  assert.ok(path.resolve(fixture.persistTo).startsWith(path.resolve('.sites-runtime') + path.sep));
  assert.equal(runtime.persistTo, fixture.persistTo);
  assert.equal(runtime.mode, 'api-off');
  assert.equal(runtime.sanitized, true);
  assert.equal(runtime.mailAndAIConfigured, false);
  assert.equal(runtime.inspectorUrl, null);
  assert.equal(new URL(origin).port, new URL(runtime.url).port, 'Use the owned live Worker port');
  process.kill(runtime.pid, 0);
  const route = scope === 'ORDER' ? '/api/admin/orders/status' : '/api/admin/bookings/status';
  const body = {op: 'preview-cancellation', targetStatus: 'CANCELLED', requestKey: crypto.randomUUID(), ...(scope === 'ORDER' ? {orderId: input.orderId, versionToken: input.versionToken} : {bookingId: input.bookingId, expectedVersion: input.expectedVersion})};
  const response = await fetch(origin + route, {method: 'POST', headers: {'Content-Type': 'application/json', Origin: origin, 'oai-authenticated-user-id': user.id, 'oai-authenticated-user-email': user.email, 'X-JHT-Subject': user.id}, body: JSON.stringify(body), signal: AbortSignal.timeout(45000)});
  const result = await response.json();
  assert.equal(response.status, 200, 'Explicit cancellation preview failed: ' + JSON.stringify(result));
  assert.equal(result.viewerSubject, user.id);
  assert.equal(result.quote.document.scopeKind, scope);
  const policyOverrides = Object.fromEntries(result.quote.document.lines.filter(line => line.amount !== null && line.amount > 0).map(line => [line.bookingId, waiverReason]));
  return {...input, policyQuoteId: result.quote.id, policyReviewed: true, policyOverrides};
}
