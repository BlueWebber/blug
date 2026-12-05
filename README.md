# Blug

[![CI](https://github.com/BlueWebber/blug/actions/workflows/ci.yml/badge.svg)](https://github.com/BlueWebber/blug/actions/workflows/ci.yml)

A server-rendered blogging platform. One admin writes posts in Markdown and manages a media library. Readers can
create accounts, comment in threads and react to posts with emoji.

Built with Express 5, TypeScript, Pug and Prisma 7 on PostgreSQL. It runs on a single VPS behind nginx and Cloudflare.

![Blug home page](docs/screenshot.png)

## Features

| Area | What it does |
|---|---|
| **Posts** | Post list with excerpts and thumbnails, and a page per post |
| **Comments** | Threaded replies; signed-in users can post, edit and delete their own |
| **Reactions** | Emoji reactions per post, at most one per user per emoji |
| **Accounts** | Registration with reCAPTCHA, sign-in by username or email, public profiles with a bio |
| **Admin panel** | Write, edit and delete posts in Markdown (rendered to HTML on save); upload, list and delete media |
| **Pages** | Home, about and contact |

## Security

- **Passwords** are hashed with argon2id. Sign-in runs a dummy hash check when the user doesn't exist, so response time
  doesn't reveal which usernames are registered.
- **Sessions** are JWTs (HS256) in a cookie, signed with a 128-byte random secret. Verification accepts only HS256.
  Each token's `audience` is the user's role, so admin routes accept only admin tokens. Requests without a valid
  token never reach a protected handler: they get a redirect, an error page, or a 401/403 JSON response.
- **The auth cookie** is `HttpOnly`, `Secure` and `SameSite=Lax`, with `Path=/` and a one-day `Max-Age`. Because it's
  `Secure`, browsers only keep it over HTTPS (or on `localhost`).
- **Content Security Policy** comes from Helmet, with a fresh nonce on every request and `'strict-dynamic'`. Only
  scripts the server nonced, and what they load, can run.
- **Input** is validated with Joi on every JSON body. Requests whose route parameters arrive as arrays are rejected
  before reaching a handler.
- **Sign-up** verifies the reCAPTCHA token with Google's `siteverify` endpoint. A failed check returns 400.
- **Uploads** are limited to one file of at most 5 MB. The type is detected from the file's content, not its name or
  `Content-Type`, and only JPEG, PNG, WebP and GIF are kept. Files are stored as `<random UUID>.<detected extension>`.
  Deleting media accepts only a bare file name inside `uploads/`.
- **Post HTML** rendered from Markdown is passed through `sanitize-html` with an allowlist of tags and attributes, so
  script, event handlers and `javascript:` links are dropped.
- **At the edge,** Cloudflare does rate limiting and nginx proxies to the app (`trust proxy` is set for one hop).
- **Shutdown** is graceful: on `SIGTERM` or `SIGINT` the server stops accepting connections, drains open requests,
  disconnects Prisma, and forces an exit after 10 seconds.

## Tech

Node.js 22 · Express 5 · TypeScript (strict, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`) · Pug ·
Prisma 7 with the `pg` driver adapter · PostgreSQL · argon2 · jsonwebtoken · Joi · Helmet · Multer · file-type ·
Showdown · sanitize-html · `node:test` and supertest for tests

## Running it

You need Node.js 22 or later and a PostgreSQL server. The database role needs to own the database, and needs
`CREATEDB` if you use `prisma migrate dev`.

### 1. Install

```sh
npm install
```

This also runs `prisma generate` (as `postinstall`), which writes the Prisma client to `src/generated/`. That folder
isn't committed.

### 2. Configure

The setup scripts write a `.env` file and an `uploads/` folder at the project root. They find the project root
from their own location, so they work from any directory. From the project root:

```sh
npx tsx src/setupScripts/createDbConnector.ts <db-user> <host> <port> <db-name> <max-connections>
npx tsx src/setupScripts/createJwtSecret.ts
npx tsx src/setupScripts/createRecaptcha.ts <recaptcha-site-key> <recaptcha-secret-key>
npx tsx src/setupScripts/createUploadsFolder.ts
```

`createDbConnector.ts` asks for the database password twice, without echoing it, so it stays out of your shell
history. You can pass it as a sixth argument instead, but then it ends up in your shell history. The user name,
password and database name are URL-encoded in `DB_URL`, so characters like `@` or `:` are fine.

The resulting `.env`:

| Variable | Set by | Purpose |
|---|---|---|
| `DB_URL` | `createDbConnector.ts` | PostgreSQL connection string, including `pool_max_conns` |
| `JWT_SECRET` | `createJwtSecret.ts` | Signs session tokens |
| `CAPTCHA_SITE_KEY` | `createRecaptcha.ts` | reCAPTCHA v2 site key, rendered on the sign-up page |
| `CAPTCHA_SITE_SECRET` | `createRecaptcha.ts` | reCAPTCHA v2 secret, used to verify sign-ups |
| `PORT` | you (optional) | Port the server listens on. Defaults to 3000 |

reCAPTCHA keys come from the [Google reCAPTCHA admin console](https://www.google.com/recaptcha/admin) (v2,
"I'm not a robot" checkbox).

### 3. Create the database schema

```sh
npm run dbMigrateProd   # applies the migrations and generates the Prisma client
```

In development, use `npm run dbMigrate` instead. It creates a new migration when the schema has changed.

### 4. Create the admin account

```sh
npx tsx src/setupScripts/createAdminUser.ts <username> <email>
```

The script asks for the password twice, without echoing it, so it stays out of your shell history. It applies the
same rules as registration (8 to 128 characters). You can pass the password as a third argument instead, but then
it ends up in your shell history. The script reads `DB_URL` from the project's `.env`.

### 5. Build and start

```sh
npm run build   # tsc to build/, then copies .pug, .css, .png, .svg and .jpg files into build/src
npm start       # node build/src/index.js
```

The server listens on `PORT` (default 3000). The build never copies `.env`: the app reads it from the working
directory, so start it from the project root. The admin panel is at `/admin`.

For development, `npm run dev` runs `src/index.ts` with tsx in watch mode, without a build step.

### Tests

```sh
npm test
```

The tests use `node:test` and supertest against the app from `src/app.ts`. They don't need a database: they point
`DB_URL` at a closed port, stub the Prisma calls they need, and use a temporary folder for uploads.

## Uploads

`POST /media` (signed-in users) and `POST /media/admin` (the admin panel) take one multipart file in the `media`
field.

| Case | Response |
|---|---|
| JPEG, PNG, WebP or GIF, up to 5 MB | `201` with `{ "filename": "<uuid>.<ext>", "url": "/media/<uuid>.<ext>" }` |
| Larger than 5 MB, or more than one file | `413` JSON |
| Any other type (checked from the file's content) | `415` JSON, nothing stored |
| No file | `400` JSON |

Uploaded files are served from `/media/<filename>`.

## Deployment

The production setup is a single Ubuntu 24.04 VPS:

- **nginx** as a reverse proxy in front of the app's port (`PORT`, default 3000)
- **Cloudflare** in front of nginx, with rate limiting at the edge
- **ufw** as the host firewall
- **PostgreSQL** with a dedicated role that owns only the Blug database

## Layout

```
prisma/
  schema.prisma           Posts, users, threaded comments, reactions
  migrations/
src/
  app.ts                  App setup: nonce, Helmet CSP, parsers, views, routes (exported, no listen)
  index.ts                Loads .env, starts the server, graceful shutdown
  indexRouter.ts          Mounts every feature router and the error handlers
  express.config.ts       Port, cookie and token settings, upload folder, CSP directives
  generated/              Prisma client, written by prisma generate (not committed)
  db.ts                   Prisma client over a pg pool
  middleware/             Auth (JWT + role checks), Joi validation, CSP nonce, uploads, reCAPTCHA, errors
  routes/<feature>/       One folder per page: router.ts, html/*.pug, css/, js/ (client scripts)
  setupScripts/           One-off scripts that write .env, create uploads/ and the admin user
  tests/                  node:test + supertest tests (npm test)
  utils/                  JWT helpers, auth cookie helper, shared Joi rules, Markdown conversion and sanitizing
```
