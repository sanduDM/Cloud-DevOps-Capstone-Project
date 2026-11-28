const test = require('node:test'), assert = require('node:assert');
const { app, pool } = require('../app');
test('API basics', async () => {
  const server = app.listen(0);
  const base = `http://localhost:${server.address().port}`;
  assert.strictEqual((await (await fetch(base + '/api/health')).json()).status, 'ok');
  assert.strictEqual((await fetch(base + '/api/orders')).status, 401);
  assert.strictEqual((await fetch(base + '/api/stats')).status, 401);
  server.close(); await pool.end();
});
