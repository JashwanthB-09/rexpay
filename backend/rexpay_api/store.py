"""In-memory payment store with timed holds and guardian approval."""
import time
import uuid
from typing import Dict, Optional

from .risk import Payment, score_payment

HOLD_SECONDS = {"MEDIUM": 0, "HIGH": 600, "CRITICAL": None}  # None = blocked


class Store:
    def __init__(self, clock=time.time):
        self.clock = clock
        self.payments: Dict[str, dict] = {}
        self.locked = False  # set by panic button

    def submit(self, payment: Payment, note: str = "") -> dict:
        if self.locked:
            return self._record(payment, None, "BLOCKED", ["Outgoing payments are locked (panic mode)"], note)

        result = score_payment(payment)
        level = result.level

        if level == "LOW":
            status = "COMPLETED"
        elif level == "MEDIUM":
            status = "NEEDS_CONFIRMATION"
        elif level == "HIGH":
            status = "HELD_AWAITING_GUARDIAN"
        else:
            status = "BLOCKED"
        return self._record(payment, result, status, result.reasons, note)

    def _record(self, payment, result, status, reasons, note):
        pid = uuid.uuid4().hex[:8]
        level = result.level if result else "CRITICAL"
        hold = HOLD_SECONDS.get(level)
        rec = {
            "id": pid,
            "amount": payment.amount,
            "payee_id": payment.payee_id,
            "score": result.score if result else 100,
            "level": level,
            "reasons": reasons,
            "status": status,
            "created": self.clock(),
            "release_at": self.clock() + hold if (status == "HELD_AWAITING_GUARDIAN" and hold) else None,
            "guardian_approved": False,
            "note": note,
        }
        self.payments[pid] = rec
        return rec

    def confirm(self, pid: str) -> Optional[dict]:
        rec = self.payments.get(pid)
        if rec and rec["status"] == "NEEDS_CONFIRMATION":
            rec["status"] = "COMPLETED"
        return rec

    def guardian_approve(self, pid: str) -> Optional[dict]:
        rec = self.payments.get(pid)
        if rec and rec["status"] == "HELD_AWAITING_GUARDIAN":
            rec["guardian_approved"] = True
        return rec

    def guardian_reject(self, pid: str) -> Optional[dict]:
        rec = self.payments.get(pid)
        if rec and rec["status"] in ("HELD_AWAITING_GUARDIAN", "NEEDS_CONFIRMATION"):
            rec["status"] = "CANCELLED"
        return rec

    def tick(self) -> None:
        """Release held payments only if guardian approved AND hold expired."""
        now = self.clock()
        for rec in self.payments.values():
            if rec["status"] == "HELD_AWAITING_GUARDIAN" and rec["guardian_approved"]:
                if rec["release_at"] is not None and now >= rec["release_at"]:
                    rec["status"] = "COMPLETED"

    def panic(self) -> dict:
        self.locked = True
        cancelled = 0
        for rec in self.payments.values():
            if rec["status"] in ("HELD_AWAITING_GUARDIAN", "NEEDS_CONFIRMATION"):
                rec["status"] = "CANCELLED"
                cancelled += 1
        return {"locked": True, "cancelled": cancelled}

    def unlock(self) -> dict:
        self.locked = False
        return {"locked": False}
