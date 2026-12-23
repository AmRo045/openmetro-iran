import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
const files = readdirSync("dist", { recursive: true })
  .filter((x) => statSync("dist/" + x).isFile() && x !== "sw.js")
  .sort();
const hash = createHash("sha256");
for (const file of files) hash.update(file).update(readFileSync("dist/" + file));
const template = readFileSync("scripts/worker.js", "utf8");
writeFileSync(
  "dist/sw.js",
  template
    .replace("__FILES__", JSON.stringify(files.map((x) => "./" + x.replaceAll("\\", "/"))))
    .replace("__VERSION__", hash.update(template).digest("hex").slice(0, 16)),
);
