// username - password - email
import { prisma, enums } from "../db.ts";
import argon2 from "argon2";

(async () => {
  console.log(process.env.DB_URL);
  const args = process.argv.slice(2, process.argv.length);
  const pw = await argon2.hash(args[1] as string);
  await prisma.user.create({
    data: {
      username: args[0] as string,
      passwordhash: pw,
      email: args[2] as string,
      state: enums.UserState.NEUTRAL,
      role: enums.Role.ADMIN,
    },
  });

  console.log("Created Admin");
})();
