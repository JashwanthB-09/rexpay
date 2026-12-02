// rexPay risk engine + payment store (JS port of backend/rexpay_api).
// Runs fully on-device so the demo works without a server.

export const WEIGHTS = {
  largeAmount: 30,
  newPayee: 20,
  flaggedPayee: 25,
  unusualHour: 10,
  velocity: 15,
  screenShare: 40,
  toldToPay: 40,
};

export const HOLD_MS = 10 * 60 * 1000; // 10 minutes for the demo

export const KNOWN_PAYEES = ['Ravi', 'Amma', 'Electricity Board'];
export const FLAGGED_PAYEES = ['Fake Bank Support', 'Lottery Claim'];

export function levelFor(score) {
  if (score >= 90) return 'CRITICAL';
  if (score >= 60) return 'HIGH';
  if (score >= 30) return 'MEDIUM';
  return 'LOW';
}

export function scorePayment(p) {
  let score = 0;
  const reasons = [];
  const avg = p.userAvgAmount ?? 1000;
  if (avg > 0 && p.amount > 3 * avg) {
    score += WEIGHTS.largeAmount;
    reasons.push('Amount is much larger than your usual payments');
  }
  if (!KNOWN_PAYEES.includes(p.payee)) {
    score += WEIGHTS.newPayee;
    reasons.push('You have not paid this person before');
  }
  if (FLAGGED_PAYEES.includes(p.payee)) {
    score += WEIGHTS.flaggedPayee;
    reasons.push('This payee has been reported for fraud');
  }
  if (p.hour >= 23 || p.hour < 5) {
    score += WEIGHTS.unusualHour;
    reasons.push('Unusual time of day');
  }
  if ((p.paymentsLastHour ?? 0) >= 3) {
    score += WEIGHTS.velocity;
    reasons.push('Several payments in a short time');
  }
  if (p.screenShare) {
    score += WEIGHTS.screenShare;
    reasons.push('Screen sharing or remote access is active');
  }
  if (p.safetyAnswer === 'told_to_pay') {
    score += WEIGHTS.toldToPay;
    reasons.push('You said someone told you to make this payment');
  }
  return { score, level: levelFor(score), reasons };
}

let nextId = 1;

// Pure helpers: each returns a new payment record.
export function createPayment(p, locked, now = Date.now()) {
  const id = String(nextId++);
  if (locked) {
    return {
      id, amount: p.amount, payee: p.payee, score: 100, level: 'CRITICAL',
      reasons: ['Outgoing payments are locked (panic mode)'],
      status: 'BLOCKED', createdAt: now, releaseAt: null, guardianApproved: false,
    };
  }
  const r = scorePayment(p);
  const status =
    r.level === 'LOW' ? 'COMPLETED'
    : r.level === 'MEDIUM' ? 'NEEDS_CONFIRMATION'
    : r.level === 'HIGH' ? 'HELD_AWAITING_GUARDIAN'
    : 'BLOCKED';
  return {
    id, amount: p.amount, payee: p.payee, score: r.score, level: r.level,
    reasons: r.reasons, status, createdAt: now,
    releaseAt: status === 'HELD_AWAITING_GUARDIAN' ? now + HOLD_MS : null,
    guardianApproved: false,
  };
}

export function confirmPayment(rec) {
  return rec.status === 'NEEDS_CONFIRMATION' ? { ...rec, status: 'COMPLETED' } : rec;
}

export function approvePayment(rec) {
  return rec.status === 'HELD_AWAITING_GUARDIAN' ? { ...rec, guardianApproved: true } : rec;
}

export function rejectPayment(rec) {
  return ['HELD_AWAITING_GUARDIAN', 'NEEDS_CONFIRMATION'].includes(rec.status)
    ? { ...rec, status: 'CANCELLED' }
    : rec;
}

// Release only if guardian approved AND hold expired.
export function tickPayment(rec, now = Date.now()) {
  if (rec.status === 'HELD_AWAITING_GUARDIAN' && rec.guardianApproved && now >= rec.releaseAt) {
    return { ...rec, status: 'COMPLETED' };
  }
  return rec;
}

export function panicAll(list) {
  let cancelled = 0;
  const out = list.map((r) => {
    if (['HELD_AWAITING_GUARDIAN', 'NEEDS_CONFIRMATION'].includes(r.status)) {
      cancelled += 1;
      return { ...r, status: 'CANCELLED' };
    }
    return r;
  });
  return { list: out, cancelled };
}
