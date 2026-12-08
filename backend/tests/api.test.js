// End-to-end API checks. Starts the app against a throwaway "<db>_test" database.
require('dotenv').config({ quiet: true });
const assert = require('assert');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const app = require('../app');
const User = require('../models/User');
const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');
require('../listeners/reminderListener');

const uri = new URL(process.env.MONGO_URI);
uri.pathname = `${uri.pathname.replace(/\/$/, '') || '/medislot'}_test`;

let base;
let passed = 0;
let failed = 0;

const call = async (method, path, { token, body, raw } = {}) => {
  const res = await fetch(base + path, {
    method,
    headers: {
      ...(token && { Authorization: `Bearer ${token}` }),
      ...((body || raw) && { 'Content-Type': 'application/json' }),
    },
    body: raw ?? (body && JSON.stringify(body)),
  });
  const text = await res.text();
  return { status: res.status, headers: res.headers, text, data: JSON.parse(text) };
};

const check = async (name, fn) => {
  try {
    await fn();
    passed += 1;
    console.log(`  PASS ${name}`);
  } catch (err) {
    failed += 1;
    console.log(`  FAIL ${name}: ${err.message}`);
  }
};

const expect = (res, status) => assert.strictEqual(res.status, status, `got ${res.status} ${res.text}`);

(async () => {
  await mongoose.connect(uri.toString());
  await mongoose.connection.dropDatabase();
  await Promise.all([User.init(), Appointment.init()]);

  const [d500, dOff] = await Doctor.create([
    { name: 'Dr. A', specialization: 'General', consultationFee: 500 },
    { name: 'Dr. B', specialization: 'Ortho', consultationFee: 900, isAvailable: false },
  ]);
  await User.create({
    name: 'Doc', email: 'doc@test.in', phone: '9999999999', role: 'doctor',
    password: await bcrypt.hash('secret123', 10),
  });

  const server = app.listen(0);
  base = `http://localhost:${server.address().port}/api/v1`;

  const date = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
  const slot = (timeSlot, extra = {}) => ({ doctorId: d500.id, date, timeSlot, visitType: 'video', ...extra });
  let p1, p2, doc, first;

  await check('register ignores client role and hides password', async () => {
    const res = await call('POST', '/auth/register', {
      body: { name: 'P One', email: 'P1@test.in', phone: '9876543210', password: 'secret123', role: 'doctor' },
    });
    expect(res, 201);
    assert.strictEqual(res.data.user.role, 'patient');
    assert.strictEqual(res.data.user.email, 'p1@test.in');
    assert(!res.text.includes('password') && !res.text.includes('$2b$'));
  });
  await check('duplicate email -> 409', async () => {
    expect(await call('POST', '/auth/register', {
      body: { name: 'X', email: 'p1@test.in', phone: '9876543210', password: 'secret123' },
    }), 409);
  });
  await check('schema validation -> 400 with message list', async () => {
    const res = await call('POST', '/auth/register', { body: { email: 'bad', phone: '12', password: 'secret123' } });
    expect(res, 400);
    assert(res.data.errors.length >= 3);
  });
  await check('malformed JSON -> 400', async () => expect(await call('POST', '/auth/login', { raw: '{bad' }), 400));
  await check('wrong password -> 401', async () => {
    expect(await call('POST', '/auth/login', { body: { email: 'p1@test.in', password: 'nope123' } }), 401);
  });
  await check('login returns JWT with id, role, 1h expiry', async () => {
    const res = await call('POST', '/auth/login', { body: { email: 'p1@test.in', password: 'secret123' } });
    expect(res, 200);
    p1 = res.data.token;
    const payload = jwt.decode(p1);
    assert(payload.id && payload.role === 'patient' && payload.exp - payload.iat === 3600);
    assert(!res.text.includes('$2b$'));
    await call('POST', '/auth/register', {
      body: { name: 'P Two', email: 'p2@test.in', phone: '9876543211', password: 'secret123' },
    });
    p2 = (await call('POST', '/auth/login', { body: { email: 'p2@test.in', password: 'secret123' } })).data.token;
    doc = (await call('POST', '/auth/login', { body: { email: 'doc@test.in', password: 'secret123' } })).data.token;
  });

  await check('missing, invalid and expired token -> 401', async () => {
    expect(await call('GET', '/appointments/my'), 401);
    expect(await call('GET', '/appointments/my', { token: 'abc' }), 401);
    const expired = jwt.sign({ id: d500.id, role: 'patient' }, process.env.JWT_SECRET, { expiresIn: -10 });
    expect(await call('GET', '/appointments/my', { token: expired }), 401);
  });
  await check('role restrictions -> 403', async () => {
    expect(await call('PATCH', `/doctors/${d500.id}`, { token: p1 }), 403);
    expect(await call('POST', '/appointments', { token: doc, body: slot('09:00') }), 403);
    expect(await call('GET', '/appointments', { token: p1 }), 403);
    expect(await call('PATCH', `/appointments/${d500.id}/status`, { token: p1, body: { status: 'checked-in' } }), 403);
  });
  await check('validateAppointment rejects bad input -> 400', async () => {
    const bad = [
      slot('09:00', { doctorId: '123' }), slot('09:00', { date: '2020-01-01' }),
      slot('09:00', { date: '2027-02-30' }), slot('13:00'), slot('09:00', { visitType: 'phone' }),
    ];
    for (const body of bad) expect(await call('POST', '/appointments', { token: p1, body }), 400);
  });
  await check('unavailable or unknown doctor -> 400', async () => {
    expect(await call('POST', '/appointments', { token: p1, body: slot('09:00', { doctorId: dOff.id }) }), 400);
    expect(await call('POST', '/appointments', {
      token: p1, body: slot('09:00', { doctorId: new mongoose.Types.ObjectId().toString() }),
    }), 400);
  });
  await check('booking -> 201, server fee 400 for video, client fee/status ignored', async () => {
    const res = await call('POST', '/appointments', {
      token: p1, body: slot('09:00', { fee: 1, status: 'completed' }),
    });
    expect(res, 201);
    first = res.data.appointment;
    assert.strictEqual(first.fee, 400);
    assert.strictEqual(first.status, 'booked');
    assert(/^MS\d+$/.test(first.appointmentNo));
    assert.strictEqual(first.date, `${date}T00:00:00.000Z`);
  });
  await check('in-person fee equals consultation fee', async () => {
    const res = await call('POST', '/appointments', { token: p1, body: slot('09:30', { visitType: 'in-person' }) });
    expect(res, 201);
    assert.strictEqual(res.data.appointment.fee, 500);
  });
  await check('double booking -> 409', async () => {
    expect(await call('POST', '/appointments', { token: p2, body: slot('09:00') }), 409);
  });
  await check('two simultaneous requests: exactly one 201 and one 409', async () => {
    const results = await Promise.all([p1, p2].map((token) =>
      call('POST', '/appointments', { token, body: slot('12:30') })));
    assert.deepStrictEqual(results.map((r) => r.status).sort(), [201, 409]);
  });
  await check('my appointments: own only, newest first, doctor populated', async () => {
    const later = new Date(Date.now() + 9 * 864e5).toISOString().slice(0, 10);
    await call('POST', '/appointments', { token: p1, body: slot('10:00', { date: later }) });
    const res = await call('GET', '/appointments/my', { token: p1 });
    expect(res, 200);
    const list = res.data.appointments;
    assert(list[0].date.startsWith(later));
    assert.strictEqual(list[0].doctorId.name, 'Dr. A');
    assert(list.every((a) => a.patientId === jwt.decode(p1).id));
  });
  await check('cancel by non-owner -> 403', async () => {
    expect(await call('PATCH', `/appointments/${first._id}/cancel`, { token: p2 }), 403);
  });
  await check('cancel own -> 200, again -> 400, slot reusable', async () => {
    const res = await call('PATCH', `/appointments/${first._id}/cancel`, { token: p1 });
    expect(res, 200);
    assert.strictEqual(res.data.appointment.status, 'cancelled');
    expect(await call('PATCH', `/appointments/${first._id}/cancel`, { token: p1 }), 400);
    expect(await call('PATCH', `/appointments/${first._id}/status`, { token: doc, body: { status: 'checked-in' } }), 400);
    expect(await call('POST', '/appointments', { token: p2, body: slot('09:00') }), 201);
  });
  await check('status moves forward one step only', async () => {
    const { data } = await call('POST', '/appointments', { token: p1, body: slot('11:00') });
    const id = data.appointment._id;
    const move = (status) => call('PATCH', `/appointments/${id}/status`, { token: doc, body: { status } });
    expect(await move('completed'), 400);
    expect(await move('checked-in'), 200);
    expect(await move('booked'), 400);
    expect(await call('PATCH', `/appointments/${id}/cancel`, { token: p1 }), 400);
    expect(await move('in-consultation'), 200);
    expect(await move('completed'), 200);
    expect(await move('completed'), 400);
  });
  await check('bad id -> 400, unknown id -> 404, unknown route -> 404', async () => {
    expect(await call('PATCH', '/appointments/xyz/cancel', { token: p1 }), 400);
    expect(await call('PATCH', `/appointments/${new mongoose.Types.ObjectId()}/cancel`, { token: p1 }), 404);
    const res = await call('GET', '/nope');
    expect(res, 404);
    assert.strictEqual(res.data.success, false);
    assert(!res.text.includes('stack'));
  });
  await check('cache: MISS, HIT, invalidated by doctor PATCH', async () => {
    const miss = await call('GET', '/doctors');
    const hit = await call('GET', '/doctors');
    assert.strictEqual(miss.headers.get('x-cache'), 'MISS');
    assert.strictEqual(hit.headers.get('x-cache'), 'HIT');
    expect(await call('PATCH', `/doctors/${dOff.id}`, { token: doc }), 200);
    const after = await call('GET', '/doctors');
    assert.strictEqual(after.headers.get('x-cache'), 'MISS');
    assert.strictEqual(after.data.doctors.find((d) => d._id === dOff.id).isAvailable, true);
  });

  await new Promise((resolve) => setTimeout(resolve, 2200)); // let reminders finish
  console.log(`\n${passed} passed, ${failed} failed`);
  server.close();
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  process.exitCode = failed ? 1 : 0;
})().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect();
  process.exit(1);
});
