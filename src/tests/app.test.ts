import { test, describe, before, after, beforeEach, afterEach, mock } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, readdir, readFile, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as pathJoin } from "node:path";
import jwt from "jsonwebtoken";
import request from "supertest";
import "./env.ts";

const { default: app } = await import("../app.ts");
const { default: config } = await import("../express.config.ts");
const { prisma } = await import("../db.ts");

// None of these tests need a database: unless DB_URL is set, it points at a
// closed port (see env.ts), and the one test that goes past reCAPTCHA stubs
// the Prisma calls. DB-backed tests live in db.test.ts.

const sign = (audience: "USER" | "ADMIN", opts: jwt.SignOptions = {}) =>
  jwt.sign({ username: "testuser1" }, process.env.JWT_SECRET as string, {
    algorithm: config.jwtAlgorithm,
    subject: "user-1",
    audience,
    expiresIn: "1h",
    ...opts,
  });

const authCookie = (token: string) => `${config.authCookieName}=${token}`;

const setCookieHeader = (res: request.Response): string => {
  const header = res.headers["set-cookie"] as unknown as string[] | undefined;
  return (header ?? []).join("\n");
};

const assertAuthCookieFlags = (cookie: string) => {
  assert.match(cookie, new RegExp(`^${config.authCookieName}=`, "m"));
  assert.match(cookie, /; HttpOnly/);
  assert.match(cookie, /; Secure/);
  assert.match(cookie, /; SameSite=Lax/);
  assert.match(cookie, /; Path=\//);
};

const registration = {
  username: "testuser1",
  password: "correct-horse-battery",
  email: "test@example.com",
  "g-recaptcha-response": "token-from-widget",
};

// A real 1x1 PNG.
const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "base64",
);

const uuidName = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.png$/;

// Point uploads at a temp dir (sandbox/uploads), with a sentinel file next to
// it (sandbox/x) that traversal attempts would hit.
let sandbox: string;
let uploadsDir: string;
const realUploads = config.uploads;

before(async () => {
  sandbox = await mkdtemp(pathJoin(tmpdir(), "blug-test-"));
  uploadsDir = pathJoin(sandbox, "uploads");
  await mkdir(uploadsDir);
  config.uploads = uploadsDir;
});

after(async () => {
  config.uploads = realUploads;
  await rm(sandbox, { recursive: true, force: true });
});

describe("POST /profiles/register reCAPTCHA", () => {
  afterEach(() => mock.restoreAll());

  test("a failed check returns 400, not 500", async () => {
    const fetchMock = mock.method(globalThis, "fetch", async () =>
      Response.json({ success: false, "error-codes": ["invalid-input-response"] }),
    );

    const res = await request(app).post("/profiles/register").send(registration);

    assert.equal(res.status, 400);
    assert.match(res.body.message, /reCAPTCHA verification failed/);

    assert.equal(fetchMock.mock.callCount(), 1);
    const [url, init] = fetchMock.mock.calls[0]!.arguments as [string, RequestInit];
    assert.equal(url, "https://www.google.com/recaptcha/api/siteverify");
    assert.equal(init.method, "POST");
    const body = init.body as URLSearchParams;
    assert.ok(body instanceof URLSearchParams);
    assert.equal(body.get("secret"), "test-site-secret");
    assert.equal(body.get("response"), "token-from-widget");
    assert.ok(body.get("remoteip"));
  });

  test("a network error returns 500", async () => {
    mock.method(globalThis, "fetch", async () => {
      throw new TypeError("fetch failed");
    });
    mock.method(console, "error", () => {});

    const res = await request(app).post("/profiles/register").send(registration);
    assert.equal(res.status, 500);
  });

  test("a non-JSON reply returns 500", async () => {
    mock.method(globalThis, "fetch", async () => new Response("<html>oops</html>"));
    mock.method(console, "error", () => {});

    const res = await request(app).post("/profiles/register").send(registration);
    assert.equal(res.status, 500);
  });

  test("a missing token is rejected by validation before calling Google", async () => {
    const fetchMock = mock.method(globalThis, "fetch", async () => Response.json({}));
    const { "g-recaptcha-response": _, ...noToken } = registration;

    const res = await request(app).post("/profiles/register").send(noToken);
    assert.equal(res.status, 400);
    assert.equal(fetchMock.mock.callCount(), 0);
  });
});

describe("auth cookie flags", () => {
  // Stub just the Prisma calls register makes, so it runs without a database.
  const user = prisma.user as unknown as Record<string, unknown>;
  const originals = { findUnique: user["findUnique"], create: user["create"] };

  beforeEach(() => {
    user["findUnique"] = async (args: { where: { id?: string } }) =>
      args.where.id ? { username: registration.username } : null;
    user["create"] = async () => ({ id: "user-1", role: "USER" });
  });

  afterEach(() => {
    user["findUnique"] = originals.findUnique;
    user["create"] = originals.create;
    mock.restoreAll();
  });

  test("register sets the auth cookie with HttpOnly, Secure and SameSite=Lax", async () => {
    mock.method(globalThis, "fetch", async () => Response.json({ success: true }));

    const res = await request(app).post("/profiles/register").send(registration);

    assert.equal(res.status, 302);
    const cookie = setCookieHeader(res);
    assertAuthCookieFlags(cookie);
    assert.match(cookie, /; Max-Age=86400/);
  });

  test("an invalid token is cleared with the same flags", async () => {
    const res = await request(app)
      .post("/media")
      .set("Cookie", authCookie("not-a-jwt"));

    assert.equal(res.status, 403);
    const cookie = setCookieHeader(res);
    assertAuthCookieFlags(cookie);
    assert.match(cookie, new RegExp(`^${config.authCookieName}=;`, "m"));
    assert.match(cookie, /Expires=Thu, 01 Jan 1970/);
  });
});

describe("protected routes never reach the handler without a valid token", () => {
  const cases: { name: string; token?: string }[] = [
    { name: "no token" },
    { name: "a malformed token", token: "not-a-jwt" },
    { name: "a token signed with another secret", token: jwt.sign({}, "other-secret", { audience: "ADMIN" }) },
    { name: "an expired token", token: sign("ADMIN", { expiresIn: -10 }) },
    { name: "a token signed with another algorithm", token: sign("ADMIN", { algorithm: "HS512" }) },
  ];

  for (const { name, token } of cases) {
    test(`admin routes redirect with ${name}`, async () => {
      const panel = request(app).get("/admin/panel");
      if (token) panel.set("Cookie", authCookie(token));
      const res = await panel;
      assert.equal(res.status, 302);
      assert.equal(res.headers["location"], "/admin");
    });

    test(`POST /media returns 401/403 JSON with ${name}`, async () => {
      const upload = request(app).post("/media").attach("media", png, "a.png");
      if (token) upload.set("Cookie", authCookie(token));
      const res = await upload;
      assert.equal(res.status, token ? 403 : 401);
      assert.deepEqual(await readdir(uploadsDir), []);
    });
  }

  test("a USER token can't use admin routes", async () => {
    const res = await request(app)
      .get("/admin/panel")
      .set("Cookie", authCookie(sign("USER")));
    assert.equal(res.status, 302);
    assert.equal(res.headers["location"], "/admin");
  });

  test("GET /profiles/me redirects to login with no token", async () => {
    const res = await request(app).get("/profiles/me");
    assert.equal(res.status, 302);
    assert.equal(res.headers["location"], "/profiles/login");
  });
});

describe("uploads", () => {
  const user = () => authCookie(sign("USER"));

  beforeEach(async () => {
    for (const file of await readdir(uploadsDir)) {
      await rm(pathJoin(uploadsDir, file));
    }
  });

  test("over 5 MB returns 413 JSON and stores nothing", async () => {
    const big = Buffer.concat([png, Buffer.alloc(5 * 1024 * 1024)]);
    const res = await request(app)
      .post("/media")
      .set("Cookie", user())
      .attach("media", big, "big.png");

    assert.equal(res.status, 413);
    assert.match(res.headers["content-type"] ?? "", /application\/json/);
    assert.deepEqual(await readdir(uploadsDir), []);
  });

  test("an .html file renamed to .png returns 415 and stores nothing", async () => {
    const res = await request(app)
      .post("/media")
      .set("Cookie", user())
      .attach("media", Buffer.from("<!doctype html><script>alert(1)</script>"), {
        filename: "evil.png",
        contentType: "image/png",
      });

    assert.equal(res.status, 415);
    assert.deepEqual(await readdir(uploadsDir), []);
  });

  test("an SVG returns 415", async () => {
    const res = await request(app)
      .post("/media")
      .set("Cookie", user())
      .attach("media", Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'), "x.svg");

    assert.equal(res.status, 415);
    assert.deepEqual(await readdir(uploadsDir), []);
  });

  test("a real PNG is stored under a UUID name, whatever it was called", async () => {
    const res = await request(app)
      .post("/media")
      .set("Cookie", user())
      .attach("media", png, { filename: "photo.html", contentType: "text/html" });

    assert.equal(res.status, 201);
    assert.match(res.body.filename, uuidName);
    assert.equal(res.body.url, `/media/${res.body.filename}`);
    assert.deepEqual(await readdir(uploadsDir), [res.body.filename]);
    assert.deepEqual(await readFile(pathJoin(uploadsDir, res.body.filename)), png);
  });

  test("POST /media/admin works for an ADMIN token", async () => {
    const res = await request(app)
      .post("/media/admin")
      .set("Cookie", authCookie(sign("ADMIN")))
      .attach("media", png, "a.png");

    assert.equal(res.status, 201);
    assert.match(res.body.filename, uuidName);
  });
});

describe("DELETE /media/:title", () => {
  const admin = () => authCookie(sign("ADMIN"));
  const sentinel = () => pathJoin(sandbox, "x");

  beforeEach(async () => {
    await writeFile(sentinel(), "must survive");
  });

  for (const path of ["..%2F..%2Fx", "..%2Fx", "..%5Cx", "%2E%2E%2Fx", "sub%2Fx"]) {
    test(`${path} returns 400 and touches nothing outside uploads/`, async () => {
      const res = await request(app).delete(`/media/${path}`).set("Cookie", admin());
      assert.equal(res.status, 400);
      assert.ok(existsSync(sentinel()));
      assert.equal(await readFile(sentinel(), "utf8"), "must survive");
    });
  }

  for (const name of [".hidden", "a%20b.png", "%3Cx%3E.png", "x%3A.png"]) {
    test(`${name} is rejected by the name allowlist`, async () => {
      const res = await request(app).delete(`/media/${name}`).set("Cookie", admin());
      assert.equal(res.status, 400);
    });
  }

  test("a legacy media-<timestamp>-<random>.<ext> name is deleted", async () => {
    const legacy = "media-1724000000000-123456789.png";
    await writeFile(pathJoin(uploadsDir, legacy), png);
    const res = await request(app).delete(`/media/${legacy}`).set("Cookie", admin());
    assert.equal(res.status, 204);
    assert.equal(existsSync(pathJoin(uploadsDir, legacy)), false);
  });

  test("a <uuid>.<ext> name is deleted", async () => {
    const name = "0b6f2c4e-8d1a-4f3b-9c2e-5a7d8e9f0a1b.webp";
    await writeFile(pathJoin(uploadsDir, name), png);
    const res = await request(app).delete(`/media/${name}`).set("Cookie", admin());
    assert.equal(res.status, 204);
    assert.equal(existsSync(pathJoin(uploadsDir, name)), false);
  });

  test("a missing file returns 404", async () => {
    const res = await request(app).delete("/media/nope.png").set("Cookie", admin());
    assert.equal(res.status, 404);
  });

  test("a file inside uploads/ is deleted", async () => {
    await writeFile(pathJoin(uploadsDir, "a.png"), png);
    const res = await request(app).delete("/media/a.png").set("Cookie", admin());
    assert.equal(res.status, 204);
    assert.equal(existsSync(pathJoin(uploadsDir, "a.png")), false);
  });

  test("needs an ADMIN token", async () => {
    await writeFile(pathJoin(uploadsDir, "a.png"), png);
    const res = await request(app)
      .delete("/media/a.png")
      .set("Cookie", authCookie(sign("USER")));
    assert.equal(res.status, 302);
    assert.ok(existsSync(pathJoin(uploadsDir, "a.png")));
  });
});
