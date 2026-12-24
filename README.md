# MediCare — Doctor Appointment Booking System (Server)

**Topic:** A full-stack Doctor Appointment Booking & Health Awareness platform with Patient, Doctor, and Admin roles—featuring real-time slot availability without double booking, Stripe payment verification, role-based dashboards with analytics charts, and doctor-authored health precaution posts.

---

## Live Links & Repositories

| Resource | URL |
| :--- | :--- |
| **Live Server (Backend)** | https://backend-ten-sable-30.vercel.app |
| **Live Client (Frontend)** | https://frontend-five-lake-4mcovqbjpq.vercel.app |
| **GitHub Repo (Server)** | https://github.com/rahimsoftdev/Doctor-Appointment-Booking-System-server |
| **GitHub Repo (Client)** | https://github.com/rahimsoftdev/Doctor-Appointment-Booking-System-client |

---

## Test Login Credentials

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin123@gmail.com` | `admin123` |
| **Doctor** | `doctor123@gmail.com` | `doctor123` |
| **Patient** | `patient123@gmail.com` | `patient123` |

---

## Problem Statement

Online medical appointment systems fail when time slots can be double-booked, unpaid reservations block doctors' calendars, user roles can be bypassed from client code, or unverified users edit other people's medical posts and schedules. This backend provides a secure, role-enforced API with real-time availability checks, server-verified Stripe payments, automated onboarding emails, and moderated precautionary health posts.

---

## User Roles & Permissions

- **Patient:** Registers/logs in, browses doctors and health precaution posts, checks live slot availability, initiates and verifies paid bookings, views personal booking & payment history, submits a doctor onboarding application, and edits own profile settings.
- **Doctor:** Updates consultation schedule (available weekdays, time slots, off-dates, fees, chamber address, bio), manages own appointments (approve, complete, reschedule with reason, cancel with reason), creates/updates/deletes own precautionary health posts (and views admin rejection feedback), and edits own profile settings.
- **Admin:** Views platform-wide analytics and revenue, reviews and approves/rejects doctor applications, moderates doctor health precaution posts (approve or reject with a feedback message), monitors all appointments and payments, manages users (role changes, blocking/unblocking, deletion), and edits own profile settings.

---

## Key Features (Platform Capabilities)

- **Doctor Directory & Live Slot Calculation:** Public listing with search, specialty/weekday/fee filters, sorting, and pagination, plus per-date slot availability showing which slots are open vs. booked.
- **Double-Booking Prevention & Paid Appointments:** Strict slot validation checks doctor availability, off-dates, weekdays, and existing active bookings (`409 Conflict`) both before checkout and upon Stripe verification.
- **Doctor Application Workflow & Email Notifications:** Patients can apply to become verified doctors; admins receive email alerts and approving an application automatically creates the doctor directory profile, promotes the user role, and emails congratulations to the applicant.
- **Doctor Health Precaution Posts ("Health Alerts"):** Doctors publish precautionary posts listing cover images, descriptions, possible diseases, and remedies (`approved` by default on public Health Alerts, with full owner-only update/delete and admin reject-with-message moderation).
- **Dashboard Analytics & Profile Management:** Real MongoDB aggregations power Patient, Doctor, and Admin dashboard overview counts, monthly trend series, and status breakdowns, alongside profile updates across roles.
- **Strict Role, Block & Ownership Security:** Protected routes verify JWTs, check real-time user block/role state in MongoDB, block cross-role access, and enforce ownership on doctor schedules, appointments, and health posts.

---

## Tech Stack

- **Runtime & Framework:** Node.js, Express 5 (`type: "module"`)
- **Database:** MongoDB Atlas + Mongoose v8
- **Authentication & Security:** Better Auth (`mongodbAdapter`), JWT (`jsonwebtoken`), `bcryptjs`, `cookie-parser`, `cors`
- **Validation:** Zod v4 (`validateBody`, `validateQuery`)
- **Payments & Email:** Stripe SDK (Test/Sandbox mode), Nodemailer (SMTP)
- **Deployment:** Vercel Serverless (`api/index.js` + `vercel.json`)

---

## Where the Token Is Stored & Why

- **Storage Location:** Signed 7-day JWTs (`{ userId, email, role }`) are stored in an **`httpOnly` cookie** (`token`) rather than client-managed `localStorage`. In production (`NODE_ENV === "production"` or `VERCEL === "1"`), the cookie sets `httpOnly: true`, `secure: true`, and `sameSite: "none"`.
- **Why:** `httpOnly` cookies cannot be read by JavaScript (`document.cookie`), defending against XSS token theft. Paired with the frontend's same-origin proxy for `/api/auth/*` and `/api/v1/*`, authentication cookies stay first-party across browsers. Every protected endpoint runs `verifyToken`, which re-checks the user's current `role` and `isBlocked` status in MongoDB so role updates or account blocks take effect immediately.

---

## Design Decisions & Why

1. **Payment-First Checkout Verification (`payment.service.js`):** Slots are validated before creating a Stripe Checkout Session, and database records (`Appointment` + `Payment`) are created only after `POST /api/v1/payments/verify-session` verifies `payment_status === "paid"` directly from Stripe and re-checks for slot conflicts. *Why:* Prevents abandoned checkouts from locking doctor time slots and blocks forged payment confirmations.
2. **Memoized Serverless App Initialization (`ensureAppInitialized` in `src/app.js`):** Both `src/server.js` (local) and `api/index.js` (Vercel serverless) await a single cached `ensureAppInitialized()` promise that connects MongoDB and initializes Better Auth (clearing on failure so retries work). *Why:* Ensures Vercel cold starts initialize DB and auth cleanly without duplicating startup logic.

---

## Database Collections & Main API Endpoints

### Collections
- `user` (Accounts, roles, block status, profile info)
- `DoctorApplications` (Onboarding requests & review status)
- `Doctors` (Public specialist profiles, fees, schedules, off-dates)
- `Appointments` (Verified bookings, status lifecycle, reschedule/cancel reasons)
- `Payments` (Stripe-verified transaction records)
- `HealthPosts` (Doctor precautionary posts, possible diseases, remedies, moderation status)

### Core Endpoints
- **Health:** `GET /`, `GET /api/health`
- **Auth:** `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `POST /api/v1/auth/sync-token`, `POST /api/v1/auth/logout`, `GET /api/v1/auth/me`, plus `/api/auth/*` (Better Auth)
- **Users & Profile:** `PUT /api/v1/users/me`, `GET /api/v1/users`, `PATCH /api/v1/users/:id/role`, `PATCH /api/v1/users/:id/block`, `DELETE /api/v1/users/:id`
- **Doctor Applications:** `POST /api/v1/doctor-applications`, `GET /api/v1/doctor-applications/me`, `GET /api/v1/doctor-applications`, `PATCH /api/v1/doctor-applications/:id/approve`, `PATCH /api/v1/doctor-applications/:id/reject`
- **Doctors:** `GET /api/v1/doctors`, `GET /api/v1/doctors/:id`, `GET /api/v1/doctors/me`, `PUT /api/v1/doctors/me`
- **Payments & Appointments:** `POST /api/v1/payments/checkout-session`, `POST /api/v1/payments/verify-session`, `GET /api/v1/payments`, `GET /api/v1/appointments/my`, `GET /api/v1/appointments/doctor`, `GET /api/v1/appointments`, `PATCH /api/v1/appointments/:id/doctor-action`
- **Health Posts:** `GET /api/v1/health-posts`, `GET /api/v1/health-posts/:id`, `GET /api/v1/health-posts/my`, `GET /api/v1/health-posts/my/:id`, `POST /api/v1/health-posts`, `PUT /api/v1/health-posts/:id`, `DELETE /api/v1/health-posts/:id`, `GET /api/v1/health-posts/admin`, `PATCH /api/v1/health-posts/:id/status`
- **Dashboard Analytics:** `GET /api/v1/dashboard/admin`, `GET /api/v1/dashboard/doctor`, `GET /api/v1/dashboard/patient`

---

## Local Setup & Environment Variables

```bash
git clone https://github.com/rahimsoftdev/Doctor-Appointment-Booking-System-server.git
cd Doctor-Appointment-Booking-System-server
npm install
```

Create `backend/.env` based on `backend/.env.example`:

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:3000
BETTER_AUTH_URL=http://localhost:3000

MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
BETTER_AUTH_SECRET=your_better_auth_secret

GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret

STRIPE_SECRET_KEY=your_stripe_test_secret_key
STRIPE_WEBHOOK_SECRET=

SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_USER=your_smtp_email
SMTP_PASS=your_smtp_app_password
MAIL_FROM_NAME=MediCare
```

Run locally or seed sample health posts:

```bash
npm run dev
node src/scripts/seedHealthPosts.js
```
