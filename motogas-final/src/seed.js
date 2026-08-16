require('dotenv').config();
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const db = require('./db');

const products = [
  ['progas','ProGas','6kg',1400],['progas','ProGas','13kg',2450],['progas','ProGas','50kg',7200],
  ['kgas','K-Gas','6kg',1300],['kgas','K-Gas','13kg',2300],['kgas','K-Gas','50kg',6800],
  ['afrigas','AfriGas','6kg',1350],['afrigas','AfriGas','13kg',2380],['afrigas','AfriGas','50kg',7000],
  ['seagas','Sea Gas','6kg',1450],['seagas','Sea Gas','13kg',2500],['seagas','Sea Gas','50kg',7400],
  ['mgas','M-Gas','6kg',1250],['mgas','M-Gas','13kg',2200],['mgas','M-Gas','50kg',6500]
];

(async () => {
  db.init();
  const email = (process.env.ADMIN_EMAIL || 'admin@motogas.co.ke').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';
  if (!password || password.length < 12) throw new Error('Set ADMIN_PASSWORD to a strong value before seeding.');
  const hash = await bcrypt.hash(password, 12);
  const now = new Date();

  await db.run(`INSERT INTO admins(id,email,password_hash,created_at) VALUES(?,?,?,?)
    ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash`, [crypto.randomUUID(), email, hash, now]);

  for (const [brand,name,size,price] of products) {
    await db.run(`INSERT INTO products(id,brand,brand_name,size,refill_price,new_cylinder_fee,active,updated_at)
      VALUES(?,?,?,?,?,?,TRUE,?)
      ON CONFLICT (brand,size) DO UPDATE SET
        brand_name=EXCLUDED.brand_name,
        refill_price=EXCLUDED.refill_price,
        new_cylinder_fee=EXCLUDED.new_cylinder_fee,
        active=EXCLUDED.active,
        updated_at=EXCLUDED.updated_at`,
      [crypto.randomUUID(),brand,name,size,price,2500,now]);
  }
  console.log(`Seeded products. Admin: ${email}`);
  await db.close();
})().catch(async error => { console.error(error); try { await db.close(); } catch (_) {} process.exit(1); });
