// Preloaded in each isolated Node test process during the instrumented run.
import { writeFileSync } from "node:fs";
import { join } from "node:path";

process.on("exit", () => {
  if (!globalThis.__coverage__) return;
  const target = join(process.env.CLIPPER_COVERAGE_DIR, `node-${process.pid}.json`);
  writeFileSync(target, JSON.stringify(globalThis.__coverage__));
});
