import fs from "fs";
import path from "path";
import { spawnSync } from "child_process";

const performanceRoot = path.resolve(process.cwd(), "tests/performance");

function findScenarioFiles(directory) {
  const entries = fs.readdirSync(directory, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      files.push(...findScenarioFiles(fullPath));
      continue;
    }

    if (entry.isFile() && fullPath.endsWith(".yml")) {
      files.push(fullPath);
    }
  }

  return files;
}

const scenarioFiles = findScenarioFiles(performanceRoot);

if (scenarioFiles.length === 0) {
  console.log("No Artillery scenario files found in tests/performance.");
  process.exit(0);
}

for (const scenarioFile of scenarioFiles) {
  console.log(`Running performance test: ${path.relative(process.cwd(), scenarioFile)}`);

  const result = spawnSync("npx", ["artillery", "run", scenarioFile], {
    stdio: "inherit",
    shell: true,
  });

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}
