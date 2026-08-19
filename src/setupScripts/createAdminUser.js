// username - password - email 
import { prisma, enums } from "../db.ts";
import argon2 from "argon2";

(async () => {
    const args = process.argv.slice(2, process.argv.length);
    const pw = await argon2.hash(args[1]);
    const user = await prisma.user.create({
    data: {
        username: args[0],
        passwordhash: pw,
        email: args[2],
        state: enums.UserState.NEUTRAL,
        role: enums.Role.ADMIN,
     },
    });

    
    console.log("Created Admin");
})()