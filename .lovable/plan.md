## Parte 1 — Ajustes solicitados no site

Em cada aba de vaga (GG Financeiro, R&S Sênior, GG Abastecimento), no componente `VagaDetail`:

- **Remover** o bloco "Impacto para o negócio".
- **Remover** o bloco "Cenário" duplicado (manter apenas um campo **"Cenário atual"** editável, que substitui o texto longo do antigo `resumo`).
- **Remover** o gráfico/seção "Distribuição por status".

Resultado: cada vaga passa a ter um único campo de texto editável "Cenário atual" + funil + motivos de descarte + pontos de atenção + próximos passos + (se houver) pretensão x budget.

Arquivos afetados:
- `src/components/dashboard/VagaDetail.tsx` (remover seções)
- `src/routes/index.tsx` (limpar campos `impacto` e `resumo` das constantes `CFG_FIN`, `CFG_RS`, `CFG_AB`, mantendo `cenario`)

---

## Parte 2 — Integração com planilha de mapeamento

Hoje os dados estão fixos em `src/lib/vagas-data.ts`. Para que novas vagas/candidatos entrem automaticamente, há dois caminhos. Recomendo o **A** (site) por ser o mais próximo do que você já tem.

### Opção A — Site lê uma planilha viva (recomendado)

Três sub-opções, da mais simples para a mais robusta:

**A1. Upload manual de Excel no próprio dashboard** *(sem backend, mais simples)*
- Botão "Importar planilha" no topo do site.
- Usa a lib `xlsx` (SheetJS) para ler `.xlsx` direto no navegador.
- O arquivo é parseado em memória e popula o dashboard; opcionalmente salvo no `localStorage` para persistir entre sessões.
- Vantagem: zero infraestrutura, você arrasta a planilha atualizada quando quiser.
- Limite: cada usuário precisa subir o arquivo; não é multi-usuário.

**A2. Google Sheets como fonte de verdade** *(colaborativo)*
- Você mantém a planilha no Google Sheets com colunas padronizadas (Vaga, Candidato, Status, Pretensão, Motivo de descarte, etc.).
- O site lê via Google Sheets API a cada carregamento.
- Vantagem: várias pessoas editam a planilha, dashboard sempre atualizado.
- Requer: conectar o Google Sheets (connector) + uma server function que baixa as linhas.

**A3. Banco de dados (Lovable Cloud) + tela de cadastro** *(mais escalável)*
- Tabelas `vagas` e `candidatos` no Lovable Cloud.
- Telas internas para cadastrar/editar vagas e candidatos (ou importar a planilha uma vez).
- Vantagem: histórico, autenticação, múltiplos usuários, edição inline persistente.
- Mais trabalho de implementação.

Em qualquer das três, é preciso fixar um **schema de colunas** da planilha (ex.: `vaga`, `area`, `nome`, `status`, `pretensao`, `motivo_descarte`, `observacoes`) — assim o parser sabe como mapear cada linha. Toda a lógica de funil, KPIs e gráficos continua igual; só muda a fonte dos dados.

### Opção B — PowerPoint regenerado a partir da planilha

O PowerPoint atual foi gerado por script (`/tmp/gen-pptx.mjs`) a partir dos dados em código. Para integrar com planilha:

**B1. Botão "Exportar PowerPoint" no site** *(recomendado se for por A1/A2/A3)*
- Adicionamos no dashboard um botão que gera o `.pptx` no navegador (via `pptxgenjs`) usando os dados já carregados.
- Você atualiza a planilha → o site recarrega → clica "Exportar PowerPoint" → baixa o `.pptx` atualizado.
- Mantém tudo editável no PowerPoint depois.

**B2. Script offline (sem site)**
- Você me envia a planilha atualizada no chat e eu regenero o `.pptx`.
- Simples, mas manual e dependente de me chamar a cada atualização.

**B3. PowerPoint lendo a planilha diretamente**
- Tecnicamente possível com Power Query dentro do próprio PowerPoint/Excel vinculado, mas frágil e não recomendo — perde o design editável que entregamos.

---

## Minha recomendação

1. **Agora**: aplicar os ajustes da Parte 1 (remover impacto, unificar cenário, remover distribuição por status).
2. **Em seguida**: implementar **A1 (upload de Excel no site)** + **B1 (botão exportar PowerPoint)**. Cobre 90% do caso de uso, sem depender de backend nem de conexões externas, e te dá autonomia total para atualizar vagas.
3. Se depois quiser colaboração ao vivo, migramos para **A2 (Google Sheets)** ou **A3 (Lovable Cloud)**.

---

## Perguntas antes de eu implementar

1. Confirma os ajustes da Parte 1 como descritos?
2. Para a integração, seguimos com **A1 + B1** (upload de Excel + exportar PPTX no próprio site)? Ou prefere Google Sheets / banco de dados?
3. Se for A1, você consegue me enviar uma planilha-exemplo (mesmo a atual) para eu fixar o **schema de colunas** que o site vai esperar?
