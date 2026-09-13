import { randomBytes } from "node:crypto";
import { setEnvValue } from "./envHandler.ts";

setEnvValue("JWT_SECRET", randomBytes(128).toString("base64url"));

console.log("Created JWT Secret");
