#!/usr/bin/env node
/**
 * Enforces a minimum coverage floor for the files covered by the RNTL suite.
 * Jest's built-in coverageThreshold crashes with the v8 provider on some Node
 * versions, so the gate reads coverage-summary.json instead.
 */
const fs = require('node:fs');
const path = require('node:path');

const summaryPath = path.join(__dirname, '..', 'coverage', 'coverage-summary.json');
const thresholds = {
  statements: 65,
  branches: 60,
  functions: 40,
  lines: 65,
};

if (!fs.existsSync(summaryPath)) {
  console.error(`Missing ${summaryPath}. Run "pnpm run test:ui:coverage" first.`);
  process.exit(1);
}

const summary = JSON.parse(fs.readFileSync(summaryPath, 'utf8'));
const total = summary.total ?? {};
const failures = Object.entries(thresholds).filter(
  ([metric, minimum]) => (total[metric]?.pct ?? 0) < minimum,
);

// The aggregate floor covers every collected file. The stricter per-file
// floor applies to the extracted component folders, because those pieces are
// expected to be independently renderable/testable. Full tab screens remain
// covered by the aggregate floor and their screen-level RNTL suites.
const fileFailures = Object.entries(summary)
  .filter(([file]) => file !== 'total' && /[\\/]components[\\/]/.test(file))
  .flatMap(([file, metrics]) => Object.entries(thresholds)
    .filter(([metric, minimum]) => (metrics?.[metric]?.pct ?? 0) < minimum)
    .map(([metric, minimum]) => ({ file, metric, minimum, actual: metrics?.[metric]?.pct ?? 0 })));

if (failures.length > 0 || fileFailures.length > 0) {
  for (const [metric, minimum] of failures) {
    console.error(
      `UI coverage ${metric}: ${total[metric]?.pct ?? 0}% is below the ${minimum}% minimum.`,
    );
  }
  for (const { file, metric, minimum, actual } of fileFailures) {
    console.error(`UI coverage ${metric}: ${file} has ${actual}%, below the ${minimum}% minimum.`);
  }
  process.exit(1);
}

const actual = Object.entries(thresholds)
  .map(([metric, minimum]) => `${metric} ${total[metric].pct}% (min ${minimum}%)`)
  .join(', ');
console.log(`UI coverage gate passed: ${actual}.`);
