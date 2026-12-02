import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from rexpay_api.risk import Payment, score_payment, level_for
from rexpay_api.store import Store


def pay(**kw):
    base = dict(amount=500, payee_id="ravi", hour=12, known_payees=["ravi"])
    base.update(kw)
    return Payment(**base)


class RiskTests(unittest.TestCase):
    def test_low_risk_known_payee(self):
        r = score_payment(pay())
        self.assertEqual(r.level, "LOW")
        self.assertEqual(r.score, 0)

    def test_new_payee_large_amount_is_medium(self):
        r = score_payment(pay(payee_id="stranger", amount=5000))
        self.assertEqual(r.score, 50)
        self.assertEqual(r.level, "MEDIUM")

    def test_screen_share_pushes_to_high(self):
        r = score_payment(pay(payee_id="stranger", screen_share_active=True))
        self.assertEqual(r.level, "HIGH")

    def test_told_to_pay_plus_flagged_is_critical(self):
        r = score_payment(pay(payee_id="fake", flagged_payees=["fake"],
                              safety_answer="told_to_pay", screen_share_active=True))
        self.assertEqual(r.level, "CRITICAL")

    def test_level_boundaries(self):
        self.assertEqual(level_for(29), "LOW")
        self.assertEqual(level_for(30), "MEDIUM")
        self.assertEqual(level_for(60), "HIGH")
        self.assertEqual(level_for(90), "CRITICAL")


class StoreTests(unittest.TestCase):
    def setUp(self):
        self.t = [1000.0]
        self.store = Store(clock=lambda: self.t[0])

    def high(self):
        return self.store.submit(pay(payee_id="stranger", screen_share_active=True))

    def test_low_completes_immediately(self):
        self.assertEqual(self.store.submit(pay())["status"], "COMPLETED")

    def test_high_needs_both_hold_and_guardian(self):
        rec = self.high()
        self.assertEqual(rec["status"], "HELD_AWAITING_GUARDIAN")
        self.t[0] += 700
        self.store.tick()
        self.assertEqual(rec["status"], "HELD_AWAITING_GUARDIAN")  # no approval yet
        self.store.guardian_approve(rec["id"])
        self.store.tick()
        self.assertEqual(rec["status"], "COMPLETED")

    def test_approval_before_hold_expiry_does_not_release(self):
        rec = self.high()
        self.store.guardian_approve(rec["id"])
        self.store.tick()
        self.assertEqual(rec["status"], "HELD_AWAITING_GUARDIAN")

    def test_critical_blocked(self):
        rec = self.store.submit(pay(payee_id="x", flagged_payees=["x"], safety_answer="told_to_pay",
                                    screen_share_active=True))
        self.assertEqual(rec["status"], "BLOCKED")

    def test_panic_cancels_and_locks(self):
        rec = self.high()
        out = self.store.panic()
        self.assertEqual(out["cancelled"], 1)
        self.assertEqual(rec["status"], "CANCELLED")
        self.assertEqual(self.store.submit(pay())["status"], "BLOCKED")
        self.store.unlock()
        self.assertEqual(self.store.submit(pay())["status"], "COMPLETED")

    def test_guardian_reject(self):
        rec = self.high()
        self.store.guardian_reject(rec["id"])
        self.assertEqual(rec["status"], "CANCELLED")


if __name__ == "__main__":
    unittest.main()
