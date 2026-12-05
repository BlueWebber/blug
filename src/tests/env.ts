// Imported first by every test file, before any app module. dotenv (in db.ts)
// never overrides variables that are already set, so these win over .env.
// DB_URL points at a closed port: a test that hits the database by mistake
// fails fast instead of touching a real one.
process.env.JWT_SECRET = "test-jwt-secret";
process.env.CAPTCHA_SITE_KEY = "test-site-key";
process.env.CAPTCHA_SITE_SECRET = "test-site-secret";
process.env.DB_URL = "postgresql://test:test@127.0.0.1:1/blug_test";
