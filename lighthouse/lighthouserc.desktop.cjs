/** Lighthouse CI — desktop profile (Lighthouse "desktop" preset). See the mobile config. */
const { URLS } = require('./urls.cjs')

module.exports = {
  ci: {
    collect: {
      startServerCommand: 'vite preview --port 4173 --strictPort',
      startServerReadyPattern: 'Local',
      url: URLS,
      numberOfRuns: 3,
      settings: {
        preset: 'desktop',
        onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'],
      },
    },
    upload: {
      target: 'filesystem',
      outputDir: 'reports/lighthouse/desktop',
      reportFilenamePattern: '%%PATHNAME%%-%%DATETIME%%.report.%%EXTENSION%%',
    },
  },
}
