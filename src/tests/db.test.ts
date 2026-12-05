import { test, describe, after, mock } from "node:test";
import assert from "node:assert/strict";
import argon2 from "argon2";
import request from "supertest";
import { hasDatabase } from "./env.ts";

// Runs only when DB_URL is set in the environment (CI starts a throwaway
// Postgres for this). Every user it creates shares a unique prefix and is
// deleted afterwards.

const { default: app } = await import("../app.ts");
const { default: config } = await import("../express.config.ts");
const { prisma, enums } = await import("../db.ts");

const prefix = `t${Date.now().toString(36)}`;
const name = (suffix: string) => `${prefix}${suffix}`;
const password = "correct-horse-battery";

const authCookieFrom = (res: request.Response): string => {
  const header = (res.headers["set-cookie"] as unknown as string[] | undefined) ?? [];
  const cookie = header.find((c) => c.startsWith(`${config.authCookieName}=`));
  assert.ok(cookie, "expected an auth cookie");
  assert.match(cookie, /; HttpOnly/);
  assert.match(cookie, /; Secure/);
  assert.match(cookie, /; SameSite=Lax/);
  return cookie.split(";")[0]!;
};

const register = (username: string, email = `${username}@example.com`) =>
  request(app).post("/profiles/register").send({
    username,
    password,
    email,
    "g-recaptcha-response": "token-from-widget",
  });

describe("with a database", { skip: hasDatabase ? false : "DB_URL not set" }, () => {
  after(async () => {
    mock.restoreAll();
    await prisma.user.deleteMany({ where: { username: { startsWith: prefix } } });
    await prisma.$disconnect();
  });

  test("register creates a user and sets the auth cookie", async () => {
    mock.method(globalThis, "fetch", async () => Response.json({ success: true }));

    const res = await register(name("user"));
    assert.equal(res.status, 302);
    authCookieFrom(res);

    const user = await prisma.user.findUnique({ where: { username: name("user") } });
    assert.ok(user);
    assert.equal(user.role, enums.Role.USER);
    assert.notEqual(user.passwordhash, password);
    assert.ok(await argon2.verify(user.passwordhash, password));
  });

  test("register refuses a taken username or email", async () => {
    mock.method(globalThis, "fetch", async () => Response.json({ success: true }));

    const sameName = await register(name("user"), `${name("other")}@example.com`);
    assert.equal(sameName.status, 400);
    assert.equal(sameName.body.message, "Username already used");

    const sameEmail = await register(name("other"), `${name("user")}@example.com`);
    assert.equal(sameEmail.status, 400);
    assert.equal(sameEmail.body.message, "Email already used");
  });

  test("login works by username and by email, and the cookie opens /profiles/me", async () => {
    const byName = await request(app)
      .post("/profiles/login")
      .send({ username: name("user"), password });
    assert.equal(byName.status, 302);
    const cookie = authCookieFrom(byName);

    const byEmail = await request(app)
      .post("/profiles/login")
      .send({ username: `${name("user")}@example.com`, password });
    assert.equal(byEmail.status, 302);
    authCookieFrom(byEmail);

    const me = await request(app).get("/profiles/me").set("Cookie", cookie);
    assert.equal(me.status, 200);
    assert.match(me.text, new RegExp(name("user")));
  });

  test("login refuses a wrong password or an unknown user", async () => {
    const wrong = await request(app)
      .post("/profiles/login")
      .send({ username: name("user"), password: "wrong-password" });
    assert.equal(wrong.status, 401);

    const unknown = await request(app)
      .post("/profiles/login")
      .send({ username: name("nobody"), password });
    assert.equal(unknown.status, 401);
  });

  test("admin login sets the cookie, and only an ADMIN token opens the panel", async () => {
    await prisma.user.create({
      data: {
        username: name("admin"),
        passwordhash: await argon2.hash(password),
        email: `${name("admin")}@example.com`,
        state: enums.UserState.NEUTRAL,
        role: enums.Role.ADMIN,
      },
    });

    const login = await request(app)
      .post("/admin/login")
      .send({ username: name("admin"), password });
    assert.equal(login.status, 204);
    const adminCookie = authCookieFrom(login);

    const panel = await request(app).get("/admin/panel").set("Cookie", adminCookie);
    assert.equal(panel.status, 200);

    const userLogin = await request(app)
      .post("/profiles/login")
      .send({ username: name("user"), password });
    const userPanel = await request(app)
      .get("/admin/panel")
      .set("Cookie", authCookieFrom(userLogin));
    assert.equal(userPanel.status, 302);
    assert.equal(userPanel.headers["location"], "/admin");
  });
});
