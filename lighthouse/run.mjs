/**
 * Runs the Lighthouse audit for both profiles (3 runs per page each) and
 * writes reports/lighthouse/summary.{md,json} with the median of every
 * category plus LCP, CLS and TBT, tool versions and run conditions.
 *
 *   pnpm build && pnpm audit:lighthouse
 *   pnpm audit:lighthouse --summary-only   # re-summarize existing reports
 */
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { chromium } from '@playwright/test'

const ROOT = path.resolve(import.meta.dirname, '..')
const REPORTS = path.join(ROOT, 'reports', 'lighthouse')
const PROFILES = ['mobile', 'desktop']
const CATEGORIES = ['performance', 'accessibility', 'best-practices', 'seo']
const TARGETS = { performance: 90, accessibility: 95, 'best-practices': 95, seo: 90 }
const METRICS = {
  LCP: 'largest-contentful-paint',
  CLS: 'cumulative-layout-shift',
  TBT: 'total-blocking-time',
}

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

function run(command, args, env = {}) {
  const result = spawnSync(command, args, {
    cwd: ROOT,
    stdio: 'inherit',
    // Windows starts .cmd shims only through a shell.
    shell: true,
    env: {
      ...process.env,
      PATH: `${path.join(ROOT, 'node_modules', '.bin')}${path.delimiter}${process.env.PATH ?? ''}`,
      ...env,
    },
  })
  if (result.status !== 0) throw new Error(`${command} ${args.join(' ')} failed`)
}

function collect(profile) {
  const config = `lighthouse/lighthouserc.${profile}.cjs`
  rmSync(path.join(REPORTS, profile), { recursive: true, force: true })
  // Pin the browser to Playwright's Chromium so runs are reproducible across machines.
  const env = { CHROME_PATH: chromium.executablePath() }
  run('lhci', ['collect', `--config=${config}`], env)
  run('lhci', ['upload', `--config=${config}`], env)
}

function summarize(profile) {
  const manifest = JSON.parse(readFileSync(path.join(REPORTS, profile, 'manifest.json'), 'utf8'))
  const byUrl = Object.groupBy(manifest, (entry) => entry.url)

  return Object.entries(byUrl).map(([url, entries]) => {
    const lhrs = entries.map((entry) => JSON.parse(readFileSync(entry.jsonPath, 'utf8')))
    const representative = entries.find((entry) => entry.isRepresentativeRun) ?? entries[0]
    const [firstLhr] = lhrs
    return {
      profile,
      url: new URL(url).pathname,
      runs: entries.length,
      scores: Object.fromEntries(
        CATEGORIES.map((category) => [
          category,
          Math.round(median(entries.map((e) => e.summary[category])) * 100),
        ]),
      ),
      metrics: Object.fromEntries(
        Object.entries(METRICS).map(([name, audit]) => [
          name,
          median(lhrs.map((lhr) => lhr.audits[audit].numericValue)),
        ]),
      ),
      report: path.relative(REPORTS, representative.htmlPath),
      environment: {
        lighthouse: firstLhr.lighthouseVersion,
        userAgent: firstLhr.environment.hostUserAgent,
        benchmarkIndex: firstLhr.environment.benchmarkIndex,
        formFactor: firstLhr.configSettings.formFactor,
        throttlingMethod: firstLhr.configSettings.throttlingMethod,
        throttling: firstLhr.configSettings.throttling,
      },
    }
  })
}

function toMarkdown(rows) {
  const formatMetric = (name, value) =>
    name === 'CLS' ? value.toFixed(3) : `${Math.round(value)} ms`
  const score = (category, value) => `${value}${value < TARGETS[category] ? ' ⚠️' : ''}`
  const [first] = rows
  const lines = [
    '# Lighthouse — resumo',
    '',
    `Gerado em ${new Date().toISOString()} · ${first.runs} execuções por página e perfil · valores = mediana.`,
    `Metas: Performance ≥ 90, Accessibility ≥ 95, Best Practices ≥ 95, SEO ≥ 90 (⚠️ = abaixo da meta).`,
    '',
    '| Perfil | Página | Performance | Accessibility | Best Practices | SEO | LCP | CLS | TBT | Relatório (run mediana) |',
    '| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |',
    ...rows.map(
      (row) =>
        `| ${row.profile} | \`${row.url}\` | ${CATEGORIES.map((c) => score(c, row.scores[c])).join(' | ')} | ${Object.entries(
          row.metrics,
        )
          .map(([name, value]) => formatMetric(name, value))
          .join(' | ')} | [html](${row.report}) |`,
    ),
    '',
    '## Ambiente',
    '',
    `- Lighthouse: ${first.environment.lighthouse} (via @lhci/cli)`,
    `- Navegador: ${first.environment.userAgent}`,
    `- Node: ${process.version} · SO: ${os.type()} ${os.release()} ${os.arch()} · CPU: ${os.cpus()[0]?.model ?? 'n/a'}`,
    `- Build: \`pnpm build\` servido por \`vite preview\`, mocks MSW ativos, cenário \`default\``,
    ...rows
      .filter(
        (row, index, all) => all.findIndex((other) => other.profile === row.profile) === index,
      )
      .map(
        (row) =>
          `- Perfil ${row.profile}: formFactor=${row.environment.formFactor}, throttling=${row.environment.throttlingMethod} ${JSON.stringify(row.environment.throttling)}, benchmarkIndex=${row.environment.benchmarkIndex}`,
      ),
    '',
  ]
  return lines.join('\n')
}

const summaryOnly = process.argv.includes('--summary-only')
if (!summaryOnly) {
  if (!existsSync(path.join(ROOT, 'dist', 'index.html'))) run('pnpm', ['build'])
  for (const profile of PROFILES) collect(profile)
}

const rows = PROFILES.flatMap(summarize)
writeFileSync(path.join(REPORTS, 'summary.json'), `${JSON.stringify(rows, null, 2)}\n`)
writeFileSync(path.join(REPORTS, 'summary.md'), toMarkdown(rows))
console.log(toMarkdown(rows))
