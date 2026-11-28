import { useState, useEffect, useCallback, useMemo } from 'react';
import { ShoppingCart, Search, LogOut, Package, LayoutDashboard, Store, Plus, Minus, Trash2, Pencil, DollarSign,
  Users, AlertTriangle, ClipboardList, X, CheckCircle2, Truck, Clock, User, LogIn, ShoppingBag, TrendingUp, Boxes, XCircle, Star, ShieldCheck, RotateCcw, Headphones } from 'lucide-react';

const money = n => 'Rs. ' + Number(n).toLocaleString('en-US');
const api = async (path, method = 'GET', body) => {
  const res = await fetch('/api' + path, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (localStorage.getItem('token') || '') },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
};
const CATS = ['All', 'Electronics', 'Fashion', 'Home', 'Sports', 'Books'];
const STATUS = { pending: [Clock, 'Pending'], shipped: [Truck, 'Shipped'], delivered: [CheckCircle2, 'Delivered'], cancelled: [XCircle, 'Cancelled'] };
const Badge = ({ s }) => { const [I, l] = STATUS[s] || STATUS.pending; return <span className={'status ' + s}><I size={14} /> {l}</span>; };

function Img({ p }) {
  const [bad, setBad] = useState(false);
  return p.image && !bad ? <img src={p.image} alt={p.name} loading="lazy" onError={() => setBad(true)} /> : <span className="fb">{p.emoji}</span>;
}

function Login({ onLogin }) {
  const [mode, setMode] = useState('login');
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [err, setErr] = useState('');
  const submit = async e => {
    e.preventDefault();
    try {
      const d = await api('/auth/' + mode, 'POST', f);
      localStorage.setItem('token', d.token); localStorage.setItem('user', JSON.stringify(d.user)); onLogin(d.user);
    } catch (x) { setErr(x.message); }
  };
  return (
    <div className="authpage">
      <div className="authhero">
        <div><ShoppingBag size={40} /><h1>ShopEase</h1><p>Gadgets, fashion and home essentials, delivered to your door.</p>
          <ul><li><CheckCircle2 size={18} /> Secure checkout</li><li><Truck size={18} /> Fast delivery</li><li><TrendingUp size={18} /> New deals every day</li></ul></div>
      </div>
      <form className="authform" onSubmit={submit}>
        <h2>{mode === 'login' ? 'Welcome back 👋' : 'Create your account'}</h2>
        <p className="muted">{mode === 'login' ? 'Log in to continue shopping' : 'Sign up in seconds to start shopping'}</p>
        {mode === 'register' && <input placeholder="Full name" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} />}
        <input placeholder="Email" type="email" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} />
        <input placeholder="Password (6+ chars)" type="password" value={f.password} onChange={e => setF({ ...f, password: e.target.value })} />
        {err && <div className="err">{err}</div>}
        <button className="btn"><LogIn size={16} /> {mode === 'login' ? 'Log in' : 'Create account'}</button>
        <a className="link" onClick={() => { setErr(''); setMode(mode === 'login' ? 'register' : 'login'); }}>
          {mode === 'login' ? "Don't have an account? Create one" : 'Already have an account? Log in'}</a>
      </form>
    </div>
  );
}

function Shop({ addToCart }) {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [cat, setCat] = useState('All');
  const [sort, setSort] = useState('');
  useEffect(() => {
    const t = setTimeout(() => api(`/products?search=${encodeURIComponent(search)}&category=${cat === 'All' ? '' : cat}`).then(setProducts), 250);
    return () => clearTimeout(t);
  }, [search, cat]);
  const sorted = [...products].sort((a, b) => (sort === 'low' ? a.price - b.price : sort === 'high' ? b.price - a.price : 0));
  return (
    <>
      <section className="hero">
        <h1>Shop smart. Live better. 🚀</h1>
        <p>Top gadgets, fashion and home essentials delivered to your door.</p>
        <div className="searchbar"><Search size={18} /><input placeholder="Search products..." value={search} onChange={e => setSearch(e.target.value)} /></div>
      </section>
      <div className="trust">
        <span><Truck size={20} /> Free delivery over Rs. 10,000</span><span><ShieldCheck size={20} /> Secure checkout</span>
        <span><RotateCcw size={20} /> 7-day returns</span><span><Headphones size={20} /> 24/7 support</span>
      </div>
      <div className="toolbar">
        <div className="pills">{CATS.map(c => <button key={c} className={'pill' + (cat === c ? ' on' : '')} onClick={() => setCat(c)}>{c}</button>)}</div>
        <select value={sort} onChange={e => setSort(e.target.value)}><option value="">Sort: Featured</option><option value="low">Price: Low to High</option><option value="high">Price: High to Low</option></select>
      </div>
      <div className="grid">
        {sorted.map(p => (
          <div className="card product" key={p.id}>
            <div className={'thumb c-' + p.category}><Img p={p} /></div>
            {p.id % 4 === 0 && <span className="ribbon">Best seller</span>}
            <span className="cat">{p.category}</span>
            <h4>{p.name}</h4>
            <div className="stars"><Star size={14} fill="currentColor" /> {(4 + ((p.id * 7) % 10) / 10).toFixed(1)} <span className="muted">({20 + p.id * 13})</span></div>
            <p className="muted">{p.description}</p>
            <div className="buy"><b>{money(p.price)}</b>
              <button className="btn small" disabled={p.stock < 1} onClick={() => addToCart(p)}><ShoppingCart size={14} /> {p.stock < 1 ? 'Sold out' : 'Add'}</button></div>
            {p.stock > 0 && p.stock <= 5 && <span className="low">Only {p.stock} left!</span>}
          </div>))}
        {!products.length && <p className="muted">No products found.</p>}
      </div>
    </>
  );
}

function Cart({ cart, setCart, open, onClose, user, askLogin, onDone }) {
  const [address, setAddress] = useState('');
  const [msg, setMsg] = useState('');
  const total = cart.reduce((a, c) => a + c.price * c.qty, 0);
  const change = (id, d) => setCart(cart.map(c => (c.id === id ? { ...c, qty: Math.max(1, Math.min(c.stock, c.qty + d)) } : c)));
  const checkout = async () => {
    if (!user) return askLogin();
    try {
      await api('/orders', 'POST', { items: cart.map(c => ({ id: c.id, qty: c.qty })), address });
      setCart([]); setAddress(''); setMsg(''); onDone();
    } catch (e) { setMsg(e.message); }
  };
  if (!open) return null;
  return (
    <div className="overlay" onClick={onClose}>
      <aside className="drawer" onClick={e => e.stopPropagation()}>
        <div className="dhead"><h3><ShoppingCart size={20} /> Your cart</h3><button className="icon" onClick={onClose}><X size={18} /></button></div>
        <div className="dbody">
          {!cart.length && <p className="muted">Your cart is empty.</p>}
          {cart.map(c => (
            <div className="line" key={c.id}>
              <span className="em"><Img p={c} /></span>
              <div className="grow"><b>{c.name}</b><div className="muted">{money(c.price)}</div>
                <div className="qty"><button onClick={() => change(c.id, -1)}><Minus size={12} /></button>{c.qty}<button onClick={() => change(c.id, 1)}><Plus size={12} /></button></div></div>
              <button className="icon" onClick={() => setCart(cart.filter(x => x.id !== c.id))}><Trash2 size={16} /></button>
            </div>))}
        </div>
        {!!cart.length && <div className="dfoot">
          <div className="total"><span>Total</span><b>{money(total)}</b></div>
          <input placeholder="Delivery address" value={address} onChange={e => setAddress(e.target.value)} />
          {msg && <div className="err">{msg}</div>}
          <button className="btn" disabled={!address} onClick={checkout}>{user ? 'Place order' : 'Log in to checkout'}</button>
        </div>}
      </aside>
    </div>
  );
}

function Orders({ admin }) {
  const [orders, setOrders] = useState([]);
  const load = useCallback(() => api('/orders').then(setOrders), []);
  useEffect(() => { load(); }, [load]);
  const setStatus = async (id, status) => { await api(`/orders/${id}/status`, 'PUT', { status }); load(); };
  return (
    <div className="stack">
      <h2><ClipboardList /> {admin ? 'All orders' : 'My orders'}</h2>
      {!orders.length && <p className="muted">No orders yet.</p>}
      {orders.map(o => (
        <div className="card" key={o.id}>
          <div className="ohead"><b>Order #{o.id}</b><Badge s={o.status} /><span className="muted">{new Date(o.created_at).toLocaleString()}</span>
            {admin && <span className="muted"><User size={13} /> {o.customer}</span>}<b className="push">{money(o.total)}</b></div>
          <ul>{(o.items || []).map((i, k) => <li key={k}>{i.qty} × {i.name} <span className="muted">({money(i.price)})</span></li>)}</ul>
          <div className="muted">📍 {o.address}</div>
          {admin && <div className="actions">
            {['pending', 'shipped', 'delivered', 'cancelled'].map(s => <button key={s} className={'btn small ' + (o.status === s ? '' : 'ghost')} onClick={() => setStatus(o.id, s)}>{STATUS[s][1]}</button>)}
          </div>}
        </div>))}
    </div>
  );
}

function Dashboard() {
  const [st, setSt] = useState(null);
  useEffect(() => { api('/stats').then(setSt); }, []);
  if (!st) return null;
  const max = Math.max(...st.days.map(d => d.total), 1);
  const cards = [[DollarSign, 'Revenue', money(st.revenue), 'green'], [ShoppingBag, 'Orders', st.orders, 'blue'], [Clock, 'Pending', st.pending, 'amber'],
    [Boxes, 'Products', st.products, 'violet'], [Users, 'Users', st.users, 'pink'], [AlertTriangle, 'Low stock', st.low_stock, 'red']];
  return (
    <div className="stack">
      <div className="stats">{cards.map(([I, l, v, c]) => <div className="card stat" key={l}><span className={'ico ' + c}><I size={20} /></span><div><span className="muted">{l}</span><b>{v}</b></div></div>)}</div>
      <div className="row">
        <div className="card grow"><h3><TrendingUp size={18} /> Sales – last 7 days</h3>
          <div className="bars">{st.days.map(d => <div key={d.day} className="bar"><i style={{ height: (d.total / max) * 100 + '%' }} title={money(d.total)} /><span>{d.day}</span></div>)}</div></div>
        <div className="card grow"><h3><Package size={18} /> Top products</h3>
          {!st.top.length && <p className="muted">No sales yet.</p>}
          {st.top.map(t => <div className="toprow" key={t.name}><span>{t.name}</span><b>{t.sold} sold</b></div>)}</div>
      </div>
    </div>
  );
}

function Products() {
  const empty = { name: '', description: '', price: '', stock: '', category: 'Electronics', emoji: '📦', image: '' };
  const [list, setList] = useState([]); const [f, setF] = useState(empty); const [edit, setEdit] = useState(null);
  const load = useCallback(() => api('/products').then(setList), []);
  useEffect(() => { load(); }, [load]);
  const save = async e => {
    e.preventDefault();
    const body = { ...f, price: Number(f.price), stock: Number(f.stock) };
    edit ? await api('/products/' + edit, 'PUT', body) : await api('/products', 'POST', body);
    setF(empty); setEdit(null); load();
  };
  return (
    <div className="stack">
      <form className="card form" onSubmit={save}>
        <h3>{edit ? 'Edit product' : 'Add product'}</h3>
        <input placeholder="Emoji" value={f.emoji} onChange={e => setF({ ...f, emoji: e.target.value })} style={{ width: 70 }} />
        <input placeholder="Image URL (https://...)" value={f.image || ''} onChange={e => setF({ ...f, image: e.target.value })} style={{ flex: '1 1 260px' }} />
        <input placeholder="Name" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} />
        <input placeholder="Description" value={f.description} onChange={e => setF({ ...f, description: e.target.value })} />
        <input placeholder="Price" type="number" value={f.price} onChange={e => setF({ ...f, price: e.target.value })} style={{ width: 110 }} />
        <input placeholder="Stock" type="number" value={f.stock} onChange={e => setF({ ...f, stock: e.target.value })} style={{ width: 90 }} />
        <select value={f.category} onChange={e => setF({ ...f, category: e.target.value })}>{CATS.slice(1).map(c => <option key={c}>{c}</option>)}</select>
        <button className="btn"><Plus size={16} /> {edit ? 'Update' : 'Add'}</button>
        {edit && <button type="button" className="btn ghost" onClick={() => { setEdit(null); setF(empty); }}>Cancel</button>}
      </form>
      <div className="card tablewrap"><table><thead><tr><th></th><th>Name</th><th>Category</th><th>Price</th><th>Stock</th><th></th></tr></thead>
        <tbody>{list.map(p => <tr key={p.id}><td className="tth"><Img p={p} /></td><td>{p.name}</td><td>{p.category}</td><td>{money(p.price)}</td>
          <td className={p.stock <= 5 ? 'low' : ''}>{p.stock}</td>
          <td className="actions"><button className="icon" onClick={() => { setEdit(p.id); setF(p); }}><Pencil size={16} /></button>
            <button className="icon" onClick={async () => { await api('/products/' + p.id, 'DELETE'); load(); }}><Trash2 size={16} /></button></td></tr>)}</tbody></table></div>
    </div>
  );
}

function Admin() {
  const [tab, setTab] = useState('dash');
  const tabs = [['dash', LayoutDashboard, 'Dashboard'], ['prod', Package, 'Products'], ['ord', ClipboardList, 'Orders']];
  return (
    <div>
      <div className="tabs">{tabs.map(([k, I, l]) => <button key={k} className={'pill' + (tab === k ? ' on' : '')} onClick={() => setTab(k)}><I size={15} /> {l}</button>)}</div>
      {tab === 'dash' && <Dashboard />}{tab === 'prod' && <Products />}{tab === 'ord' && <Orders admin />}
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(() => { try { return JSON.parse(localStorage.getItem('user')); } catch { return null; } });
  const [view, setView] = useState('shop');
  const [cart, setCart] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [login, setLogin] = useState(false);
  const [toast, setToast] = useState('');
  const count = useMemo(() => cart.reduce((a, c) => a + c.qty, 0), [cart]);
  const flash = m => { setToast(m); setTimeout(() => setToast(''), 2200); };
  const addToCart = p => {
    setCart(c => (c.find(x => x.id === p.id) ? c.map(x => (x.id === p.id ? { ...x, qty: Math.min(p.stock, x.qty + 1) } : x)) : [...c, { ...p, qty: 1 }]));
    flash(p.name + ' added to cart');
  };
  const logout = () => { localStorage.clear(); setUser(null); setView('shop'); };
  if (!user) return <Login onLogin={setUser} />;
  return (
    <div>
      <nav className="nav">
        <a className="brand" onClick={() => setView('shop')}><ShoppingBag size={22} /> ShopEase</a>
        <div className="navr">
          <button className="navbtn" onClick={() => setView('shop')}><Store size={17} /> <span>Shop</span></button>
          {user && user.role !== 'admin' && <button className="navbtn" onClick={() => setView('orders')}><ClipboardList size={17} /> <span>Orders</span></button>}
          {user?.role === 'admin' && <button className="navbtn" onClick={() => setView('admin')}><LayoutDashboard size={17} /> <span>Admin</span></button>}
          <button className="navbtn cartbtn" onClick={() => setCartOpen(true)}><ShoppingCart size={18} />{count > 0 && <em>{count}</em>}</button>
          {user ? <button className="navbtn" onClick={logout}><LogOut size={17} /> <span>{user.name.split(' ')[0]}</span></button>
            : <button className="btn small" onClick={() => setLogin(true)}><User size={14} /> Login</button>}
        </div>
      </nav>
      <main>
        {view === 'shop' && <Shop addToCart={addToCart} />}
        {view === 'orders' && user && <Orders />}
        {view === 'admin' && user?.role === 'admin' && <Admin />}
      </main>
      <footer>© 2026 ShopEase · Built with React, Node.js, PostgreSQL, Docker & AWS</footer>
      <Cart cart={cart} setCart={setCart} open={cartOpen} onClose={() => setCartOpen(false)} user={user}
        askLogin={() => { setCartOpen(false); setLogin(true); }} onDone={() => { setCartOpen(false); setView(user.role === 'admin' ? 'admin' : 'orders'); flash('Order placed! 🎉'); }} />
      {login && <Login onClose={() => setLogin(false)} onLogin={u => { setUser(u); setLogin(false); }} />}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
