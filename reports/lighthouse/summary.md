# Lighthouse — resumo

Gerado em 2026-12-11T03:39:19.964Z · 3 execuções por página e perfil · valores = mediana.
Metas: Performance ≥ 90, Accessibility ≥ 95, Best Practices ≥ 95, SEO ≥ 90 (⚠️ = abaixo da meta).

| Perfil | Página | Performance | Accessibility | Best Practices | SEO | LCP | CLS | TBT | Relatório (run mediana) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| mobile | `/` | 78 ⚠️ | 97 | 96 | 92 | 3782 ms | 0.002 | 315 ms | [html](mobile\-2026_12_11_03_36_04.report.html) |
| mobile | `/nfts/nft-001` | 79 ⚠️ | 96 | 96 | 92 | 4000 ms | 0.003 | 269 ms | [html](mobile\nfts_nft_001-2026_12_11_03_36_24.report.html) |
| desktop | `/` | 97 | 97 | 96 | 92 | 1203 ms | 0.001 | 18 ms | [html](desktop\-2026_12_11_03_38_09.report.html) |
| desktop | `/nfts/nft-001` | 99 | 96 | 96 | 92 | 875 ms | 0.002 | 10 ms | [html](desktop\nfts_nft_001-2026_12_11_03_39_04.report.html) |

## Ambiente

- Lighthouse: 12.6.1 (via @lhci/cli)
- Navegador: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/156.0.0.0 Safari/537.36
- Node: v22.17.0 · SO: Windows_NT 10.0.26100 x64 · CPU: Intel(R) Core(TM) i5-4670 CPU @ 3.40GHz
- Build: `pnpm build` servido por `vite preview`, mocks MSW ativos, cenário `default`
- Perfil mobile: formFactor=mobile, throttling=simulate {"rttMs":150,"throughputKbps":1638.4,"requestLatencyMs":562.5,"downloadThroughputKbps":1474.5600000000002,"uploadThroughputKbps":675,"cpuSlowdownMultiplier":4}, benchmarkIndex=1542.5
- Perfil desktop: formFactor=desktop, throttling=simulate {"rttMs":40,"throughputKbps":10240,"requestLatencyMs":0,"downloadThroughputKbps":0,"uploadThroughputKbps":0,"cpuSlowdownMultiplier":1}, benchmarkIndex=1671.5
