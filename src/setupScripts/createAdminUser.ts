// username - email - [password]
// Without a password argument, the password is read from stdin with echo off,
// so it doesn't end up in shell history.
import path from "path";
import dotenv from "dotenv";
import argon2 from "argon2";
import Joi from "joi";
import { projectRoot } from "./envHandler.ts";
import { promptHidden } from "./promptHidden.ts";
import {
  emailRule,
  passwordRule,
} from "../utils/userValidation.ts";

const adminSchema = Joi.object({
  username: Joi.string().max(30).required(),
  email: emailRule.required(),
  password: passwordRule.required(),
});

(async () => {
  const [username, email, passwordArg] = process.argv.slice(2);

  let password = passwordArg;
  if (password === undefined) {
    const [entered, confirm] = await promptHidden([
      "Admin password: ",
      "Repeat password: ",
    ]);
    password = entered;
    if (password !== confirm) {
      console.error("Passwords don't match");
      process.exit(1);
    }
  }

  const { error, value } = adminSchema.validate(
    { username, email, password },
    { errors: { wrap: { label: false } } },
  );
  if (error) {
    console.error(error.message);
    console.error(
      "Usage: npx tsx src/setupScripts/createAdminUser.ts <username> <email> [password]",
    );
    process.exit(1);
  }

  // Load .env from the project root, wherever this is run from. dotenv in
  // db.ts doesn't override variables that are already set.
  dotenv.config({ path: path.join(projectRoot, ".env"), quiet: true });
  const { prisma, enums } = await import("../db.ts");

  try {
    await prisma.user.create({
      data: {
        username: value.username,
        passwordhash: await argon2.hash(value.password),
        email: value.email,
        state: enums.UserState.NEUTRAL,
        role: enums.Role.ADMIN,
      },
    });
    console.log("Created Admin");
  } finally {
    await prisma.$disconnect();
  }
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
