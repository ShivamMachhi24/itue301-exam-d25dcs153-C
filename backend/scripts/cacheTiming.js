// Times 3 MISS and 3 HIT calls of GET /doctors against a running server.
// MISS is forced by toggling a doctor (and toggling back), which clears the cache.
require('dotenv').config({ quiet: true });

const API = `http://localhost:${process.env.PORT || 5000}/api/v1`;

const json = async (path, options = {}) => (await fetch(API + path, options)).json();

const timed = async () => {
  const start = performance.now();
  const res = await fetch(`${API}/doctors`);
  await res.json();
  return { cache: res.headers.get('x-cache'), ms: performance.now() - start };
};

(async () => {
  const { token } = await json('/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: process.env.DOCTOR_EMAIL, password: process.env.DOCTOR_PASSWORD }),
  });
  const { doctors } = await json('/doctors');
  const toggle = () =>
    json(`/doctors/${doctors[0]._id}`, { method: 'PATCH', headers: { Authorization: `Bearer ${token}` } });

  const results = { MISS: [], HIT: [] };
  for (let i = 0; i < 3; i += 1) {
    await toggle();
    await toggle(); // original availability restored, cache empty
    for (let j = 0; j < 2; j += 1) {
      const { cache, ms } = await timed();
      if (results[cache].length < 3) results[cache].push(ms);
    }
  }

  for (const [type, times] of Object.entries(results)) {
    const avg = times.reduce((a, b) => a + b, 0) / times.length;
    console.log(`${type}: ${times.map((t) => t.toFixed(2)).join(', ')} ms | average ${avg.toFixed(2)} ms`);
  }
})();
