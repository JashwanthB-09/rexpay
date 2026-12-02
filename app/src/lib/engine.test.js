// Run: node src/lib/engine.test.js   (needs "type": "module" or .mjs; uses dynamic import)
const assert = require('assert');

(async () => {
  const fs = require('fs');
  const path = require('path');
  // Load the ESM engine from CommonJS without a bundler.
  const src = fs.readFileSync(path.join(__dirname, 'engine.js'), 'utf8');
  const tmp = path.join(require('os').tmpdir(), `rexpay-engine-${process.pid}.mjs`);
  fs.writeFileSync(tmp, src);
  const e = await import(tmp);
  fs.unlinkSync(tmp);

  const base = { amount: 500, payee: 'Ravi', hour: 12 };

  assert.strictEqual(e.scorePayment(base).level, 'LOW');
  assert.strictEqual(e.scorePayment({ ...base, payee: 'Stranger', amount: 5000 }).score, 50);
  assert.strictEqual(e.scorePayment({ ...base, payee: 'Stranger', screenShare: true }).level, 'HIGH');
  assert.strictEqual(
    e.scorePayment({ ...base, payee: 'Fake Bank Support', screenShare: true, safetyAnswer: 'told_to_pay' }).level,
    'CRITICAL'
  );
  assert.strictEqual(e.levelFor(29), 'LOW');
  assert.strictEqual(e.levelFor(30), 'MEDIUM');
  assert.strictEqual(e.levelFor(60), 'HIGH');
  assert.strictEqual(e.levelFor(90), 'CRITICAL');

  // Hold + guardian flow
  const t0 = 1_000_000;
  let rec = e.createPayment({ ...base, payee: 'Stranger', screenShare: true }, false, t0);
  assert.strictEqual(rec.status, 'HELD_AWAITING_GUARDIAN');
  rec = e.tickPayment(rec, t0 + e.HOLD_MS + 1);
  assert.strictEqual(rec.status, 'HELD_AWAITING_GUARDIAN'); // not approved yet
  rec = e.approvePayment(rec);
  assert.strictEqual(e.tickPayment(rec, t0 + 1).status, 'HELD_AWAITING_GUARDIAN'); // hold not expired
  assert.strictEqual(e.tickPayment(rec, t0 + e.HOLD_MS + 1).status, 'COMPLETED');

  // Panic
  const a = e.createPayment({ ...base, payee: 'Stranger', screenShare: true }, false, t0);
  const { list, cancelled } = e.panicAll([a]);
  assert.strictEqual(cancelled, 1);
  assert.strictEqual(list[0].status, 'CANCELLED');
  assert.strictEqual(e.createPayment(base, true, t0).status, 'BLOCKED');

  console.log('engine tests passed');
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
