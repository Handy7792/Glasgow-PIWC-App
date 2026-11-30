/**
 * READ-ONLY database inspection. It never writes, updates or deletes anything.
 * Usage (from the church-app folder):
 *   node apps/backend/scripts/inspect-live-db.js            -> uses .env
 *   node apps/backend/scripts/inspect-live-db.js .env.deployed
 */
const path = require('path');
const root = path.resolve(__dirname, '../../..');
const envFile = process.argv[2] || '.env';
require('dotenv').config({ path: path.join(root, envFile) });
const mongoose = require('mongoose');

const SINGLETONS = ['churchinfos', 'watchlivesettings', 'biblesettings', 'bankdetails'];
const NOV_START = new Date('2026-11-16T00:00:00+06:00');

(async () => {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error(`DATABASE_URL not found in ${envFile}`);
  console.log('Cluster:', (url.match(/@([^:/,]+)/) || [])[1], '| env file:', envFile);
  await mongoose.connect(url, { serverSelectionTimeoutMS: 15000 });
  const db = mongoose.connection.db;
  console.log('Database name:', db.databaseName);

  const churches = db.collection('churches');
  const churchList = await churches.find({}, { projection: { name: 1, slug: 1, isDefault: 1, isActive: 1, createdAt: 1, admin_user: 1 } }).toArray().catch(() => []);
  const churchName = Object.fromEntries(churchList.map(c => [String(c._id), c.name + (c.isDefault ? ' (DEFAULT)' : '')]));

  console.log('\n=== CHURCHES (' + churchList.length + ') ===');
  churchList.forEach(c => console.log(`- ${c.name} | slug=${c.slug} | default=${!!c.isDefault} | active=${c.isActive} | created=${c.createdAt?.toISOString?.()} | id=${c._id}`));

  console.log('\n=== COLLECTIONS ===');
  const cols = (await db.listCollections().toArray()).map(c => c.name).sort();
  for (const n of cols) {
    const col = db.collection(n);
    const total = await col.countDocuments();
    const novCreated = await col.countDocuments({ createdAt: { $gte: NOV_START } });
    const groups = await col.aggregate([{ $group: { _id: '$church', n: { $sum: 1 } } }]).toArray();
    const split = groups.filter(g => g._id).map(g => `${churchName[String(g._id)] || 'UNKNOWN ' + g._id}: ${g.n}`);
    const noChurch = (groups.find(g => !g._id) || {}).n || 0;
    console.log(`${n.padEnd(26)} total=${String(total).padEnd(5)} created-since-Nov16=${String(novCreated).padEnd(4)} no-church=${noChurch}${split.length ? ' | ' + split.join(', ') : ''}`);
  }

  console.log('\n=== USERS BY ROLE ===');
  (await db.collection('users').aggregate([{ $group: { _id: '$role', n: { $sum: 1 } } }]).toArray())
    .forEach(r => console.log(`- ${r._id}: ${r.n}`));

  console.log('\n=== ADMIN ACCOUNTS (SUPER_ADMIN / ADMIN / CHURCH_ADMIN) ===');
  (await db.collection('users').find({ role: { $in: ['SUPER_ADMIN', 'ADMIN', 'CHURCH_ADMIN'] } },
    { projection: { name: 1, email: 1, role: 1, church: 1, createdAt: 1 } }).toArray())
    .forEach(u => console.log(`- ${u.email} | role=${u.role} | church=${churchName[String(u.church)] || u.church || '-'} | created=${u.createdAt?.toISOString?.()}`));

  console.log('\n=== SINGLE-SETTINGS COLLECTIONS (old app expects exactly 1) ===');
  for (const n of SINGLETONS) {
    if (!cols.includes(n)) { console.log(`- ${n}: (missing)`); continue; }
    const docs = await db.collection(n).find({}, { projection: { church: 1, createdAt: 1 } }).toArray();
    console.log(`- ${n}: ${docs.length} doc(s)` + (docs.length ? ' -> ' + docs.map(d => `[${churchName[String(d.church)] || 'no-church'} ${d.createdAt?.toISOString?.().slice(0, 10) || ''}]`).join(' ') : ''));
  }

  await mongoose.disconnect();
  console.log('\nDone. Nothing was changed.');
})().catch(e => { console.error('ERROR:', e.message); process.exit(1); });
