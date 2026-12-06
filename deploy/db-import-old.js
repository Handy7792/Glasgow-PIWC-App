// Fix-up for data imported from the old app's database (see db-import-old.sh).
// Runs in mongosh against the staging copy (mongosh waits for each call itself).
//
// env: IMPORT_DB           staging database holding the fresh copy of the old data
//      LIVE_DB             current live database (only read: media to keep)
//      CHURCH_ADMIN_EMAIL  account that becomes the church's admin
//
// The old app had one church and every record belongs to it, so anything
// without a church is linked to that church.

const imp = db.getSiblingDB(process.env.IMPORT_DB);
const live = db.getSiblingDB(process.env.LIVE_DB);
const adminEmail = (process.env.CHURCH_ADMIN_EMAIL || 'piwcstoneyburn@gmail.com').toLowerCase();

const churches = imp.getCollection('churches').find({}).toArray();
if (churches.length !== 1) throw new Error(`expected 1 church in the old data, found ${churches.length}`);
const church = churches[0];
const churchId = church._id;
print(`    church: ${church.name} (${church.slug})`);

// 1. The church's own account was the old app's super admin: make it the
//    church admin. Its password is kept, so it signs in exactly as before.
const admin = imp.getCollection('users').findOne({ email: adminEmail });
if (admin) {
  imp.getCollection('users').updateOne(
    { _id: admin._id },
    { $set: { role: 'CHURCH_ADMIN', church: churchId, verified: true, status: 'active' } }
  );
  imp.getCollection('churches').updateOne({ _id: churchId }, { $set: { admin_user: admin._id, isDefault: true } });
  print(`    ${adminEmail}: ${admin.role} -> CHURCH_ADMIN`);
} else {
  print(`    ${adminEmail} not in the old data: it is created when the API starts`);
}

// 2. Link every record without a church to the church.
const noChurch = { $or: [{ church: { $exists: false } }, { church: null }] };
const withChurchField = [
  'users', 'sermons', 'sermoncategories', 'events', 'eventcategories', 'devotionals',
  'prayerrequests', 'givingfunds', 'givingtransactions', 'bankdetails', 'communitygroups',
  'watchlivesettings', 'watchliveplatforms', 'churchinfos', 'media', 'apikeys',
];
const existing = imp.getCollectionNames();
for (const name of withChurchField) {
  if (!existing.includes(name)) continue;
  const r = imp.getCollection(name).updateMany(noChurch, { $set: { church: churchId } });
  if (r.modifiedCount) print(`    ${name}: ${r.modifiedCount} linked to ${church.name}`);
}

// 3. Keep media uploaded on the new site (e.g. the logo), linked to the church.
const liveMedia = live.getCollection('media').find({}).toArray();
const have = new Set((imp.getCollection('media').find({}).toArray()).map((m) => String(m._id)));
const keep = liveMedia.filter((m) => !have.has(String(m._id))).map((m) => ({ ...m, church: churchId }));
if (keep.length) {
  imp.getCollection('media').insertMany(keep);
  print(`    media: kept ${keep.length} file(s) uploaded on the new site`);
}
