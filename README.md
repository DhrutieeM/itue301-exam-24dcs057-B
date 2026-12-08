# MediSlot Clinic Appointment Booking System

Repository: `itue301-exam-24dcs057-B`

MediSlot is built with React/Vite, Express.js, MongoDB, Mongoose, JWT, bcrypt, node-cache, and Node.js EventEmitter.

## Project structure

- `frontend/` - React client
- `backend/` - Express API
- `README.md` - setup and required evidence
- `.gitignore`

## Backend setup

```powershell
cd backend
npm install
Copy-Item .env.example .env
npm run seed
npm start
```

The seed script creates three doctors and one doctor login:

- Email: `doctor@medislot.test`
- Password: `doctor123`

MongoDB must be running on `mongodb://127.0.0.1:27017/medislot`. Never commit the real `backend/.env`; only `.env.example` is committed.

## Frontend setup

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Set `VITE_API_URL=http://localhost:5000/api/v1` in `frontend/.env`.

## API

Backend: `http://localhost:5000`

- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `GET /api/v1/doctors`
- `PATCH /api/v1/doctors/:id`
- `POST /api/v1/appointments`
- `GET /api/v1/appointments/my`
- `PATCH /api/v1/appointments/:id/cancel`
- `PATCH /api/v1/appointments/:id/status`

The API reaches Richardson Maturity Model Level 2. It uses resource-oriented URLs and standard HTTP methods/status codes. It does not implement hypermedia controls, so it is not Level 3.

## Lazy-loading bundle evidence

Run `npm run build` in `frontend/`. Capture the Vite bundle output and confirm that `DoctorPanel` appears as a separate chunk. Then open `/doctor` in DevTools under Network throttling Slow 3G and show that the chunk is downloaded only on first doctor-route visit.

| Build | Main JS bundle size |
|---|---:|
| Before lazy loading | 272.41 kB |
| After lazy loading | 273.51 kB |

The lazy-loaded build also produced `dist/assets/DoctorPanel-D0ck0RxJ.js` at 0.30 kB.

## Cache response-time evidence
The cache uses the key `doctors:all` with a 60-second TTL and the `X-Cache` header is set to `MISS` or `HIT`.
The following timings are genuine local `curl.exe` measurements, not Postman measurements. Requests were sent to `GET http://localhost:5000/api/v1/doctors`; a backend restart cleared the in-memory cache before each MISS sample.

| Run | X-Cache | Response time (ms) |
|---|---|---:|
| MISS 1 | MISS | 26.60 |
| MISS 2 | MISS | 46.91 |
| MISS 3 | MISS | 45.12 |
| HIT 1 | HIT | 4.94 |
| HIT 2 | HIT | 5.56 |
| HIT 3 | HIT | 4.12 |

MISS average: 39.54 ms. HIT average: 4.87 ms. The cache hits are faster because MongoDB is not queried.

Postman response-time and screenshot evidence still requires manual capture by the student.

## Database and concurrency design

All three Mongoose models use `{ timestamps: true }`. Appointment also has `{ doctorId: 1, date: 1, timeSlot: 1 }` and `{ patientId: 1, date: -1 }` indexes. An extra sparse unique `activeSlot` index uses `doctorId|YYYY-MM-DD|timeSlot`; active appointments reserve the slot atomically, cancellation releases it by clearing `activeSlot`, and a duplicate insert returns a duplicate-key 409. MongoDB-level protection covers simultaneous requests better than `findOne()` alone, though the application still performs a meaningful clash check and a database index is the final authority.

Appointment dates are normalized as strict `YYYY-MM-DD` UTC midnight values. The middleware rejects invalid dates and past dates before database operations. The booking route uses the same UTC Date for clash checks, storage, and the active-slot key.

## EventEmitter evidence

The server exports one shared `appointmentEvents` EventEmitter. Booking emits `appointment-booked` after MongoDB save and the reminder listener handles it asynchronously for approximately two seconds. The HTTP 201 response is not awaited by the listener.

Actual isolated-server console evidence confirmed:

```text
[REMINDER] start 2026-12-08T09:14:40.657Z MS1796721280574329
[POST] [/api/v1/appointments] [201] [124.04 ms]
[REMINDER] done 2026-12-08T09:14:42.660Z MS1796721280574329
```

## Scaling analysis

With three backend instances, each local `node-cache` is independent and an availability update on one instance cannot invalidate the other caches, so Redis or another shared cache should provide the 60-second TTL and centralized invalidation. The in-process `EventEmitter` exists only in the instance that emitted it and can lose events after a process crash, so a durable queue such as RabbitMQ or Redis Streams is needed for reminders. Two instances can pass the same `findOne()` clash check before either save, so a database-level unique active-slot constraint, transaction or distributed lock must enforce the reservation atomically. Shared MongoDB, cache and queue infrastructure keeps the backend instances stateless and interchangeable.
