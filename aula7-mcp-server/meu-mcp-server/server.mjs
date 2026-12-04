// meu-mcp-server: MCP server da app agrícola (semana 4 da especialização da PdA).
//
// Uma tool só: sugerir_projetos_iot. Ela lê o catálogo de projetos IoT da app e
// devolve os que combinam com a lavra que o agricultor descreveu.
//
// Transporte stdio: o Claude Code abre este processo e conversa com ele pela entrada
// e saída padrão. REGRA DE OURO: nunca console.log aqui (o stdout é o cano do
// protocolo). Para depurar, console.error.

import { McpServer } from "@modelcontextprotocol/server";
import { StdioServerTransport } from "@modelcontextprotocol/server/stdio";
import {
  carregarCatalogo,
  esquemaEntrada,
  formatarSugestoes,
  sugerirProjetos,
} from "./ferramentas.mjs";

const server = new McpServer(
  { name: "meu-mcp-server", version: "0.2.0" },
  // Recusa argumentos com mais de 50 elementos antes mesmo de validar o schema.
  { maxToolInputElements: 50 },
);

// Erros de protocolo e de transporte (por exemplo, uma mensagem acima do limite de
// 10 MB do stdio) vão para o stderr em vez de sumirem.
server.server.onerror = (erro) => {
  console.error(`[meu-mcp-server] erro de protocolo/transporte: ${erro.message}`);
};

// Avisa o dono, uma vez por projeto, quando o catálogo tem projeto em quarentena.
// Vai para o stderr: o modelo não recebe isto.
const jaAvisados = new Set();
function avisarQuarentena(quarentena) {
  for (const { id, motivos } of quarentena) {
    if (jaAvisados.has(id)) continue;
    jaAvisados.add(id);
    console.error(`[catálogo] projeto ${id} em quarentena, não será sugerido: ${motivos.join("; ")}`);
  }
}

server.registerTool(
  "sugerir_projetos_iot",
  {
    title: "Sugerir projetos IoT para a lavra",
    description:
      "Sugere até 3 projetos de automação IoT (rega automática, sensores de humidade do solo, " +
      "bomba solar, monitor de tanque, estação meteorológica, alarme, armadilha de pragas, drone) " +
      "para uma lavra em Angola, a partir do perfil da lavra. Use quando um agricultor descrever " +
      "a lavra dele e perguntar que projeto de automação montar, que componentes comprar ou quanto " +
      "custa. Converta a descrição do agricultor nos campos abaixo; se faltar um dado obrigatório, " +
      "pergunte antes de chamar. Só lê o catálogo de projetos da app: não compra, não reserva, não " +
      "envia mensagens e não guarda dados do agricultor. Os preços são uma referência em USD dos " +
      "componentes eletrónicos, sem frete nem alfândega.",
    inputSchema: esquemaEntrada,
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  async (perfil) => {
    try {
      const { servidos, quarentena } = carregarCatalogo();
      avisarQuarentena(quarentena);
      const sugestoes = sugerirProjetos(perfil, servidos);
      return { content: [{ type: "text", text: formatarSugestoes(perfil, sugestoes) }] };
    } catch (erro) {
      // O detalhe vai para o stderr (o dono vê). O modelo recebe uma frase genérica,
      // sem caminho de arquivo nem stack.
      console.error("[sugerir_projetos_iot] erro ao ler o catálogo:", erro);
      return {
        content: [{ type: "text", text: "Não consegui ler o catálogo de projetos agora. Tente de novo mais tarde." }],
        isError: true,
      };
    }
  },
);

await server.connect(new StdioServerTransport());
console.error("meu-mcp-server no ar (stdio). Isto vai para o stderr, não para o cano.");
