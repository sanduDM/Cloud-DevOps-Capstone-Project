const { app, pool } = require('./app');
const migrate = `
CREATE TABLE IF NOT EXISTS users(id SERIAL PRIMARY KEY,name TEXT NOT NULL,email TEXT UNIQUE NOT NULL,password TEXT NOT NULL,role TEXT DEFAULT 'customer',created_at TIMESTAMP DEFAULT now());
CREATE TABLE IF NOT EXISTS products(id SERIAL PRIMARY KEY,name TEXT NOT NULL,description TEXT,price NUMERIC(12,2) NOT NULL,stock INT DEFAULT 0,category TEXT DEFAULT 'General',emoji TEXT DEFAULT '📦',image TEXT);
ALTER TABLE products ADD COLUMN IF NOT EXISTS image TEXT;
CREATE TABLE IF NOT EXISTS orders(id SERIAL PRIMARY KEY,user_id INT REFERENCES users(id),total NUMERIC(12,2) NOT NULL,status TEXT DEFAULT 'pending',address TEXT,created_at TIMESTAMP DEFAULT now());
CREATE TABLE IF NOT EXISTS order_items(id SERIAL PRIMARY KEY,order_id INT REFERENCES orders(id) ON DELETE CASCADE,product_id INT,name TEXT,price NUMERIC(12,2),qty INT);`;
const seed = [
  ['Wireless Headphones', 'Noise cancelling, 30h battery', 12900, 25, 'Electronics', '🎧', 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80'],
  ['Smart Watch', 'Heart rate, GPS, waterproof', 24500, 15, 'Electronics', '⌚', 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80'],
  ['Bluetooth Speaker', 'Portable, deep bass', 8900, 30, 'Electronics', '🔊', 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e6?auto=format&fit=crop&w=600&q=80'],
  ['Gaming Mouse', 'RGB, 12000 DPI', 5400, 40, 'Electronics', '🖱️', 'https://images.unsplash.com/photo-1527814050087-3793815479db?auto=format&fit=crop&w=600&q=80'],
  ['Running Shoes', 'Lightweight and breathable', 11500, 20, 'Fashion', '👟', 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=600&q=80'],
  ['Denim Jacket', 'Classic fit, unisex', 9800, 18, 'Fashion', '🧥', 'https://images.unsplash.com/photo-1576871337622-98d48d1cf531?auto=format&fit=crop&w=600&q=80'],
  ['Travel Backpack', '30L, water resistant', 6200, 35, 'Fashion', '🎒', 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=600&q=80'],
  ['Sunglasses', 'UV400 polarized', 3500, 50, 'Fashion', '🕶️', 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=600&q=80'],
  ['Coffee Maker', 'Brews 6 cups in minutes', 15900, 12, 'Home', '☕', 'https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?auto=format&fit=crop&w=600&q=80'],
  ['LED Desk Lamp', 'Adjustable brightness', 4200, 45, 'Home', '💡', 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=600&q=80'],
  ['Yoga Mat', 'Non-slip, 6mm thick', 3900, 60, 'Sports', '🧘', 'https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?auto=format&fit=crop&w=600&q=80'],
  ['Clean Code', 'A handbook of good software craft', 7800, 22, 'Books', '📘', 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=600&q=80'],
];
(async () => {
  for (let i = 0; i < 20; i++) {
    try { await pool.query(migrate); break; }
    catch (e) { console.log('Waiting for database...'); await new Promise(r => setTimeout(r, 2000)); }
  }
  const n = (await pool.query('SELECT count(*)::int n FROM products')).rows[0].n;
  if (n === 0) for (const p of seed) await pool.query('INSERT INTO products(name,description,price,stock,category,emoji,image) VALUES($1,$2,$3,$4,$5,$6,$7)', p);
  app.listen(3000, () => console.log('API running on port 3000'));
})();
