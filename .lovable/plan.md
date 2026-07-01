# Plano — Base de Mapeamento por Vaga

Evoluir o site para que a **tabela de candidatos seja a fonte da verdade** dos indicadores. Toda importação, edição manual e cadastro alimenta essa base; dashboards da vaga e consolidado recalculam automaticamente.

## Arquitetura de dados

Hoje `vagas.candidatos` já é `jsonb`. Vamos formalizar o schema do candidato e adicionar histórico.

**Candidato (dentro de `vagas.candidatos[]`)**
- `id` (uuid), `nome`, `cargo_atual`, `empresa_atual`, `linkedin`, `telefone`, `email`, `cidade_uf`
- `pretensao_salarial` (number|null), `status`, `etapa`, `interesse`, `senioridade`, `fit_tecnico`, `fit_cultural`
- `responsavel_rh`, `fonte`, `motivo_descarte`, `observacoes`, `proxima_acao`
- `data_abordagem`, `data_ultimo_retorno`, `data_proxima_acao`
- `extras` (Record<string,string> — colunas da planilha que não batem no schema padrão)
- `historico` (array de `{ ts, user_email, campo, de, para }`)

**Migração**: adicionar coluna `colunas_extras text[]` em `vagas` (para saber a ordem das colunas customizadas por vaga). Sem novas tabelas — mantém tudo em `vagas` para preservar Realtime já ativo.

## Camada de dados (`src/lib/`)

- `candidato-schema.ts`: tipos + normalização + `mergeCandidato()` + `detectDuplicate()` (email/telefone/linkedin/nome+empresa).
- `vagas-store.ts`: adicionar `addCandidato`, `updateCandidato(vagaId, candId, patch, userEmail)` (grava histórico automático), `removeCandidato`, `importCandidatosForVaga(vagaId, rows, strategy)`.
- `vagas-data.ts`: recalcular KPIs/funil a partir do novo schema (status/etapa normalizados). Consolidado e VagaDetail passam a consumir sempre a base atual — como já usam o store com Realtime, atualização é automática.
- `xlsx-utils.ts`: parser mais tolerante — mapear cabeçalhos por sinônimos (Nome/Candidato, Empresa/Empresa Atual, etc.), colunas desconhecidas viram `extras`. Modo "importar para vaga X" (ignora coluna de vaga). Preview retorna `{novos, atualizados, duplicados, incompletos}` conforme estratégia escolhida.

## UI

**Nova seção `BaseMapeamento` em cada vaga** (`src/components/dashboard/BaseMapeamento.tsx`):
- Tabela editável (edit-in-cell) com cabeçalho fixo, paginação, ordenação, busca.
- Filtros no topo: status, etapa, interesse, empresa, cidade/UF, responsável RH, faixa salarial, data.
- Tags coloridas para status/etapa conforme paleta pedida.
- Botões: **+ Adicionar candidato**, **Importar p/ esta vaga**, **Exportar base** (respeita filtros).
- Dropdowns para status/etapa/interesse/motivo_descarte.
- Detecção de duplicados no add/import → modal "Manter / Atualizar / Ignorar".

**Painel lateral do candidato** (`CandidatoDrawer.tsx`) usando `Sheet`:
- Todos os campos editáveis, aba "Histórico" com timeline das alterações.

**Reorganização da página da vaga** (`VagaDetail.tsx`) com abas: `Resumo | Funil | Base de Mapeamento | Plano de Ação | Histórico`.

**Importação global** (`ImportacaoPage.tsx`): novo modal pergunta "Substituir tudo / Atualizar existentes / Adicionar apenas novos / Cancelar" + preview enriquecido (vagas, candidatos, novos, duplicados, incompletos).

**Permissões**: reaproveitar `useAuth` + `modoEdicao`. Visualizador vê tabela read-only; Editor edita; Admin também exclui e restaura.

## Realtime & consolidação
Já temos Realtime em `vagas`. Como candidatos moram em `vagas.candidatos`, qualquer update dispara re-render no Consolidado, VagasTable e cards. Nenhum trabalho extra de sync.

## Exportações
- **Excel da vaga**: aba única com todas as colunas (padrão + extras) respeitando filtro.
- **Excel geral**: abas `Vagas`, `Candidatos` (achatado, com coluna vaga), `PlanoAcao`, `Consolidado`.
- **PowerPoint**: continua chamando `vagas-data` — já reflete a base atual.

## Entregáveis
1. Migração adicionando `colunas_extras`.
2. Novos arquivos: `candidato-schema.ts`, `BaseMapeamento.tsx`, `CandidatoDrawer.tsx`, `NovoCandidatoDialog.tsx`, `ImportEstrategiaDialog.tsx`.
3. Refactor: `vagas-store.ts`, `vagas-data.ts`, `xlsx-utils.ts`, `VagaDetail.tsx`, `ImportacaoPage.tsx`, `pptx-export.ts`.
4. Sem remoção de funcionalidades existentes.

## Riscos / decisões
- **JSON vs tabela SQL**: mantendo `jsonb` para não quebrar Realtime e código atual. Se a base crescer >5k candidatos/vaga, migramos depois para tabela `candidatos` própria.
- **Histórico**: guardado dentro do próprio candidato (últimas 50 entradas) — simples e sem tabela nova.

Confirma para eu implementar? Se quiser priorizar uma parte (ex.: só tabela + edição, deixando histórico/duplicados para depois), me diga.
