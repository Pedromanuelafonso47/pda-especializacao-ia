# Lighthouse — resumo

Gerado em 2026-12-14T02:21:13.032Z · 3 execuções por página e perfil · valores = mediana.
Metas: Performance ≥ 90, Accessibility ≥ 95, Best Practices ≥ 95, SEO ≥ 90 (⚠️ = abaixo da meta).

| Perfil | Página | Performance | Accessibility | Best Practices | SEO | LCP | CLS | TBT | Relatório (run mediana) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| mobile | `/` | 80 ⚠️ | 97 | 96 | 92 | 3892 ms | 0.002 | 229 ms | [html](mobile\-2026_12_14_02_17_56.report.html) |
| mobile | `/nfts/nft-001` | 79 ⚠️ | 96 | 96 | 92 | 4024 ms | 0.003 | 253 ms | [html](mobile\nfts_nft_001-2026_12_14_02_18_31.report.html) |
| desktop | `/` | 94 | 97 | 96 | 92 | 1409 ms | 0.001 | 9 ms | [html](desktop\-2026_12_14_02_19_25.report.html) |
| desktop | `/nfts/nft-001` | 99 | 96 | 96 | 92 | 909 ms | 0.002 | 2 ms | [html](desktop\nfts_nft_001-2026_12_14_02_20_59.report.html) |

## Ambiente

- Lighthouse: 12.6.1 (via @lhci/cli)
- Navegador: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/156.0.0.0 Safari/537.36
- Node: v22.17.0 · SO: Windows_NT 10.0.26100 x64 · CPU: Intel(R) Core(TM) i5-4670 CPU @ 3.40GHz
- Build: `pnpm build` servido por `vite preview`, mocks MSW ativos, cenário `default`
- Perfil mobile: formFactor=mobile, throttling=simulate {"rttMs":150,"throughputKbps":1638.4,"requestLatencyMs":562.5,"downloadThroughputKbps":1474.5600000000002,"uploadThroughputKbps":675,"cpuSlowdownMultiplier":4}, benchmarkIndex=1649
- Perfil desktop: formFactor=desktop, throttling=simulate {"rttMs":40,"throughputKbps":10240,"requestLatencyMs":0,"downloadThroughputKbps":0,"uploadThroughputKbps":0,"cpuSlowdownMultiplier":1}, benchmarkIndex=1550
