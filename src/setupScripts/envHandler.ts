import fs from "fs";
import path from "path";

// src/setupScripts -> project root, wherever the script is run from.
const projectRoot = path.resolve(import.meta.dirname, "..", "..");

function setEnvValue(key: string, value: string) {
  const envPath = path.join(projectRoot, ".env");
  if (!fs.existsSync(envPath)) {
    fs.writeFileSync(envPath, "", "utf8");
    console.log("Created Env File");
  }

  const envContent = fs.readFileSync(envPath, "utf8").split("\n");

  for (let line = 0; line < envContent.length; line++) {
    const lineContent = envContent[line] as string;
    if (lineContent.split("=")[0] === key) {
      envContent[line] = key + "=" + value;
      fs.writeFileSync(envPath, envContent.join("\n"), "utf8");
      return;
    }
  }

  envContent.push(key + "=" + value);
  fs.writeFileSync(envPath, envContent.join("\n"), "utf8");
}

export { setEnvValue, projectRoot };
