import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // Not env("DB_URL"): that throws when DB_URL is unset, which would break
    // `prisma generate` in postinstall on a fresh clone. Commands that talk to
    // the database still fail without it ("Connection url is empty").
    url: process.env.DB_URL ?? "",
  },
});