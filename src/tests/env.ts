// Imported first by every test file, before any app module. dotenv (in db.ts)
// never overrides variables that are already set, so these win over .env.
//
// DB_URL: tests never read it from .env. If it's set in the environment the
// test process was started with (CI does this), it's kept and the DB-backed
// tests run against it. Otherwise it points at a closed port: those tests skip,
// and any other test that hits the database by mistake fails fast instead of
// touching a real one.
export const hasDatabase = Boolean(process.env.DB_URL);

process.env.JWT_SECRET = "test-jwt-secret";
process.env.CAPTCHA_SITE_KEY = "test-site-key";
process.env.CAPTCHA_SITE_SECRET = "test-site-secret";
if (!hasDatabase) {
  process.env.DB_URL = "postgresql://test:test@127.0.0.1:1/blug_test";
}
