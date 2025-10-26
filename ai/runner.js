import fs from "fs";
import { execSync } from "child_process";
import path from "path";
import { fileURLToPath } from "url";
import { sanitize } from "./redaction.js";
import { callClaude } from "./provider.js";
import { audit } from "./audit.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const cmd = process.argv[2];

function read(p) { return fs.existsSync(p) ? fs.readFileSync(p, "utf8") : ""; }
function write(p, text) { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, text); }

async function testgenFor(targetPath, outPath) {
  const promptTpl = read(path.join(__dirname, "prompts/testgen.laravel.md"));
  const controller = read(targetPath);
  const composer = read("composer.json");
  const phpunit = read("phpunit.xml") || read("phpunit.xml.dist");

  const prompt = [
    promptTpl,
    `### TARGET: ${targetPath}\n`,
    "```php\n" + sanitize(controller) + "\n```",
    composer ? "```json composer.json\n" + sanitize(composer) + "\n```" : "",
    phpunit ? "```xml phpunit.xml\n" + sanitize(phpunit) + "\n```" : ""
  ].join("\n");

  const code = await callClaude(prompt);
  write(outPath, code);
  audit("ai.testgen.created", { targetPath, outPath, bytes: code.length });
}

async function testgenBoth() {
  await testgenFor("app/Http/Controllers/EventController.php", "tests/Feature/EventControllerTest.php");
  await testgenFor("app/Http/Controllers/EventTicketsController.php", "tests/Feature/EventTicketsControllerTest.php");
}

async function prReview() {
  let diff = "";
  try {
    const base = process.env.GITHUB_BASE_REF;
    const sha = process.env.GITHUB_SHA;
    diff = base && sha
      ? execSync(`git fetch origin ${base} && git diff --unified=0 origin/${base}...${sha}`, { encoding: "utf8" })
      : execSync(`git diff --unified=0`, { encoding: "utf8" });
  } catch { diff = ""; }

  const promptTpl = read(path.join(__dirname, "prompts/pr_review.fullstack.md"));
  const prompt = [
    promptTpl,
    "### DIFF (unified):",
    "```diff\n" + sanitize(diff).slice(0, 120000) + "\n```"
  ].join("\n");

  const review = await callClaude(prompt);
  write("ai/PR_REVIEW.md", review);
  audit("ai.pr.review", { artifact: "ai/PR_REVIEW.md", diffChars: diff.length });
}

(async () => {
  if (cmd === "testgen") {
    await testgenBoth();
  } else if (cmd === "pr-review") {
    await prReview();
  } else {
    console.log("Usage:\n  node ai/runner.js testgen\n  node ai/runner.js pr-review");
    process.exit(1);
  }
})();
