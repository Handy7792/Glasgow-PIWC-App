import { Church } from '../app/modules/church/church.model';
import { User } from '../app/modules/user/user.model';
import config from '../config';
import { USER_ROLES } from '../enums/user';

/**
 * Super admin from SUPER_ADMIN_EMAIL / SUPER_ADMIN_PASSWORD.
 *  - an account with that email exists          -> nothing changes
 *  - exactly one super admin, different email    -> renamed to the .env email
 *                                                   and password (same account)
 *  - otherwise                                   -> a new super admin is created
 * Passwords are only set here when the account is created or renamed, so a
 * password changed later in the app is never overwritten.
 */
export const seedSuperAdmin = async () => {
  const { email, password } = config.super_admin;
  if (!email || !password) return;

  try {
    if (await User.findOne({ email })) return;

    // Never rename the church admin's account, even if it is a super admin
    // (the old app's only super admin was the church's own account).
    const churchAdminEmail = config.church_admin.email?.toLowerCase();
    const superAdmins = (await User.find({ role: USER_ROLES.SUPER_ADMIN })).filter(
      (u) => u.email?.toLowerCase() !== churchAdminEmail
    );
    if (superAdmins.length === 1) {
      const admin = superAdmins[0];
      const oldEmail = admin.email;
      admin.email = email;
      admin.password = password;
      await admin.save();
      console.log(`Super admin renamed: ${oldEmail} -> ${email}`);
      return;
    }

    await User.create({
      name: 'Administrator',
      email,
      password,
      role: USER_ROLES.SUPER_ADMIN,
      verified: true,
    });
    console.log(`Super admin created: ${email}`);
  } catch (error) {
    console.error('Super admin seed failed:', (error as Error).message);
  }
};

/**
 * Church admin from CHURCH_ADMIN_EMAIL / CHURCH_ADMIN_PASSWORD for the church
 * whose slug is CHURCH_ADMIN_CHURCH. Created once; an existing account with
 * that email is left alone. Becomes the church's admin_user.
 */
export const seedChurchAdmin = async () => {
  const { email, password, church: slug } = config.church_admin;
  if (!email || !password || !slug) return;

  try {
    if (await User.findOne({ email })) return;

    const church = await Church.findOne({ slug: slug.toLowerCase() });
    if (!church) {
      console.error(`Church admin seed skipped: no church with slug "${slug}"`);
      return;
    }

    const admin = await User.create({
      name: `${church.name} Admin`,
      email,
      password,
      role: USER_ROLES.CHURCH_ADMIN,
      church: church._id,
      verified: true,
      status: 'active',
    });
    // Until now the church pointed at the super admin as a stand-in.
    church.admin_user = admin._id as typeof church.admin_user;
    await church.save();
    console.log(`Church admin created: ${email} (${church.name})`);
  } catch (error) {
    console.error('Church admin seed failed:', (error as Error).message);
  }
};
