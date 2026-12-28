// Builds the static version and replaces the gh-pages branch with it.
// Add --build-only to build without publishing.
import { execSync } from "node:child_process";
import { rmSync, writeFileSync } from "node:fs";

const run = (command, options = {}) => execSync(command, { stdio: "inherit", ...options });
const read = (command) => execSync(command, { encoding: "utf8" }).trim();

rmSync("out", { recursive: true, force: true });
run("npx next build", { env: { ...process.env, GITHUB_PAGES: "true" } });
writeFileSync("out/.nojekyll", ""); // keeps GitHub from dropping folders that start with _

if (!process.argv.includes("--build-only")) {
  const remote = read("git remote get-url origin");
  const name = read("git config user.name");
  const email = read("git config user.email");
  const inOut = { cwd: "out" };
  run("git init -q -b gh-pages", inOut);
  run("git -c core.autocrlf=false -c core.safecrlf=false add -A", inOut);
  run(`git -c user.name="${name}" -c user.email="${email}" commit -q -m "Publish live preview"`, inOut);
  run(`git push -f "${remote}" gh-pages`, inOut);
  rmSync("out/.git", { recursive: true, force: true });
}
