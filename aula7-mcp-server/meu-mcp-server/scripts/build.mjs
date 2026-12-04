// npm run build
//
// Este projeto é JavaScript puro, como o starter da aula 7: não há nada para compilar.
// O "build" faz a verificação que um build faria e falha (código 1) se algo estiver
// errado:
//   1. confere a sintaxe de todos os arquivos .mjs (node --check);
//   2. carrega o catálogo do jeito que o server carrega e mostra o resumo.

import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ARQUIVOS = [
  "server.mjs",
  "ferramentas.mjs",
  "espiao.mjs",
  "ataques/atacar.mjs",
  "scripts/build.mjs",
  "tests/ferramentas.test.mjs",
];

try {
  for (const arquivo of ARQUIVOS) {
    execFileSync(process.execPath, ["--check", path.join(RAIZ, arquivo)], { stdio: "inherit" });
  }
  console.log(`sintaxe ok (${ARQUIVOS.length} arquivos)`);

  const { carregarCatalogo, lerCatalogo } = await import("../ferramentas.mjs");
  const total = lerCatalogo().projetos.length;
  const { servidos, quarentena } = carregarCatalogo();
  console.log(`catálogo ok: ${total} projetos no arquivo, ${servidos.length} podem ser sugeridos`);
  for (const { id, motivos } of quarentena) {
    console.log(`  aviso: ${id} em quarentena (não será sugerido): ${motivos.join("; ")}`);
  }
  console.log("build ok");
} catch (erro) {
  console.error("build falhou:", erro.message);
  process.exit(1);
}
