"""rexPay risk scoring engine.

Scores a payment attempt 0-100+ from simple, explainable signals and maps the
score to a protection level. Weights are illustrative and tunable.
"""
from dataclasses import dataclass, field
from typing import List

WEIGHTS = {
    "large_amount": 30,
    "new_payee": 20,
    "flagged_payee": 25,
    "unusual_hour": 10,
    "velocity": 15,
    "screen_share": 40,
    "told_to_pay": 40,
}

LEVELS = [(90, "CRITICAL"), (60, "HIGH"), (30, "MEDIUM"), (0, "LOW")]


@dataclass
class Payment:
    amount: float
    payee_id: str
    hour: int  # 0-23 local time
    user_avg_amount: float = 1000.0
    known_payees: List[str] = field(default_factory=list)
    flagged_payees: List[str] = field(default_factory=list)
    payments_last_hour: int = 0
    screen_share_active: bool = False
    safety_answer: str = ""  # "", "ok", "told_to_pay"


@dataclass
class RiskResult:
    score: int
    level: str
    reasons: List[str]


def level_for(score: int) -> str:
    for threshold, name in LEVELS:
        if score >= threshold:
            return name
    return "LOW"


def score_payment(p: Payment) -> RiskResult:
    score = 0
    reasons: List[str] = []

    if p.user_avg_amount > 0 and p.amount > 3 * p.user_avg_amount:
        score += WEIGHTS["large_amount"]
        reasons.append("Amount is much larger than your usual payments")
    if p.payee_id not in p.known_payees:
        score += WEIGHTS["new_payee"]
        reasons.append("You have not paid this person before")
    if p.payee_id in p.flagged_payees:
        score += WEIGHTS["flagged_payee"]
        reasons.append("This payee has been reported for fraud")
    if p.hour >= 23 or p.hour < 5:
        score += WEIGHTS["unusual_hour"]
        reasons.append("Unusual time of day")
    if p.payments_last_hour >= 3:
        score += WEIGHTS["velocity"]
        reasons.append("Several payments in a short time")
    if p.screen_share_active:
        score += WEIGHTS["screen_share"]
        reasons.append("Screen sharing or remote access is active")
    if p.safety_answer == "told_to_pay":
        score += WEIGHTS["told_to_pay"]
        reasons.append("You said someone told you to make this payment")

    return RiskResult(score=score, level=level_for(score), reasons=reasons)
