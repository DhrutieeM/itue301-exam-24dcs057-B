# MediSlot Clinic Appointment Booking System

Repository: `itue301-exam-24dcs057-B`

MediSlot is  built with React/Vite, Express.js, MongoDB, Mongoose, JWT, bcrypt, node-cache, and Node.js EventEmitter.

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

Send three requests to `GET http://localhost:5000/api/v1/doctors`, alternately observing `X-Cache: MISS` and `X-Cache: HIT`.

| Run | X-Cache | Response time (ms) |
|---|---|---:|
| MISS 1 | MISS | 30.07 |
| MISS 2 | MISS | 27.25 |
| MISS 3 | MISS | 32.70 |
| HIT 1 | HIT | 4.70 |
| HIT 2 | HIT | 5.63 |
| HIT 3 | HIT | 3.22 |

MISS average: 30.01 ms. HIT average: 4.52 ms. The cache hits are faster because MongoDB is not queried.

## Database and concurrency design

All three Mongoose models use `{ timestamps: true }`. Appointment also has `{ doctorId: 1, date: 1, timeSlot: 1 }` and `{ patientId: 1, date: -1 }` indexes. An extra sparse unique `activeSlot` index uses `doctorId|YYYY-MM-DD|timeSlot`; active appointments reserve the slot atomically, cancellation releases it by clearing `activeSlot`, and a duplicate insert returns a duplicate-key 409. MongoDB-level protection covers simultaneous requests better than `findOne()` alone, though the application still performs a meaningful clash check and a database index is the final authority.

## Scaling analysis

With three backend instances, the local `node-cache` instances are inconsistent: availability changes on one instance invalidate only that instance. Replace it with shared Redis or another shared cache for a 60-second TTL and centralized invalidation. The in-process `EventEmitter` will handle events only on the instance that emitted them, so replace it with a durable queue such as RabbitMQ or Redis Streams for reminders and scheduled work. The clash `findOne()` is also not an atomic reservation across instances. The sparse unique `activeSlot` index plus a transaction or distributed lock would provide database-level consistency, making services stateless apart from shared MongoDB and queue/cache infrastructure.
