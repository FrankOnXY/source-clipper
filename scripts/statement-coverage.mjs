import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cp, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, sep } from "node:path";
import { fileURLToPath } from "node:url";
import coverage from "istanbul-lib-coverage";
import instrument from "istanbul-lib-instrument";
import report from "istanbul-lib-report";
import reports from "istanbul-reports";

const root = fileURLToPath(new URL("../", import.meta.url));
const scratch = await mkdtemp(join(tmpdir(), "clipper-coverage-"));
const extension = join(scratch, "extension");
const results = coverage.createCoverageMap({});
const threshold = 80;

try {
  // CI supplies the verified, extracted ZIP. Never modify the release files.
  await cp(process.env.CLIPPER_EXTENSION_PATH ?? join(root, "extension"), extension, { recursive: true });
  const instrumenter = instrument.createInstrumenter({
    esModules: true,
    // Manifest V3 forbids constructing functions to obtain the global object.
    coverageGlobalScope: "globalThis",
    coverageGlobalScopeFunc: false,
  });
  for (const name of (await readdir(extension, { recursive: true })).sort()) {
    if (!/\.[cm]?js$/u.test(name)) continue;
    const filename = join(extension, name);
    const id = "extension/" + name.split(sep).join("/");
    const code = instrumenter.instrumentSync(await readFile(filename, "utf8"), id);
    // Seed every file at zero, including modules never loaded by any test.
    results.addFileCoverage(instrumenter.lastFileCoverage());
    await writeFile(filename, code);
  }

  const tests = join(scratch, "tests");
  await cp(join(root, "tests"), tests, { recursive: true });
  const files = (await readdir(tests)).filter((name) => name.endsWith(".test.mjs"));
  assert.ok(files.length, "Expected Node module tests");
  const options = {
    cwd: scratch,
    stdio: "inherit",
    env: { ...process.env, CLIPPER_EXTENSION_PATH: extension, CLIPPER_COVERAGE_DIR: scratch },
  };
  execFileSync(process.execPath, [
    "--import", "./tests/record-coverage.mjs", "--test", "--test-reporter=dot",
    ...files.map((file) => join(tests, file)),
  ], options);
  execFileSync(process.execPath, [join(root, "tests/chrome-smoke.mjs")], options);

  const snapshots = (await readdir(scratch)).filter((name) => name.endsWith(".json"));
  const modules = snapshots.filter((name) => name.startsWith("node-"));
  assert.equal(modules.length, files.length, "Missing Node test coverage");
  for (const name of [...modules, "popup.json", "worker.json"]) {
    const snapshot = JSON.parse(await readFile(join(scratch, name), "utf8"));
    if (name === "popup.json") assert.ok(snapshot["extension/popup.mjs"], "Missing popup coverage");
    if (name === "worker.json") assert.ok(snapshot["extension/worker.mjs"], "Missing worker coverage");
    results.merge(snapshot);
  }

  const context = report.createContext({
    dir: join(root, "node_modules/.cache/statement-coverage"), coverageMap: results,
  });
  for (const type of ["text", "json-summary", "lcovonly"]) reports.create(type).execute(context);
  const { covered, total } = results.getCoverageSummary().statements;
  console.log(`Covered ${covered}/${total} statements in ${results.files().length} shipped JS files.`);
  assert.ok(total > 0 && covered * 100 >= total * threshold, `Expected at least ${threshold}% statement coverage`);
} finally {
  await rm(scratch, { recursive: true, force: true });
}
