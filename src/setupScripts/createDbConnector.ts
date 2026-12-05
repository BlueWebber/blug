// dbUser - domain - port - dbName - max_conns - [dbUserPassword]
// "postgresql://myuser:mypassword@localhost:5432/mydbname"
// Without a password argument, the password is read from stdin with echo off,
// so it doesn't end up in shell history.

import Joi from "joi";
import { setEnvValue } from "./envHandler.ts";
import { promptHidden } from "./promptHidden.ts";

const usage =
  "Usage: npx tsx src/setupScripts/createDbConnector.ts <db-user> <host> <port> <db-name> <max-connections> [db-password]";

const connectorSchema = Joi.object({
  user: Joi.string().required(),
  host: Joi.string().required(),
  port: Joi.number().integer().min(1).max(65535).required(),
  dbName: Joi.string().required(),
  maxConns: Joi.number().integer().min(1).required(),
  password: Joi.string().required(),
});

(async () => {
  const [user, host, port, dbName, maxConns, passwordArg] =
    process.argv.slice(2);

  let password = passwordArg;
  if (password === undefined) {
    const [entered, confirm] = await promptHidden([
      "DB password: ",
      "Repeat password: ",
    ]);
    password = entered;
    if (password !== confirm) {
      console.error("Passwords don't match");
      process.exit(1);
    }
  }

  const { error, value } = connectorSchema.validate(
    { user, host, port, dbName, maxConns, password },
    { errors: { wrap: { label: false } } },
  );
  if (error) {
    console.error(error.message);
    console.error(usage);
    process.exit(1);
  }

  // Encoded so characters like @, : or / in the user or password don't break
  // the URL.
  setEnvValue(
    "DB_URL",
    `postgresql://${encodeURIComponent(value.user)}:${encodeURIComponent(value.password)}@${value.host}:${value.port}/${encodeURIComponent(value.dbName)}?pool_max_conns=${value.maxConns}`,
  );

  console.log("Created DB Connector");
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
