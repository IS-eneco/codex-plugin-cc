import fs from "node:fs";
import os from "node:os";
import { spawnSync } from "node:child_process";
import path from "node:path";
import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PLUGIN_ROOT = path.join(ROOT, "plugins", "codex");
const COMPANION = path.join(PLUGIN_ROOT, "scripts", "codex-companion.mjs");

function read(relativePath) {
  return fs.readFileSync(path.join(PLUGIN_ROOT, relativePath), "utf8");
}

test("review command uses AskUserQuestion and background Bash while staying review-only", () => {
  const source = read("commands/review.md");
  assert.match(source, /AskUserQuestion/);
  assert.match(source, /\bBash\(/);
  assert.match(source, /Do not fix issues/i);
  assert.match(source, /review-only/i);
  assert.match(source, /return Codex's output verbatim to the user/i);
  assert.match(source, /```bash/);
  assert.match(source, /```typescript/);
  assert.match(source, /review "\$ARGUMENTS"/);
  assert.match(source, /\[--scope auto\|working-tree\|branch\]/);
  assert.match(source, /run_in_background:\s*true/);
  assert.match(source, /command:\s*`node "\$\{CLAUDE_PLUGIN_ROOT\}\/scripts\/codex-companion\.mjs" review "\$ARGUMENTS"`/);
  assert.match(source, /description:\s*"Codex review"/);
  assert.match(source, /Do not call `BashOutput`/);
  assert.match(source, /Return the command stdout verbatim, exactly as-is/i);
  assert.match(source, /git status --short --untracked-files=all/);
  assert.match(source, /git diff --shortstat/);
  assert.match(source, /Treat untracked files or directories as reviewable work/i);
  assert.match(source, /Recommend waiting only when the review is clearly tiny, roughly 1-2 files total/i);
  assert.match(source, /In every other case, including unclear size, recommend background/i);
  assert.match(source, /The companion script parses `--wait` and `--background`/i);
  assert.match(source, /Claude Code's `Bash\(..., run_in_background: true\)` is what actually detaches the run/i);
  assert.match(source, /When in doubt, run the review/i);
  assert.match(source, /\(Recommended\)/);
  assert.match(source, /does not support staged-only review, unstaged-only review, or extra focus text/i);
});

test("adversarial review command uses AskUserQuestion and background Bash while staying review-only", () => {
  const source = read("commands/adversarial-review.md");
  assert.match(source, /AskUserQuestion/);
  assert.match(source, /\bBash\(/);
  assert.match(source, /Do not fix issues/i);
  assert.match(source, /review-only/i);
  assert.match(source, /return Codex's output verbatim to the user/i);
  assert.match(source, /```bash/);
  assert.match(source, /```typescript/);
  assert.match(source, /adversarial-review "\$ARGUMENTS"/);
  assert.match(source, /\[--scope auto\|working-tree\|branch\] \[focus \.\.\.\]/);
  assert.match(source, /run_in_background:\s*true/);
  assert.match(source, /command:\s*`node "\$\{CLAUDE_PLUGIN_ROOT\}\/scripts\/codex-companion\.mjs" adversarial-review "\$ARGUMENTS"`/);
  assert.match(source, /description:\s*"Codex adversarial review"/);
  assert.match(source, /Do not call `BashOutput`/);
  assert.match(source, /Return the command stdout verbatim, exactly as-is/i);
  assert.match(source, /git status --short --untracked-files=all/);
  assert.match(source, /git diff --shortstat/);
  assert.match(source, /Treat untracked files or directories as reviewable work/i);
  assert.match(source, /Recommend waiting only when the scoped review is clearly tiny, roughly 1-2 files total/i);
  assert.match(source, /In every other case, including unclear size, recommend background/i);
  assert.match(source, /The companion script parses `--wait` and `--background`/i);
  assert.match(source, /Claude Code's `Bash\(..., run_in_background: true\)` is what actually detaches the run/i);
  assert.match(source, /When in doubt, run the review/i);
  assert.match(source, /\(Recommended\)/);
  assert.match(source, /uses the same review target selection as `\/codex:review`/i);
  assert.match(source, /supports working-tree review, branch review, and `--base <ref>`/i);
  assert.match(source, /does not support `--scope staged` or `--scope unstaged`/i);
  assert.match(source, /can still take extra focus text after the flags/i);
});

test("IS-eneco stage 1 build exposes only review and job-management commands", () => {
  const commandFiles = fs.readdirSync(path.join(PLUGIN_ROOT, "commands")).sort();
  assert.deepEqual(commandFiles, [
    "adversarial-review.md",
    "cancel.md",
    "result.md",
    "review.md",
    "setup.md",
    "status.md"
  ]);
});
test("IS-eneco stage 1 build ships no rescue agent or delegation skills", () => {
  // IS-eneco modification (ADR-077 stage 1): delegation (rescue) and session transfer are removed.
  for (const relativePath of [
    "agents/codex-rescue.md",
    "commands/rescue.md",
    "commands/transfer.md",
    "skills/codex-cli-runtime",
    "skills/gpt-5-4-prompting"
  ]) {
    assert.equal(fs.existsSync(path.join(PLUGIN_ROOT, relativePath)), false, relativePath);
  }
});
test("result and cancel commands are exposed as deterministic runtime entrypoints", () => {
  const result = read("commands/result.md");
  const cancel = read("commands/cancel.md");
  const resultHandling = read("skills/codex-result-handling/SKILL.md");

  assert.match(result, /disable-model-invocation:\s*true/);
  assert.match(result, /codex-companion\.mjs" result "\$ARGUMENTS"/);
  assert.match(cancel, /disable-model-invocation:\s*true/);
  assert.match(cancel, /codex-companion\.mjs" cancel "\$ARGUMENTS"/);
  assert.match(resultHandling, /do not turn a failed or incomplete Codex run into a Claude-side implementation attempt/i);
  assert.match(resultHandling, /if Codex was never successfully invoked, do not generate a substitute answer at all/i);
});
test("hooks keep session lifecycle cleanup and omit the stop-time review gate", () => {
  const source = read("hooks/hooks.json");
  assert.match(source, /SessionStart/);
  assert.match(source, /SessionEnd/);
  assert.match(source, /session-lifecycle-hook\.mjs/);
  assert.doesNotMatch(source, /stop-review-gate-hook\.mjs/);
  assert.doesNotMatch(source, /"Stop"/);
});
test("setup command can offer Codex install and still points users to codex login", () => {
  const setup = read("commands/setup.md");
  const readme = fs.readFileSync(path.join(ROOT, "README.md"), "utf8");

  assert.match(setup, /AskUserQuestion/);
  assert.match(setup, /npm install -g @openai\/codex/);
  assert.match(setup, /codex-companion\.mjs" setup --json \$ARGUMENTS/);
  assert.match(readme, /!codex login/);
  assert.match(readme, /offer to install Codex for you/i);
  // IS-eneco modification (ADR-077 stage 1): the stop-time review gate is not part of this build.
  assert.match(readme, /The stop-time review gate of the upstream plugin is not part of this build/);
});

test("IS-eneco stage 1 docs do not advertise the removed entry points", () => {
  // IS-eneco modification (ADR-077 stage 1): guards against the upstream README returning.
  const readme = fs.readFileSync(path.join(ROOT, "README.md"), "utf8");
  const setup = read("commands/setup.md");
  const status = read("commands/status.md");

  assert.doesNotMatch(readme, /### `\/codex:rescue`/);
  assert.doesNotMatch(readme, /### `\/codex:transfer`/);
  assert.match(readme, /\/plugin marketplace add IS-eneco\/codex-plugin-cc/);
  assert.match(readme, /\/plugin install codex@is-eneco-codex/);
  assert.doesNotMatch(readme, /marketplace add openai\/codex-plugin-cc/);
  assert.doesNotMatch(setup, /review-gate/);
  assert.doesNotMatch(status, /review-gate/);
});

test("IS-eneco stage 1 build rejects the review gate flags", () => {
  const source = read("scripts/codex-companion.mjs");
  assert.match(source, /not part of the IS-eneco stage 1 build/);
  assert.doesNotMatch(source, /setConfig\(workspaceRoot, "stopReviewGate"/);
});

test("IS-eneco stage 1 build blocks the task and transfer subcommands", () => {
  // IS-eneco modification (ADR-077 stage 1): guards the code-level block against an upstream merge
  // silently restoring delegation. buildEnv() opts the upstream tests in, so this test must not use it.
  const env = { ...process.env };
  delete env.CODEX_COMPANION_ISENECO_ALLOW_DELEGATION;

  for (const subcommand of ["task", "transfer"]) {
    const result = spawnSync(process.execPath, [COMPANION, subcommand, "do something"], {
      cwd: os.tmpdir(),
      env,
      encoding: "utf8"
    });
    assert.notEqual(result.status, 0, `${subcommand} should be rejected`);
    assert.match(result.stderr, /disabled in the IS-eneco stage 1/);
  }
});

test("IS-eneco stage 1 usage text does not advertise the blocked subcommands", () => {
  const source = read("scripts/codex-companion.mjs");
  const usage = source.slice(source.indexOf("Usage:"), source.indexOf("Usage:") + 1200);
  assert.doesNotMatch(usage, /codex-companion\.mjs task /);
  assert.doesNotMatch(usage, /codex-companion\.mjs transfer /);
});
