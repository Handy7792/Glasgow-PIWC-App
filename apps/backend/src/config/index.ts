import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
const candidatePaths = [
  path.join(process.cwd(), '.env'),
  path.join(process.cwd(), '..', '.env'),
  path.join(process.cwd(), '..', '..', '.env'),
  path.join(__dirname, '..', '..', '.env'),
  path.join(__dirname, '..', '..', '..', '.env'),
];
const envPath = candidatePaths.find((p) => fs.existsSync(p)) || path.join(process.cwd(), '.env');
dotenv.config({ path: envPath });

// The 'dev-secret' fallbacks below are for local use only. In production a
// missing secret would let anyone forge login tokens, so refuse to start.
if (process.env.NODE_ENV === 'production') {
  const missing = ['DATABASE_URL', 'JWT_SECRET', 'JWT_REFRESH_SECRET'].filter((k) => !process.env[k]);
  if (missing.length) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
}

export default {
  ip_address: process.env.IP_ADDRESS,
  database_url: process.env.DATABASE_URL,
  node_env: process.env.NODE_ENV,
  port: process.env.PORT || '5000',
  cors_origin: process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.includes(',')
      ? process.env.CORS_ORIGIN.split(',').map((s) => s.trim())
      : process.env.CORS_ORIGIN
    : '*',
  bcrypt_salt_rounds: process.env.BCRYPT_SALT_ROUNDS || '10',
  jwt: {
    jwt_secret: process.env.JWT_SECRET || 'dev-secret',
    jwt_expire_in: process.env.JWT_EXPIRE_IN || '1h',
    jwt_refresh_secret: process.env.JWT_REFRESH_SECRET || 'dev-refresh-secret',
    jwt_refresh_expire_in: process.env.JWT_REFRESH_EXPIRE_IN || '7d',
  },
  email: {
    from: process.env.EMAIL_FROM,
    user: process.env.EMAIL_USER,
    port: process.env.EMAIL_PORT,
    host: process.env.EMAIL_HOST,
    pass: process.env.EMAIL_PASS,
  },
  super_admin: {
    email: process.env.SUPER_ADMIN_EMAIL,
    password: process.env.SUPER_ADMIN_PASSWORD,
  },
  church_admin: {
    email: process.env.CHURCH_ADMIN_EMAIL,
    password: process.env.CHURCH_ADMIN_PASSWORD,
    church: process.env.CHURCH_ADMIN_CHURCH,
  },
  youversion_api_key: process.env.YOUVERSION_API_KEY,
};
