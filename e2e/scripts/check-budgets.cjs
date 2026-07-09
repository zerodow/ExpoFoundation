#!/usr/bin/env node
/**
 * Compares a Flashlight JSON report against e2e/config/perf-budgets.json.
 * Usage: node e2e/scripts/check-budgets.cjs <flashlight-report.json> [--gate warn|fail]
 * Exit codes: 0 ok/warn, 1 budget violated with --gate fail, 2 unreadable input.
 */
const fs = require('node:fs');
const path = require('node:path');

function average(values) {
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : NaN;
}

/** Tolerant extraction across Flashlight report versions. */
function extractMetrics(report) {
  const iterations = report?.results?.flatMap((r) => r.iterations ?? []) ?? [];
  const fpsValues = [];
  const cpuValues = [];
  const ramValues = [];

  for (const iteration of iterations) {
    for (const measure of iteration.measures ?? []) {
      if (typeof measure.fps === 'number') fpsValues.push(measure.fps);
      if (typeof measure.cpu?.perName === 'object') {
        const total = Object.values(measure.cpu.perName).reduce(
          (a, b) => a + (typeof b === 'number' ? b : 0),
          0,
        );
        cpuValues.push(total);
      }
      if (typeof measure.ram === 'number') ramValues.push(measure.ram);
    }
  }

  return {
    score: typeof report?.score === 'number' ? report.score : undefined,
    averageFps: fpsValues.length ? average(fpsValues) : undefined,
    averageCpuPct: cpuValues.length ? average(cpuValues) : undefined,
    maxRamMb: ramValues.length ? Math.max(...ramValues) : undefined,
  };
}

function main() {
  const [, , reportPath, ...rest] = process.argv;
  const gate = rest.includes('--gate') ? rest[rest.indexOf('--gate') + 1] : 'warn';

  if (!reportPath || !fs.existsSync(reportPath)) {
    console.error(`budget-check: report not found: ${reportPath}`);
    process.exit(2);
  }

  const budgets = JSON.parse(
    fs.readFileSync(path.join(__dirname, '..', 'config', 'perf-budgets.json'), 'utf8'),
  );
  let report;
  try {
    report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
  } catch {
    console.error('budget-check: report is not valid JSON');
    process.exit(2);
  }

  const metrics = extractMetrics(report);
  const violations = [];

  if (metrics.score !== undefined && metrics.score < budgets.minFlashlightScore) {
    violations.push(`score ${metrics.score} < ${budgets.minFlashlightScore}`);
  }
  if (metrics.averageFps !== undefined && metrics.averageFps < budgets.minAverageFps) {
    violations.push(`avg fps ${metrics.averageFps.toFixed(1)} < ${budgets.minAverageFps}`);
  }
  if (metrics.averageCpuPct !== undefined && metrics.averageCpuPct > budgets.maxAverageCpuPct) {
    violations.push(`avg cpu ${metrics.averageCpuPct.toFixed(1)}% > ${budgets.maxAverageCpuPct}%`);
  }
  if (metrics.maxRamMb !== undefined && metrics.maxRamMb > budgets.maxRamMb) {
    violations.push(`max ram ${metrics.maxRamMb.toFixed(0)}MB > ${budgets.maxRamMb}MB`);
  }

  console.log('budget-check metrics:', JSON.stringify(metrics));
  if (violations.length === 0) {
    console.log('budget-check: all device budgets met');
    return;
  }

  console.error(`budget-check: ${violations.length} violation(s):\n- ${violations.join('\n- ')}`);
  if (gate === 'fail') process.exit(1);
  console.error('budget-check: gate=warn — not failing the job');
}

if (require.main === module) main();

module.exports = { extractMetrics, average };
