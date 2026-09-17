// site-key secret-key

import { setEnvValue } from "./envHandler.ts";

const args = process.argv.slice(2, process.argv.length);

setEnvValue("CAPTCHA_SITE_KEY", args[0] as string);

setEnvValue("CAPTCHA_SITE_SECRET", args[1] as string);

console.log("Created DB Connector");
