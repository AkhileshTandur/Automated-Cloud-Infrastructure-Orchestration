import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

const roots = ["src", "tests", "scripts"];
const failures = [];

for (const root of roots) {
  for (const file of await walk(root)) {
    const text = await readFile(file, "utf8");
    if (/\t/.test(text)) {
      failures.push(`${file}: tabs are not allowed`);
    }
    if (/[ \t]$/m.test(text)) {
      failures.push(`${file}: trailing whitespace detected`);
    }
    const consoleLogPattern = new RegExp("console[.]log");
    if (file.endsWith(".js") && consoleLogPattern.test(text) && !file.endsWith("server.js")) {
      failures.push(`${file}: unexpected console logging`);
    }
  }
}

if (failures.length > 0) {
  console.error(failures.join("\n"));
  process.exit(1);
}

console.info("lint passed");

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...await walk(path));
    } else {
      files.push(path);
    }
  }
  return files;
}
