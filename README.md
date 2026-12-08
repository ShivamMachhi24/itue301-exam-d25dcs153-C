# MediSlot: Clinic Appointment Booking System

ITUE301 Advanced Web Development Frameworks, Set B. Patients book and track appointments, doctors move patients through the visit, and the doctor list is cached.

**Stack:** React (Vite), Express, MongoDB with Mongoose, jsonwebtoken, bcrypt, node-cache, Node.js EventEmitter.

## Prerequisites
- Node.js 22.12 or newer
- MongoDB 6.0 or newer, local (Community Server) or MongoDB Atlas

## MongoDB setup
Local: start the MongoDB service and use `mongodb://127.0.0.1:27017/medislot`.
Atlas: create a free cluster, allow your IP, and put the connection string (with `/medislot` as the database) in `MONGO_URI`.

## Backend
```bash
cd backend
npm install
copy .env.example .env      # macOS/Linux: cp .env.example .env
# edit .env: MONGO_URI, JWT_SECRET, DOCTOR_PASSWORD
npm run seed                # 4 doctors (1 unavailable) + doctor login
npm start                   # http://localhost:5000
```
`npm run seed` is safe to repeat. It resets the seeded doctors' availability and the doctor password, and keeps appointments.

## Frontend
```bash
cd frontend
npm install
copy .env.example .env      # VITE_API_URL
npm run dev                 # http://localhost:5173
```

## Demo accounts
- **Doctor:** `DOCTOR_EMAIL` / `DOCTOR_PASSWORD` from `backend/.env` (created by the seed script with `role: 'doctor'`).
- **Patient:** use the Register tab. Registration always creates a patient.

## Demonstration
1. Register a patient and sign in.
2. Book Appointment: pick a doctor, switch visit type and watch the payable fee change (₹500 becomes ₹400 for video).
3. Book a slot, then book the same slot again to show the 409 message.
4. My Appointments: combine both filters, then cancel a booked appointment.
5. Open `/doctor` as the patient: you are redirected to `/my-appointments`.
6. Sign in as the doctor: toggle availability and move an appointment through each status.

## API (base `/api/v1`)

| Method | Endpoint | Access | Body | Success | Errors |
|---|---|---|---|---|---|
| POST | /auth/register | Public | name, email, password, phone | 201 | 400, 409 |
| POST | /auth/login | Public | email, password | 200 (JWT, 1h) | 400, 401 |
| GET | /doctors | Public | | 200 + `X-Cache` | |
| PATCH | /doctors/:id | Doctor | isAvailable (optional; flips if omitted) | 200 | 400, 401, 403, 404 |
| POST | /appointments | Patient | doctorId, date (YYYY-MM-DD), timeSlot, visitType | 201 | 400, 401, 403, 409 |
| GET | /appointments/my | Patient | | 200 | 401, 403 |
| PATCH | /appointments/:id/cancel | Owner | | 200 | 400, 401, 403, 404 |
| PATCH | /appointments/:id/status | Doctor | status (next step only) | 200 | 400, 401, 403, 404 |
| GET | /appointments | Doctor | | 200 | 401, 403 |

The last row is an addition to the eight required endpoints; the Doctor Panel needs it to list appointments.

**Assumption:** the paper's Doctor schema has no link to a User account, so a doctor login can manage every doctor and appointment.

## Richardson Maturity Model: Level 2
Resources have their own URIs (`/doctors`, `/appointments/:id`) and are used with proper HTTP verbs and status codes.
It is not Level 3 because responses contain no hypermedia links (HATEOAS).

## Bundle size (`npm run build`)

| Build | Main JS bundle | Gzip | DoctorPanel chunk |
|---|---|---|---|
| Before lazy loading | 347.90 kB | 102.88 kB | none |
| After `React.lazy` + `Suspense` | 342.49 kB | 102.65 kB | 7.56 kB (2.47 kB gzip) |

The main bundle shrinks by 5.41 kB because `DoctorPanel` (with its queue table, availability controls, and icons) is split into a separate chunk that patients never download. Full output is in `docs/evidence/`.

## Cache timing for GET /doctors (Postman)

| Request | MISS (ms) | HIT (ms) |
|---|---|---|
| 1 | _pending_ | _pending_ |
| 2 | _pending_ | _pending_ |
| 3 | _pending_ | _pending_ |
| **Average** | _pending_ | _pending_ |

Interpretation: _pending (write one sentence after measuring)._

To get a MISS in Postman, run `PATCH /doctors/:id` (or wait 60 s) and then GET; the next GET is a HIT.

For reference only, `npm run timing` (a Node script, not Postman) on the development container measured MISS average 4.14 ms and HIT average 2.40 ms.

## Scaling analysis (3 instances behind a load balancer)
Each instance has its own node-cache, so a PATCH clears only one copy and the others serve stale availability for up to 60 s: use a shared cache such as Redis.
The EventEmitter works only inside one process, so a pending reminder is lost if that instance stops: use a durable queue (BullMQ or RabbitMQ) with separate workers and retries.
Two instances can both pass the `findOne` clash check at the same moment: the partial unique index `unique_active_slot` makes MongoDB reject the second insert (returned as 409).
Stateless design means instances keep no shared state in memory; our JWT auth already fits this, and cache and jobs must move outside the process too.

## Tests
```bash
cd backend
npm test        # 20 end-to-end checks against a separate <database>_test database
```
`npm test` drops that `_test` database, so do not keep data in it.

## Postman
Import `postman/MediSlot.postman_collection.json`, set the collection variables `doctorPassword` and `date` (a future date), and run the requests in order.

## Structure
```
backend/   config models middleware controllers routes events listeners utils scripts tests
frontend/  src/{api,context,components,pages,utils}
docs/evidence/  build output, test results, console log
```
