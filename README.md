# MediCare — Doctor Appointment Booking System (Server)

**Topic & Roles:** Express.js + MongoDB REST API powering **MediCare** (`Patient`, `Doctor`, `Admin`)—handling Better Auth (Email/Password + Google OAuth), JWT cookie authentication, role & ownership authorization, doctor schedules, double-booking prevention, Stripe checkout verification, health precaution posts CRUD, and dashboard analytics.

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

Healthcare appointment platforms require strict server-side guarantees: patients must not be able to double-book the same doctor's date and time slot, unpaid bookings must not lock schedules, role boundaries (`patient` vs `doctor` vs `admin`) must be enforced regardless of client UI, and users must only edit or delete records they own. This backend enforces all business rules, schema validations, ownership checks, and payment verifications centrally.

---

## Roles & Access Control

- **Middlewares ([auth.middleware.js](src/middlewares/auth.middleware.js)):**
  - `verifyToken`: Extracts JWT from the `httpOnly` `token` cookie (or `Bearer` header), verifies signature, re-fetches the user from MongoDB to enforce real-time `role` updates and `isBlocked` enforcement (`403 Forbidden`), and attaches `req.user`.
  - `verifyAdmin`, `verifyDoctor`, `verifyPatient`: Rejects requests outside the allowed role with `403 Forbidden` even when a valid JWT is provided.
- **Validation Middlewares ([validate.middleware.js](src/middlewares/validate.middleware.js)):**
  - `validateBody(schema)` & `validateQuery(schema)` using **Zod v4**.

---

## Database Collections

1. **`user` (Better Auth / Users):** Accounts, roles (`patient`, `doctor`, `admin`), `isBlocked`, `phone`, `address`, `image`.
2. **`DoctorApplications`:** Patient submissions to become verified doctors (`Pending`, `Approved`, `Rejected`, `rejectionReason`).
3. **`Doctors`:** Public specialist profiles (`specialization`, `qualification`, `licenseNumber`, `experienceYears`, `consultationFee`, `chamberAddress`, `availableDays`, `timeSlots`, `blockedDates`, `isAvailable`).
4. **`Appointments`:** Patient consultations (`appointmentDate`, `timeSlot`, `symptoms`, `fee`, `status` [`Pending`, `Paid`, `Approved`, `Completed`, `Cancelled`], `paymentStatus`, `transactionId`, `statusReason`, `rescheduledFrom`, `suggestedDate`).
5. **`Payments`:** Verified Stripe transactions (`appointmentId`, `patientId`, `doctorId`, `amount`, `currency`, `stripeSessionId`, `transactionId`, `status`).
6. **`HealthPosts`:** Doctor-authored precautionary guides (`title`, `image`, `category`, `description`, `possibleDiseases`, `remedies`, `status` [`approved`, `rejected`], `rejectionMessage`, `doctorUserId`).

---

## API Routes (`/api/v1` & `/api/auth`)

- **Health & Root:**
  - `GET /` — API status
  - `GET /api/health` — Server + MongoDB connection status
- **Authentication (`/api/auth/*` & `/api/v1/auth`):**
  - `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `POST /api/v1/auth/logout`
  - `POST /api/v1/auth/sync-token` — Exchanges Better Auth Google OAuth session for `httpOnly` JWT cookie
  - `GET /api/v1/auth/me` (`verifyToken`)
- **Users & Self-Profile (`/api/v1/users`):**
  - `PUT /api/v1/users/me` (`verifyToken`) — Any authenticated role edits own profile (`name`, `phone`, `address`, `image`); syncs doctor/post metadata if doctor
  - `GET /api/v1/users`, `PATCH /api/v1/users/:id/role`, `PATCH /api/v1/users/:id/block`, `DELETE /api/v1/users/:id` (`verifyAdmin`)
- **Doctor Onboarding (`/api/v1/doctor-applications`):**
  - `POST /` (`verifyPatient`), `GET /me` (`verifyToken`)
  - `GET /`, `PATCH /:id/approve`, `PATCH /:id/reject` (`verifyAdmin`, sends Nodemailer alerts)
- **Doctors Directory & Schedule (`/api/v1/doctors`):**
  - `GET /` — Public directory with server-side `search`, `specialization`, `minFee`, `maxFee`, `day`, `sortBy`, `order`, `page`, `limit`
  - `GET /:id?date=YYYY-MM-DD` — Public details + live booked vs. available time slots
  - `GET /me`, `PUT /me` (`verifyDoctor`)
- **Payments & Booking (`/api/v1/payments`):**
  - `POST /checkout-session` (`verifyPatient`) — Validates slot availability (no double booking) and creates Stripe Checkout Session
  - `POST /verify-session` (`verifyPatient`) — Verifies Stripe payment status on server, prevents duplicate verification, re-checks slot conflict, and saves `Appointment` + `Payment`
  - `GET /` (`verifyAdmin`) — Paginated payment monitoring + total revenue
- **Appointments (`/api/v1/appointments`):**
  - `GET /my` (`verifyPatient`), `GET /doctor` (`verifyDoctor`), `GET /` (`verifyAdmin`)
  - `PATCH /:id/doctor-action` (`verifyDoctor`, ownership checked: `approve`, `complete`, `reschedule` with date/slot + reason & conflict check, `cancel` with reason)
- **Health Precaution Posts (`/api/v1/health-posts`):**
  - `GET /` & `GET /:id` — Public approved posts only (search, category, sort, pagination)
  - `GET /my`, `GET /my/:id`, `POST /`, `PUT /:id`, `DELETE /:id` (`verifyDoctor` + strict `doctorUserId` ownership check)
  - `GET /admin`, `PATCH /:id/status` (`verifyAdmin` — approve or reject with required message)
- **Dashboard Analytics (`/api/v1/dashboard`):**
  - `GET /admin` (`verifyAdmin`), `GET /doctor` (`verifyDoctor`), `GET /patient` (`verifyPatient`) — MongoDB aggregations for summary stats, 6-month trend series, status distributions, and recent records.

---

## Tech Stack (Server)

- **Runtime & Framework:** Node.js, Express 5 (`type: "module"`)
- **Database:** MongoDB Atlas with Mongoose v8
- **Auth & Security:** Better Auth (`mongodbAdapter`), `jsonwebtoken`, `bcryptjs`, `cookie-parser`, `cors`
- **Validation:** Zod v4
- **Payments & Email:** Stripe SDK (Test/Sandbox mode), Nodemailer (SMTP)
- **Deployment:** Vercel Serverless (`api/index.js` + `vercel.json`)

---

## Token Storage & Security Decision

- **Where tokens are stored:** On login/register or Google OAuth sync, the Express backend signs a 7-day JWT (`{ userId, email, role }`) and stores it inside an **`httpOnly` cookie** (`token`) rather than returning it for `localStorage`.
- **Why:** `httpOnly` cookies cannot be read via client-side JavaScript (`document.cookie`), mitigating token theft from XSS vulnerabilities. In production (`NODE_ENV === "production"` or `VERCEL === "1"`), cookies are configured with `secure: true` and `sameSite: "none"`, while the Next.js frontend proxies `/api/auth/*` and `/api/v1/*` on the same origin so cookies remain first-party. Every protected route re-checks the user record in MongoDB so blocking an account or changing a role takes effect immediately.

---

## Design Decision: Serverless Lazy Initialization & Double-Booking Guard

1. **Memoized Serverless Init (`ensureAppInitialized` in `src/app.js`):** Instead of initializing MongoDB and Better Auth only inside `app.listen()` (`src/server.js`), `api/index.js` awaits a memoized `ensureAppInitialized()` promise before passing each request to Express. Failed initialization clears the cached promise so subsequent requests recover cleanly, while both local dev (`src/server.js`) and Vercel serverless (`api/index.js`) share the exact same initialization path.
2. **Server-Side No-Double-Booking Rule (`validateBookableSlot`):** Both checkout creation and post-payment verification validate weekday schedules, off-dates, and active bookings (`Pending`, `Paid`, `Approved`, `Completed`) for `{ doctorId, appointmentDate, timeSlot }`, returning `409 Conflict` if already taken.

---

## Local Setup & Environment Variables

### 1. Clone & Install

```bash
git clone https://github.com/rahimsoftdev/Doctor-Appointment-Booking-System-server.git
cd Doctor-Appointment-Booking-System-server
npm install
```

### 2. Configure Environment Variables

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

### 3. Run & Seed

```bash
# Development server (auto-reload)
npm run dev

# Optional: Seed 10 approved health awareness posts
node src/scripts/seedHealthPosts.js
```
