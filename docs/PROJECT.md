# rexPay: Risk-Aware Scam Protection for Elderly Payment Users

A fraud-prevention payment app that slows down, questions, and escalates suspicious transactions before money leaves the account, built around how elderly users actually get scammed.

---

## 1. Problem

Elderly users are the most targeted group for payment scams: fake bank calls, remote-access ("screen share") fraud, fake KYC/refund links, and urgent "family emergency" pretexts. Standard payment apps optimise for speed, which is exactly what scammers exploit. By the time a victim realises, the transfer is irreversible.

**Goal:** add friction only where risk is high, and put a trusted second person in the loop.

## 2. Solution Overview

rexPay scores every transaction for risk and applies graduated protections:

| Risk level | Behaviour |
|---|---|
| Low | Pays instantly, no friction |
| Medium | Safety question + short confirmation |
| High | Timed hold + guardian approval required |
| Critical | Blocked, guardian and user alerted |

## 3. Core Features

1. **Risk scoring engine**: scores each payment from signals such as amount vs. user history, new/unknown payee, time of day, transaction velocity, payee reputation, and whether a remote session is active.
2. **Timed hold**: risky payments wait for a cooling-off period (e.g. 10-30 min) before executing, giving the user time to think and cancel.
3. **Guardian approval**: a trusted contact (family member) must approve high-risk payments from their own device.
4. **Safety question**: a plain-language prompt such as "Did someone call you and ask you to make this payment?" Answers feed the risk score; a "yes" escalates immediately.
5. **Panic button**: one tap cancels pending payments, locks outgoing transfers, and notifies the guardian.
6. **Screen-share blocking**: detects active screen sharing / remote-access apps and blocks sensitive screens and payments while it is on.

## 4. Risk Scoring Logic (Example)

```
risk = 0
if amount > 3 * user_avg_amount:      risk += 30
if payee_is_new:                      risk += 20
if payee_flagged_or_low_reputation:   risk += 25
if unusual_hour (11pm-5am):           risk += 10
if multiple_payments_last_hour:       risk += 15
if screen_share_active:               risk += 40
if safety_answer == "told_to_pay":    risk += 40

LOW      < 30
MEDIUM   30-59
HIGH     60-89
CRITICAL >= 90
```

Weights are tunable; a production version would learn them from labelled fraud data.

## 5. Architecture

```
[Mobile App (Expo / React Native)]
        |
        v
[Transaction API]  -->  [Risk Engine]  -->  [Rules + Score]
        |                     |
        v                     v
[Hold Queue / Timer]    [Payee Reputation Store]
        |
        v
[Guardian Notification Service] --> [Guardian App/Approval]
        |
        v
[Payment Executor (mock/sandbox)]
```

- **Frontend:** Expo (React Native) demo app
- **Backend:** API with risk engine, hold queue, and approval workflow
- **Notifications:** push/SMS to guardian
- **Payments:** simulated/sandbox for the demo

## 6. User Flow

1. User enters payee and amount.
2. App computes risk score.
3. **Low:** payment completes.
4. **Medium:** safety question, then confirm.
5. **High:** timed hold starts, guardian is notified, and the payment executes only after approval and the hold expiring.
6. **Any time:** panic button cancels everything pending.

## 7. Threat Model

| Scam type | rexPay defence |
|---|---|
| Fake bank-official call | Safety question, hold, guardian check |
| Remote-access / screen-share fraud | Screen-share detection and blocking |
| Urgent "family emergency" | Timed hold gives time to verify |
| Mule / new-payee transfers | New-payee and reputation scoring |
| Repeated small drains | Velocity checks |

**Limitations:** a coerced user can still answer the safety question falsely; a compromised guardian device weakens approval; the demo uses mock payments and no real money rails.

## 8. Tech Stack

- Expo / React Native
- Node.js or Python backend (risk engine)
- SQLite / Firebase (demo data)
- Push notifications (Expo Notifications)

## 9. Setup (Demo App)

```bash
git clone <repo-url>
cd rexpay
npm install
npx expo start
```

Scan the QR code with Expo Go to run the demo.

## 10. Demo Script (2 minutes)

1. Send a small payment to a known contact: instant.
2. Send a large payment to a new payee: risk score appears, hold starts.
3. Show the guardian approval request on the second device.
4. Turn on screen sharing: payments are blocked.
5. Hit the panic button: pending payments cancelled.

## 11. Future Work

- ML-based risk scoring trained on real fraud patterns
- UPI integration and payee-reputation sharing
- Voice-call detection during payments
- Multi-guardian approval and audit logs
- Accessibility: larger text, voice prompts, regional languages

## 12. Resume Entry

**rexPay: Scam-Protection Payment App** | Expo, Python/Node.js
- Designed a risk-scoring payment flow with timed holds, guardian approval, and safety questions to stop scam transfers targeting elderly users.
- Built screen-share blocking and a panic button to defend against remote-access fraud.
- Delivered a live Expo demo showing graduated, risk-based friction.

---

*Note: the architecture, scoring weights, and thresholds above are illustrative. Adjust them to match what you actually built before using this in interviews.*
