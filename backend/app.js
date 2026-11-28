const express = require('express'), cors = require('cors'), bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken'), { Pool } = require('pg');
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
});
const SECRET = process.env.JWT_SECRET || 'dev-secret';
const app = express();
app.use(cors(), express.json());

const wrap = f => (q, s, n) => f(q, s, n).catch(e => { console.error(e); s.status(500).json({ error: 'Server error' }); });
const auth = (q, s, n) => {
  try { q.user = jwt.verify((q.headers.authorization || '').slice(7), SECRET); n(); }
  catch { s.status(401).json({ error: 'Please log in' }); }
};
const admin = (q, s, n) => (q.user.role === 'admin' ? n() : s.status(403).json({ error: 'Admin only' }));
const sign = u => jwt.sign({ id: u.id, role: u.role, name: u.name }, SECRET, { expiresIn: '7d' });

app.get('/api/health', (q, s) => s.json({ status: 'ok', time: new Date().toISOString() }));

app.post('/api/auth/register', wrap(async (q, s) => {
  const { name, email, password } = q.body;
  if (!name || !email || !password || password.length < 6)
    return s.status(400).json({ error: 'Name, email and a 6+ character password are required' });
  const c = await pool.query('SELECT count(*)::int n FROM users');
  const role = c.rows[0].n === 0 ? 'admin' : 'customer';
  try {
    const r = await pool.query('INSERT INTO users(name,email,password,role) VALUES($1,$2,$3,$4) RETURNING id,name,role',
      [name, email.toLowerCase(), await bcrypt.hash(password, 10), role]);
    s.json({ token: sign(r.rows[0]), user: r.rows[0] });
  } catch { s.status(409).json({ error: 'Email already registered' }); }
}));

app.post('/api/auth/login', wrap(async (q, s) => {
  const r = await pool.query('SELECT * FROM users WHERE email=$1', [(q.body.email || '').toLowerCase()]);
  const u = r.rows[0];
  if (!u || !(await bcrypt.compare(q.body.password || '', u.password))) return s.status(401).json({ error: 'Wrong email or password' });
  s.json({ token: sign(u), user: { id: u.id, name: u.name, role: u.role } });
}));

const PCOLS = 'id,name,description,price::float price,stock,category,emoji,image';
app.get('/api/products', wrap(async (q, s) => {
  const r = await pool.query(`SELECT ${PCOLS} FROM products WHERE ($1='' OR name ILIKE '%'||$1||'%') AND ($2='' OR category=$2) ORDER BY id`,
    [q.query.search || '', q.query.category || '']);
  s.json(r.rows);
}));
app.post('/api/products', auth, admin, wrap(async (q, s) => {
  const { name, description, price, stock, category, emoji, image } = q.body;
  if (!name || !(price >= 0)) return s.status(400).json({ error: 'Name and price required' });
  s.json((await pool.query(`INSERT INTO products(name,description,price,stock,category,emoji,image) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING ${PCOLS}`,
    [name, description || '', price, stock || 0, category || 'General', emoji || '📦', image || null])).rows[0]);
}));
app.put('/api/products/:id', auth, admin, wrap(async (q, s) => {
  const { name, description, price, stock, category, emoji, image } = q.body;
  s.json((await pool.query(`UPDATE products SET name=$1,description=$2,price=$3,stock=$4,category=$5,emoji=$6,image=$7 WHERE id=$8 RETURNING ${PCOLS}`,
    [name, description || '', price, stock || 0, category || 'General', emoji || '📦', image || null, q.params.id])).rows[0]);
}));
app.delete('/api/products/:id', auth, admin, wrap(async (q, s) => {
  await pool.query('DELETE FROM products WHERE id=$1', [q.params.id]);
  s.json({ ok: true });
}));

app.post('/api/orders', auth, wrap(async (q, s) => {
  const { items, address } = q.body;
  if (!Array.isArray(items) || !items.length || !address) return s.status(400).json({ error: 'Cart and address required' });
  const c = await pool.connect();
  try {
    await c.query('BEGIN');
    let total = 0; const lines = [];
    for (const it of items) {
      const qty = Math.max(1, parseInt(it.qty) || 1);
      const p = (await c.query('SELECT * FROM products WHERE id=$1 FOR UPDATE', [it.id])).rows[0];
      if (!p || p.stock < qty) throw new Error(`Not enough stock for ${p ? p.name : 'an item'}`);
      await c.query('UPDATE products SET stock=stock-$1 WHERE id=$2', [qty, p.id]);
      total += Number(p.price) * qty; lines.push([p.id, p.name, p.price, qty]);
    }
    const o = (await c.query('INSERT INTO orders(user_id,total,address) VALUES($1,$2,$3) RETURNING *', [q.user.id, total, address])).rows[0];
    for (const l of lines) await c.query('INSERT INTO order_items(order_id,product_id,name,price,qty) VALUES($1,$2,$3,$4,$5)', [o.id, ...l]);
    await c.query('COMMIT');
    s.json(o);
  } catch (e) { await c.query('ROLLBACK'); s.status(400).json({ error: e.message }); }
  finally { c.release(); }
}));

app.get('/api/orders', auth, wrap(async (q, s) => {
  const r = await pool.query(`SELECT o.id,o.status,o.address,o.created_at,o.total::float total,u.name customer,
    (SELECT json_agg(json_build_object('name',i.name,'price',i.price,'qty',i.qty)) FROM order_items i WHERE i.order_id=o.id) items
    FROM orders o JOIN users u ON u.id=o.user_id WHERE ($1 OR o.user_id=$2) ORDER BY o.id DESC`, [q.user.role === 'admin', q.user.id]);
  s.json(r.rows);
}));
app.put('/api/orders/:id/status', auth, admin, wrap(async (q, s) => {
  s.json((await pool.query('UPDATE orders SET status=$1 WHERE id=$2 RETURNING id,status', [q.body.status, q.params.id])).rows[0]);
}));

app.get('/api/stats', auth, admin, wrap(async (q, s) => {
  const rev = (await pool.query("SELECT COALESCE(sum(total),0)::float revenue,count(*)::int orders FROM orders WHERE status<>'cancelled'")).rows[0];
  const days = (await pool.query(`SELECT to_char(d,'Dy') day, COALESCE(sum(o.total),0)::float total
    FROM generate_series(current_date-6,current_date,'1 day') d LEFT JOIN orders o ON o.created_at::date=d AND o.status<>'cancelled'
    GROUP BY d ORDER BY d`)).rows;
  const top = (await pool.query('SELECT name,sum(qty)::int sold FROM order_items GROUP BY name ORDER BY sold DESC LIMIT 5')).rows;
  const misc = (await pool.query(`SELECT (SELECT count(*)::int FROM products) products,(SELECT count(*)::int FROM users) users,
    (SELECT count(*)::int FROM products WHERE stock<=5) low_stock,(SELECT count(*)::int FROM orders WHERE status='pending') pending`)).rows[0];
  s.json({ ...rev, ...misc, days, top });
}));

module.exports = { app, pool };
