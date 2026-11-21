# Backend / feature notes (not built yet – UI only)

## Registration portal
- Auto e-mail to the candidate after successful payment: application form (PDF) + fee receipt (PDF).
- "Email Profile" / "Email Fee Receipt" buttons should send the document to the registered e-mail on demand.
- Application PDF download (server-side PDF so it matches the on-screen form) and fee receipt with real, verifiable QR code.
- Real OTP (mobile + e-mail) for sign-up verification, forgot password and forgot login id.
- Passwords stored hashed (bcrypt/argon2); rate-limit sign-in; real CAPTCHA.
- Payment gateway (UPI / cards / net banking), webhook confirmation, unique transaction id, refund handling.
- Document upload to secure storage (virus scan, 2 MB limit, PDF/JPG/PNG), with admin verification status per document.
- Application number series and enrolment number generation on admission confirmation.
- Admin dashboard: view/verify applications, confirm admission, publish notices, fee demands, fines, results.

## Student dashboard (after admission is confirmed)
- Year-wise fee demand + online payment + receipts for the whole course duration.
- Result publishing (semester-wise) with downloadable marksheet.
- Fines / dues raised by the institute, with online payment.
- Notices (targeted by course / year), with e-mail + SMS alert.
- Profile update requests, document re-upload requests.
