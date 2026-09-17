// dbUser - dbUserPassword - domain - port - dbName - max_conns
// "postgresql://myuser:mypassword@localhost:5432/mydbname"

import { setEnvValue } from "./envHandler.ts";

const args = process.argv.slice(2, process.argv.length);

setEnvValue(
  "DB_URL",
  `postgresql://${args[0]}:${args[1]}@${args[2]}:${args[3]}/${args[4]}?pool_max_conns=${args[5]}`,
);

console.log("Created DB Connector");
