import { test, describe } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import "./env.ts";

const { authJwt, OnDenied } = await import("../middleware/auth.ts");
const { default: config } = await import("../express.config.ts");

type Recorded = {
  status?: number;
  json?: unknown;
  redirect?: string;
  rendered?: string;
  ended: boolean;
};

// Minimal stand-ins for req/res: enough to see which branch authJwt took.
const fakeReq = (cookies: Record<string, string> = {}) =>
  ({ cookies }) as never;

const fakeRes = () => {
  const rec: Recorded = { ended: false };
  const res = {
    locals: {} as Record<string, unknown>,
    status(code: number) {
      rec.status = code;
      return res;
    },
    json(body: unknown) {
      rec.json = body;
      rec.ended = true;
      return res;
    },
    redirect(url: string) {
      rec.redirect = url;
      rec.ended = true;
      return res;
    },
    render(view: string) {
      rec.rendered = view;
      rec.ended = true;
      return res;
    },
    cookie() {
      return res;
    },
    clearCookie() {
      return res;
    },
  };
  return { res: res as never, rec };
};

const run = (
  middleware: ReturnType<typeof authJwt>,
  cookies: Record<string, string> = {},
) => {
  const { res, rec } = fakeRes();
  let reachedHandler = false;
  middleware(fakeReq(cookies), res, () => {
    reachedHandler = true;
  });
  return { rec, reachedHandler };
};

const sign = (payload: object, opts: jwt.SignOptions = {}) =>
  jwt.sign(payload, process.env.JWT_SECRET as string, {
    algorithm: config.jwtAlgorithm,
    expiresIn: "1h",
    ...opts,
  });

describe("authJwt fails closed", () => {
  test("Redirect without redirectUrl and no token never reaches the handler", () => {
    const { rec, reachedHandler } = run(authJwt(OnDenied.Redirect));
    assert.equal(reachedHandler, false);
    assert.equal(rec.ended, true);
    assert.equal(rec.status, 401);
  });

  test("Redirect without redirectUrl and a bad token never reaches the handler", () => {
    const { rec, reachedHandler } = run(authJwt(OnDenied.Redirect), {
      [config.authCookieName]: "not-a-jwt",
    });
    assert.equal(reachedHandler, false);
    assert.equal(rec.ended, true);
    assert.equal(rec.status, 403);
  });

  test("Redirect without redirectUrl and the wrong audience never reaches the handler", () => {
    const token = sign({}, { audience: "USER", subject: "u1" });
    const { rec, reachedHandler } = run(
      authJwt(OnDenied.Redirect, { audience: "ADMIN" }),
      { [config.authCookieName]: token },
    );
    assert.equal(reachedHandler, false);
    assert.equal(rec.status, 403);
  });

  test("Redirect with redirectUrl redirects", () => {
    const { rec, reachedHandler } = run(authJwt(OnDenied.Redirect, {}, "/login"));
    assert.equal(reachedHandler, false);
    assert.equal(rec.redirect, "/login");
  });

  test("Json returns 401 without a token and 403 with a bad one", () => {
    const missing = run(authJwt(OnDenied.Json));
    assert.equal(missing.reachedHandler, false);
    assert.equal(missing.rec.status, 401);

    const bad = run(authJwt(OnDenied.Json), {
      [config.authCookieName]: "not-a-jwt",
    });
    assert.equal(bad.reachedHandler, false);
    assert.equal(bad.rec.status, 403);
  });

  test("Page renders the error page", () => {
    const { rec, reachedHandler } = run(authJwt(OnDenied.Page));
    assert.equal(reachedHandler, false);
    assert.equal(rec.status, 401);
    assert.match(rec.rendered ?? "", /errorHandler/);
  });

  test("an unknown onDenied value still fails closed", () => {
    const { rec, reachedHandler } = run(authJwt(99 as never));
    assert.equal(reachedHandler, false);
    assert.equal(rec.status, 401);
  });

  test("a valid token reaches the handler with its payload", () => {
    const token = sign({ username: "someone" }, { audience: "USER", subject: "u1" });
    const { res } = fakeRes();
    let reached = false;
    authJwt(OnDenied.Redirect, { audience: "USER" })(
      fakeReq({ [config.authCookieName]: token }),
      res,
      () => {
        reached = true;
      },
    );
    assert.equal(reached, true);
    assert.equal(
      ((res as { locals: { jwtPayload: { sub: string } } }).locals.jwtPayload).sub,
      "u1",
    );
  });
});

describe("verifyToken pins the algorithm", async () => {
  const { verifyToken } = await import("../utils/jwt.ts");
  const secret = process.env.JWT_SECRET as string;

  test("accepts the configured algorithm", () => {
    const token = jwt.sign({ a: 1 }, secret, { algorithm: config.jwtAlgorithm });
    assert.equal(verifyToken(token)?.["a"], 1);
  });

  test("rejects another HMAC algorithm signed with the same secret", () => {
    const token = jwt.sign({ a: 1 }, secret, { algorithm: "HS512" });
    assert.equal(verifyToken(token), null);
  });

  test("callers can't widen the allowed algorithms", () => {
    const token = jwt.sign({ a: 1 }, secret, { algorithm: "HS512" });
    assert.equal(verifyToken(token, { algorithms: ["HS256", "HS512"] }), null);
  });

  test("rejects alg: none", () => {
    const token = jwt.sign({ a: 1 }, null as never, { algorithm: "none" });
    assert.equal(verifyToken(token), null);
  });
});
