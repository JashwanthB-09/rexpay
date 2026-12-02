# rexPay

Risk-aware scam protection for elderly payment users. Every payment is scored for risk; risky ones get a safety question, a timed hold, guardian approval, or a block. A panic button cancels everything pending and locks outgoing payments, and screen sharing raises risk sharply.

Full write-up: [docs/PROJECT.md](docs/PROJECT.md)

## Structure

```
rexpay/
  app/        Expo (React Native) demo app, runs fully on-device
  backend/    Python (stdlib only) risk engine + HTTP API
  docs/       Project write-up, demo script, resume entry
```

## Run the app

```bash
cd app
npm install
npx expo start      # scan the QR code with Expo Go
npm test            # engine tests (Node)
```

The app contains its own copy of the risk engine, so no server is needed for the demo. Use the "Simulate screen sharing" switch to demo remote-access protection.

## Run the backend (optional)

```bash
cd backend
python3 server.py                       # http://localhost:8000
python3 -m unittest discover -s tests   # 11 tests
```

| Method | Path | Purpose |
|---|---|---|
| POST | /pay | Score and submit a payment |
| POST | /confirm | Confirm a medium-risk payment |
| POST | /guardian/approve | Guardian approves a held payment |
| POST | /guardian/reject | Guardian rejects a payment |
| POST | /panic | Cancel pending payments and lock |
| POST | /unlock | Lift the lock |
| GET | /payments | List payments (also releases expired, approved holds) |

Example:

```bash
curl -X POST localhost:8000/pay -H 'Content-Type: application/json' \
  -d '{"amount":5000,"payee_id":"stranger","screen_share_active":true}'
```

## Protection levels

| Score | Level | Behaviour |
|---|---|---|
| 0-29 | LOW | Pays instantly |
| 30-59 | MEDIUM | Safety question, then confirm |
| 60-89 | HIGH | 10-minute hold and guardian approval (both required) |
| 90+ | CRITICAL | Blocked |

## Demo (2 minutes)

1. Send ₹500 to Ravi: pays instantly.
2. Send ₹5000 to "Unknown Person": safety question, medium risk, confirm.
3. Turn on screen-share simulation and send again: high risk, held.
4. Open the Guardian tab and approve; payment releases only after the timer ends.
5. Send to "Fake Bank Support" and answer "Yes, someone asked me": blocked.
6. Press PANIC: pending payments cancelled, payments locked.

## Limitations

- Payments are simulated; there are no real money rails.
- Screen-share detection is simulated with a switch. A real build needs native detection (for example Android `FLAG_SECURE` and screen-capture/overlay checks, iOS `UIScreen.isCaptured`).
- Guardian approval runs in the same app for the demo. A real build needs a second device and push notifications.
- Risk weights are hand-tuned, not learned from fraud data.
- A coerced user can answer the safety question falsely; the hold and guardian steps are the backstop.
