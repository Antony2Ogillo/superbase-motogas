require('dotenv').config();
const crypto = require('crypto');
const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const cookieParser = require('cookie-parser');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { z } = require('zod');
const db = require('./db');

const app = express();
const PORT = Number(process.env.PORT || 3000);
const JWT_SECRET = process.env.JWT_SECRET || 'dev-only-change-this-secret';
const APP_URL = process.env.APP_URL || `http://localhost:${PORT}`;
const { normalizeWhatsAppNumber, buildWhatsAppUrl } = require('../lib/whatsapp');
const WHATSAPP_NUMBER = normalizeWhatsAppNumber(process.env.WHATSAPP_NUMBER);
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '';
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || '';
const GOOGLE_REDIRECT_URI = process.env.GOOGLE_REDIRECT_URI || `${APP_URL}/api/auth/google/callback`;
const CUSTOMER_COOKIE = 'motogas_session';
const OAUTH_COOKIE = 'motogas_oauth';
const statuses = ['Pending','Confirmed','Out for Delivery','Delivered','Cancelled'];
const ORDER_TOKEN_HEADER = 'x-order-token';

function hashToken(token) { return crypto.createHash('sha256').update(String(token)).digest('hex'); }
function safeEqualHex(a, b) {
  try {
    const aa = Buffer.from(String(a), 'hex'); const bb = Buffer.from(String(b), 'hex');
    return aa.length === bb.length && crypto.timingSafeEqual(aa, bb);
  } catch { return false; }
}

if (process.env.NODE_ENV === 'production') {
  if (JWT_SECRET.length < 32 || JWT_SECRET === 'dev-only-change-this-secret') throw new Error('JWT_SECRET must be a strong 32+ character secret in production.');
  if (!process.env.DATABASE_URL || !/^postgres(?:ql)?:\/\//i.test(process.env.DATABASE_URL)) throw new Error('DATABASE_URL must be a PostgreSQL connection string in production.');
  if (!process.env.ADMIN_PASSWORD || process.env.ADMIN_PASSWORD.length < 12) throw new Error('Set a strong ADMIN_PASSWORD in production.');
  if (!WHATSAPP_NUMBER) throw new Error('WHATSAPP_NUMBER must be configured in production because MotoGas uses WhatsApp for order completion.');
}

db.init();

app.set('trust proxy', process.env.TRUST_PROXY === 'true' ? 1 : false);
app.use(helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false }));
app.use(cors({ origin: process.env.CORS_ORIGIN || APP_URL, credentials: true }));
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

// Serve the complete customer/admin frontend before the SPA fallback.
// This is required for /app.js, /order.html and the other standalone pages;
// without it the catch-all route returns index.html for JavaScript requests.
app.use(express.static(path.join(__dirname, '..', 'public'), { index: false }));

// Same-origin protection for browser state-changing requests.
// SameSite cookies provide the primary CSRF defence; this additionally rejects
// cross-origin browser requests when an Origin/Referer header is present.
app.use((req, res, next) => {
  if (!['POST','PUT','PATCH','DELETE'].includes(req.method)) return next();
  const origin = req.get('origin');
  const referer = req.get('referer');
  if (!origin && !referer) return next(); // non-browser clients (e.g. trusted webhooks/CLI)
  const allowed = new URL(APP_URL).origin;
  try {
    if (origin && new URL(origin).origin !== allowed) return res.status(403).json({ error: 'Cross-origin request blocked.' });
    if (!origin && referer && new URL(referer).origin !== allowed) return res.status(403).json({ error: 'Cross-origin request blocked.' });
  } catch { return res.status(403).json({ error: 'Invalid request origin.' }); }
  next();
});
app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: 'draft-8', legacyHeaders: false, skip: req => false }));

const loginLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, message: { error: 'Too many login attempts. Try again later.' }, standardHeaders: 'draft-8', legacyHeaders: false });
const orderLimit = rateLimit({ windowMs: 10 * 60 * 1000, limit: 30, message: { error: 'Too many order attempts. Try again later.' }, standardHeaders: 'draft-8', legacyHeaders: false });

const orderSchema = z.object({
  brand: z.string().min(2).max(30),
  size: z.enum(['6kg','13kg','50kg']),
  type: z.enum(['refill','new']),
  qty: z.coerce.number().int().min(1).max(10),
  customer: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(9).max(20),
  country: z.string().trim().min(2).max(100),
  region: z.string().trim().min(2).max(100),
  area: z.string().trim().min(2).max(100),
  address: z.string().trim().min(3).max(250)
});
const signupSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().min(7).max(20),
  password: z.string().min(12).max(128),
  termsAccepted: z.literal(true)
});
const customerLoginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(128)
});
const statusSchema = z.object({ status: z.enum(statuses) });
const productSchema = z.object({ refillPrice: z.coerce.number().int().min(1).max(100000), newCylinderFee: z.coerce.number().int().min(0).max(100000), active: z.boolean() });

function normalizePhone(input) { return normalizeInternationalPhone(input); }
function publicOrder(row) {
  if (!row) return null;
  return { id: row.id, brand: row.brand, brandName: row.brand_name, size: row.size, type: row.type, qty: Number(row.quantity), unitPrice: Number(row.unit_price), total: Number(row.total), customer: row.customer_name, phone: row.phone, country: row.country, region: row.region, area: row.area, address: row.address, status: row.status, paymentStatus: row.payment_status, paymentMethod: row.payment_method, mpesaReceipt: row.mpesa_receipt || null, createdAt: row.created_at, updatedAt: row.updated_at };
}
function signAdmin(admin) { return jwt.sign({ sub: admin.id, email: admin.email, role: 'admin' }, JWT_SECRET, { expiresIn: '8h', issuer: 'motogas' }); }
function requireAdmin(req, res, next) {
  try {
    const token = req.cookies.motogas_admin || (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    if (!token) return res.status(401).json({ error: 'Authentication required' });
    req.admin = jwt.verify(token, JWT_SECRET, { issuer: 'motogas' });
    if (req.admin.role !== 'admin') return res.status(401).json({ error: 'Authentication required' });
    next();
  } catch { return res.status(401).json({ error: 'Session expired. Please sign in again.' }); }
}
function normalizeInternationalPhone(input) {
  const raw = String(input || '').replace(/[\s().-]/g, '');
  if (/^00\d{7,15}$/.test(raw)) return raw.slice(2);
  if (/^\+\d{7,15}$/.test(raw)) return raw.slice(1);
  if (/^0[17]\d{8}$/.test(raw)) return `254${raw.slice(1)}`;
  if (/^254\d{9}$/.test(raw)) return raw;
  if (/^\d{7,15}$/.test(raw) && !raw.startsWith('0')) return raw;
  throw new Error('Invalid phone number');
}
function signUser(user) {
  return jwt.sign({ sub: user.id, email: user.email, role: 'customer' }, JWT_SECRET, { expiresIn: '30d', issuer: 'motogas' });
}
function setCustomerCookie(res, user) {
  res.cookie(CUSTOMER_COOKIE, signUser(user), { httpOnly:true, secure:process.env.NODE_ENV==='production', sameSite:'lax', maxAge:30*24*60*60*1000, path:'/' });
}
function publicUser(user) {
  return { id:user.id, fullName:user.full_name, email:user.email, phone:user.phone || null, provider:user.auth_provider, emailVerified:Boolean(user.email_verified), createdAt:user.created_at };
}
function getCustomer(req) {
  const token = req.cookies[CUSTOMER_COOKIE];
  if (!token) return null;
  try { const session = jwt.verify(token, JWT_SECRET, { issuer:'motogas' }); return session.role === 'customer' ? session : null; } catch { return null; }
}
function requireCustomer(req,res,next) {
  const session = getCustomer(req);
  if (!session) return res.status(401).json({error:'Authentication required'});
  req.customer = session;
  next();
}
async function get(sql, params=[]) { return db.get(sql,params); }
async function all(sql, params=[]) { return db.all(sql,params); }
async function run(sql, params=[]) { return db.run(sql,params); }

app.get('/api/health', async (_req,res) => { try { await get('SELECT 1 AS ok'); res.json({ ok:true, service:'MotoGas API', version:'2.4.2', database:db.driver() }); } catch { res.status(503).json({ ok:false }); } });

app.get('/api/auth/providers', (_req,res) => res.json({ google: Boolean(GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET) }));

app.post('/api/auth/signup', loginLimit, async (req,res) => {
  try {
    const data = signupSchema.parse(req.body);
    const email = data.email.toLowerCase();
    const phone = normalizeInternationalPhone(data.phone);
    const existing = await get('SELECT id,auth_provider FROM users WHERE email = ?', [email]);
    if (existing) return res.status(409).json({ error: existing.auth_provider === 'google' ? 'An account already exists for this email. Continue with Google.' : 'An account already exists for this email.' });
    const now = new Date();
    const user = { id:crypto.randomUUID(), full_name:data.fullName, email, phone, password_hash:await bcrypt.hash(data.password, 12), auth_provider:'password', provider_id:null, email_verified:false, created_at:now, updated_at:now, terms_accepted_at:now };
    await run('INSERT INTO users (id,full_name,email,phone,password_hash,auth_provider,provider_id,email_verified,created_at,updated_at,terms_accepted_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)', [user.id,user.full_name,user.email,user.phone,user.password_hash,user.auth_provider,user.provider_id,user.email_verified,user.created_at,user.updated_at,user.terms_accepted_at]);
    setCustomerCookie(res,user);
    res.status(201).json({ ok:true, user:publicUser(user) });
  } catch(e) {
    if(e.name==='ZodError') return res.status(400).json({error:'Please complete all required fields correctly.',fields:e.issues.map(i=>i.path.join('.'))});
    if(e.message==='Invalid phone number') return res.status(400).json({error:e.message});
    if(String(e.message).toLowerCase().includes('unique')) return res.status(409).json({error:'An account already exists for this email.'});
    console.error(e); res.status(500).json({error:'Could not create your account'});
  }
});

app.post('/api/auth/login', loginLimit, async (req,res) => {
  try {
    const data = customerLoginSchema.parse(req.body);
    const user = await get('SELECT * FROM users WHERE email = ?', [data.email.toLowerCase()]);
    if (!user || !user.password_hash || !(await bcrypt.compare(data.password,user.password_hash))) return res.status(401).json({error:'Invalid email or password'});
    const now = new Date();
    await run('UPDATE users SET last_login_at = ?, updated_at = ? WHERE id = ?', [now,now,user.id]);
    user.last_login_at=now; user.updated_at=now;
    setCustomerCookie(res,user);
    res.json({ok:true,user:publicUser(user)});
  } catch(e) {
    if(e.name==='ZodError') return res.status(400).json({error:'Enter a valid email and password.'});
    console.error(e); res.status(500).json({error:'Login failed'});
  }
});

app.post('/api/admin/login', loginLimit, async (req,res) => {
  try {
    const data = customerLoginSchema.parse(req.body);
    const admin = await get('SELECT * FROM admins WHERE email = ?', [data.email.toLowerCase()]);
    if (!admin || !(await bcrypt.compare(data.password, admin.password_hash))) return res.status(401).json({error:'Invalid email or password'});
    const token = signAdmin(admin);
    res.cookie('motogas_admin', token, { httpOnly:true, secure:process.env.NODE_ENV==='production', sameSite:'lax', maxAge:8*60*60*1000, path:'/' });
    res.json({ok:true,admin:{id:admin.id,email:admin.email,role:'admin'}});
  } catch(e) {
    if(e.name==='ZodError') return res.status(400).json({error:'Enter a valid email and password.'});
    console.error(e); res.status(500).json({error:'Admin login failed'});
  }
});

app.get('/api/admin/me', requireAdmin, async (req,res) => {
  res.json({authenticated:true,admin:{id:req.admin.sub,email:req.admin.email,role:'admin'}});
});

app.post('/api/auth/logout', (_req,res) => {
  res.clearCookie(CUSTOMER_COOKIE,{httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production',path:'/'});
  res.clearCookie('motogas_admin',{httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production',path:'/'});
  res.status(204).end();
});

app.get('/api/auth/me', async (req,res) => {
  try {
    const session=getCustomer(req);
    if(!session) return res.status(401).json({authenticated:false});
    const user=await get('SELECT * FROM users WHERE id = ?', [session.sub]);
    if(!user) return res.status(401).json({authenticated:false});
    res.json({authenticated:true,user:publicUser(user)});
  } catch(e) { res.status(500).json({error:'Could not load account'}); }
});

app.get('/api/auth/google', (req,res) => {
  if(!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) return res.redirect('/login?error=google_unavailable');
  const state=crypto.randomBytes(24).toString('hex');
  const verifier=crypto.randomBytes(32).toString('base64url');
  const challenge=crypto.createHash('sha256').update(verifier).digest('base64url');
  res.cookie(OAUTH_COOKIE, JSON.stringify({state,verifier}), {httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',maxAge:10*60*1000,path:'/'});
  const params=new URLSearchParams({client_id:GOOGLE_CLIENT_ID,redirect_uri:GOOGLE_REDIRECT_URI,response_type:'code',scope:'openid email profile',state,code_challenge:challenge,code_challenge_method:'S256',access_type:'online',prompt:'select_account'});
  res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
});

app.get('/api/auth/google/callback', async (req,res) => {
  try {
    if(!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) return res.redirect('/login?error=google_unavailable');
    const raw=req.cookies[OAUTH_COOKIE];
    res.clearCookie(OAUTH_COOKIE,{httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production',path:'/'});
    const saved=raw ? JSON.parse(raw) : null;
    if(!saved || !req.query.code || !req.query.state || saved.state!==req.query.state) return res.redirect('/login?error=oauth_state');
    const tokenResponse=await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({code:req.query.code,client_id:GOOGLE_CLIENT_ID,client_secret:GOOGLE_CLIENT_SECRET,redirect_uri:GOOGLE_REDIRECT_URI,grant_type:'authorization_code',code_verifier:saved.verifier})});
    const tokens=await tokenResponse.json();
    if(!tokenResponse.ok || !tokens.access_token) throw new Error('Google token exchange failed');
    const profileResponse=await fetch('https://openidconnect.googleapis.com/v1/userinfo',{headers:{Authorization:`Bearer ${tokens.access_token}`}});
    const profile=await profileResponse.json();
    if(!profileResponse.ok || !profile.email || profile.email_verified !== true) throw new Error('Google profile is not verified');
    const email=String(profile.email).toLowerCase();
    const now=new Date();
    let user=await get('SELECT * FROM users WHERE email = ?', [email]);
    if(user && user.auth_provider==='password') {
      await run('UPDATE users SET email_verified = TRUE, last_login_at = ?, updated_at = ? WHERE id = ?', [now,now,user.id]);
      user=await get('SELECT * FROM users WHERE id = ?', [user.id]);
    } else if(user) {
      await run('UPDATE users SET full_name = ?, provider_id = ?, email_verified = TRUE, last_login_at = ?, updated_at = ? WHERE id = ?', [profile.name || user.full_name,profile.sub,now,now,user.id]);
      user=await get('SELECT * FROM users WHERE id = ?', [user.id]);
    } else {
      const id=crypto.randomUUID();
      await run('INSERT INTO users (id,full_name,email,phone,password_hash,auth_provider,provider_id,email_verified,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?)',[id,profile.name || 'MotoGas Customer',email,null,null,'google',profile.sub,true,now,now]);
      user=await get('SELECT * FROM users WHERE id = ?', [id]);
    }
    setCustomerCookie(res,user);
    res.redirect('/account');
  } catch(e) { console.error('Google OAuth:',e); res.redirect('/login?error=google_failed'); }
});

app.get('/api/account', requireCustomer, async (req,res) => {
  try {
    const user=await get('SELECT * FROM users WHERE id = ?', [req.customer.sub]);
    if(!user) return res.status(404).json({error:'Account not found'});
    const orders=await all('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC', [user.id]);
    res.json({user:publicUser(user),orders:orders.map(publicOrder)});
  } catch(e){console.error(e);res.status(500).json({error:'Could not load account'});}
});

app.patch('/api/account/profile', requireCustomer, async (req,res) => {
  try {
    const fullName=z.string().trim().min(2).max(100).parse(req.body?.fullName);
    const phone=req.body?.phone ? normalizeInternationalPhone(req.body.phone) : null;
    const now=new Date();
    await run('UPDATE users SET full_name = ?, phone = ?, updated_at = ? WHERE id = ?', [fullName,phone,now,req.customer.sub]);
    const user=await get('SELECT * FROM users WHERE id = ?', [req.customer.sub]);
    res.json({user:publicUser(user)});
  } catch(e){if(e.name==='ZodError'||e.message==='Invalid phone number')return res.status(400).json({error:'Please provide valid profile details.'});res.status(500).json({error:'Could not update profile'});}
});

app.get('/api/whatsapp/config', (_req,res) => { res.json({ enabled: Boolean(WHATSAPP_NUMBER) }); });

app.get('/api/products', async (_req,res) => { try { const rows=await all('SELECT * FROM products WHERE active = TRUE ORDER BY brand, size'); res.json(rows.map(p=>({id:p.id,brand:p.brand,brandName:p.brand_name,size:p.size,refillPrice:Number(p.refill_price),newCylinderFee:Number(p.new_cylinder_fee)}))); } catch(e){ console.error(e); res.status(500).json({error:'Failed to load products'}); } });

async function canAccessOrder(req, row) {
  if (!row) return false;
  const session = getCustomer(req);
  if (session?.sub && row.user_id === session.sub) return true;
  try {
    const adminToken = req.cookies.motogas_admin || (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    if (adminToken) { const adminSession = jwt.verify(adminToken, JWT_SECRET, { issuer:'motogas' }); if (adminSession.role === 'admin') return true; }
  } catch {}
  const supplied = req.get(ORDER_TOKEN_HEADER);
  return Boolean(supplied && row.order_access_token_hash && safeEqualHex(hashToken(supplied), row.order_access_token_hash));
}

app.get('/api/orders/:id', async (req,res) => {
  try {
    const row=await get('SELECT * FROM orders WHERE id = ?', [req.params.id]);
    if(!row)return res.status(404).json({error:'Order not found'});
    if(!(await canAccessOrder(req,row))) return res.status(403).json({error:'Order access denied'});
    res.json(publicOrder(row));
  } catch(e){ console.error(e); res.status(500).json({error:'Failed to load order'}); }
});

app.post('/api/orders', orderLimit, async (req,res) => {
  try {
    if (!WHATSAPP_NUMBER) return res.status(503).json({ error:'WhatsApp ordering is temporarily unavailable. Please try again later.' });
    const data = orderSchema.parse(req.body);
    const phone = normalizePhone(data.phone);
    const product = await get('SELECT * FROM products WHERE brand = ? AND size = ? AND active = TRUE', [data.brand,data.size]);
    if (!product) return res.status(400).json({ error:'Selected LPG product is unavailable.' });
    const unitPrice = Number(product.refill_price) + (data.type === 'new' ? Number(product.new_cylinder_fee) : 0);
    const total = unitPrice * data.qty;
    const id = `MG-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(8).toString('hex').toUpperCase()}`;
    const orderAccessToken = crypto.randomBytes(32).toString('base64url');
    const orderAccessTokenHash = hashToken(orderAccessToken);
    const now = new Date();
    const session=getCustomer(req);
    const sql = `INSERT INTO orders (id,user_id,order_access_token_hash,brand,brand_name,size,type,quantity,unit_price,total,customer_name,phone,country,region,area,address,status,payment_status,payment_method,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'Pending','Not required','WhatsApp',?,?)`;
    await run(sql,[id,session?.sub || null,orderAccessTokenHash,product.brand,product.brand_name,data.size,data.type,data.qty,unitPrice,total,data.customer,phone,data.country,data.region,data.area,data.address,now,now]);
    const row=await get('SELECT * FROM orders WHERE id = ?', [id]);
    res.status(201).json({ ...publicOrder(row), orderAccessToken, whatsappUrl: whatsappUrl(row), paymentAvailable: false });
  } catch(e) {
    if(e.name==='ZodError') return res.status(400).json({error:'Please provide valid order details.',fields:e.issues.map(i=>i.path.join('.'))});
    if(e.message==='Invalid phone number') return res.status(400).json({error:e.message});
    console.error(e); res.status(500).json({error:'Could not create order'});
  }
});

function whatsappUrl(row) { return buildWhatsAppUrl(WHATSAPP_NUMBER, row); }

app.get('/api/admin/orders', requireAdmin, async (req,res)=>{ try { const search=String(req.query.search||'').trim(); const params=[]; let sql='SELECT * FROM orders'; if(search){sql+=' WHERE id ILIKE ? OR customer_name ILIKE ? OR phone ILIKE ? OR country ILIKE ? OR region ILIKE ? OR area ILIKE ?'; params.push(`%${search}%`,`%${search}%`,`%${search}%`,`%${search}%`,`%${search}%`,`%${search}%`);} sql+=' ORDER BY created_at DESC'; const rows=await all(sql,params); res.json(rows.map(publicOrder));}catch(e){console.error(e);res.status(500).json({error:'Failed to load orders'});} });
app.get('/api/admin/stats', requireAdmin, async (_req,res)=>{ try { const row=await get(`SELECT COUNT(*) AS orders, COUNT(*) FILTER (WHERE status = 'Pending') AS pending, COALESCE(SUM(total),0) AS order_value, COALESCE(SUM(total) FILTER (WHERE status IN ('Pending','Confirmed','Out for Delivery')),0) AS active_value FROM orders`); res.json({orders:Number(row.orders||0),pending:Number(row.pending||0),orderValue:Number(row.order_value||0),activeValue:Number(row.active_value||0)});}catch(e){console.error(e);res.status(500).json({error:'Failed to load stats'});} });
app.patch('/api/admin/orders/:id/status', requireAdmin, async (req,res)=>{ try { const parsed=statusSchema.parse(req.body); const result=await run('UPDATE orders SET status = ?, updated_at = ? WHERE id = ?', [parsed.status,new Date(),req.params.id]); if(!result.rowCount)return res.status(404).json({error:'Order not found'}); res.json(publicOrder(await get('SELECT * FROM orders WHERE id = ?',[req.params.id])));}catch(e){if(e.name==='ZodError')return res.status(400).json({error:'Invalid status'});res.status(500).json({error:'Failed to update order'});} });
app.post('/api/admin/password', requireAdmin, async (req,res)=>{ try { const current=String(req.body?.currentPassword||''); const next=String(req.body?.newPassword||''); if(next.length<12)return res.status(400).json({error:'New password must be at least 12 characters.'}); const admin=await get('SELECT * FROM admins WHERE id = ?',[req.admin.sub]); if(!admin || !(await bcrypt.compare(current,admin.password_hash)))return res.status(401).json({error:'Current password is incorrect.'}); const hash=await bcrypt.hash(next,12); await run('UPDATE admins SET password_hash = ? WHERE id = ?',[hash,admin.id]); res.json({ok:true}); }catch(e){console.error(e);res.status(500).json({error:'Could not change password'});} });

app.patch('/api/admin/products/:id', requireAdmin, async (req,res)=>{ try { const p=productSchema.parse(req.body); const result=await run('UPDATE products SET refill_price = ?, new_cylinder_fee = ?, active = ?, updated_at = ? WHERE id = ?', [p.refillPrice,p.newCylinderFee,p.active,new Date(),req.params.id]); if(!result.rowCount)return res.status(404).json({error:'Product not found'}); res.json({ok:true}); }catch(e){if(e.name==='ZodError')return res.status(400).json({error:'Invalid product data'});res.status(500).json({error:'Failed to update product'});} });
app.get('/api/admin/products', requireAdmin, async (_req,res)=>{try{const rows=await all('SELECT * FROM products ORDER BY brand,size');res.json(rows.map(p=>({id:p.id,brand:p.brand,brandName:p.brand_name,size:p.size,refillPrice:Number(p.refill_price),newCylinderFee:Number(p.new_cylinder_fee),active:Boolean(p.active)})));}catch(e){res.status(500).json({error:'Failed to load products'});}});

app.get('/signup', (_req,res)=>res.sendFile(path.join(__dirname,'..','public','signup.html')));
app.get('/login', (_req,res)=>res.sendFile(path.join(__dirname,'..','public','login.html')));
app.get('/account', (_req,res)=>res.sendFile(path.join(__dirname,'..','public','account.html')));
app.get('/admin', (_req,res)=>res.sendFile(path.join(__dirname,'..','public','admin.html')));
app.get('/order', (_req,res)=>res.sendFile(path.join(__dirname,'..','public','order.html')));
app.get('/terms', (_req,res)=>res.sendFile(path.join(__dirname,'..','public','terms.html')));
app.get('/privacy', (_req,res)=>res.sendFile(path.join(__dirname,'..','public','privacy.html')));
app.get('/{*splat}', (req,res)=>{ if(req.path.startsWith('/api/')) return res.status(404).json({error:'Not found'}); res.sendFile(path.join(__dirname,'..','public','index.html')); });

app.use((err,_req,res,_next)=>{ console.error(err); res.status(500).json({error:'Internal server error'}); });


if (require.main === module) {
  app.listen(PORT, () => console.log(`MotoGas ${process.env.NODE_ENV || 'development'} server listening on ${APP_URL}`));
  process.on('SIGTERM', async () => { await db.close(); process.exit(0); });
  process.on('SIGINT', async () => { await db.close(); process.exit(0); });
}

module.exports = app;
