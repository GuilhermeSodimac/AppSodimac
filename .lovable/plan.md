# Evolução Incremental — Plano de Implementação

## Análise de impacto (resumo)

O sistema atual usa: `vagas` (jsonb `candidatos`, `cfg`, `overrides`), `profiles`, `user_roles`, `textos`, com Zustand stores (`vagas-store`, `filter-store`, `lists-store`, `profiles-store`, `auth-store`) e RLS baseada em `responsavel_user_id`. Toda a UI opera sobre esses stores e sobre `classifyStatus` centralizado em `vagas-data.ts`.

Para **não quebrar nada**, a estratégia é **aditiva**:

- **Zero alterações destrutivas** em `vagas`, `profiles`, `user_roles`, `textos`, `candidatos` (jsonb).
- Novos campos da vaga entram como colunas **nullable** em `vagas` (defaults seguros) + espelho em `cfg` para retrocompatibilidade dos componentes atuais que leem `cfg.*`.
- Novos recursos (Mapeamento Geral, Kanban, Histórico, Auditoria, Múltiplos responsáveis, Ações em massa) entram em **novas tabelas** e **novas rotas** — nenhuma tela existente é reorganizada.
- Permissões: nova tabela `vaga_access` (aditiva) com política **OR** com a regra atual (`responsavel_user_id = auth.uid()`), então quem hoje vê continua vendo.
- `classifyStatus`, `STATUS_COR`, exportações PPTX/XLSX, filtros globais e Modo Edição permanecem intactos.

Riscos identificados e mitigação:
- Volume grande de candidatos em `Mapeamento Geral` → paginação client-side + índice virtual (react-window opcional em fase 2), busca por texto normalizada.
- Realtime nas `vagas` já existe implicitamente via reload; adicionar `channel` Supabase apenas na aba Mapeamento (subscribe only), sem tocar nos stores atuais.
- Kanban DnD altera `status` da vaga — mesma coluna nova, sem afetar `candidatos[].status`.

## Fases

### Fase 1 — Base de dados aditiva (1 migração)

Novas colunas em `public.vagas` (todas nullable, defaults seguros):
- `status_vaga text default 'Em prospecção'`
- `data_abertura date`, `data_prevista_shortlist date`, `data_envio_shortlist date`, `data_fechamento date`
- `motivo_fechamento text`
- `favorita boolean default false`, `pinned boolean default false`
- `visibilidade text default 'responsaveis'` (`somente_eu` | `responsaveis` | `todos`)

Novas tabelas:
- `vaga_access(vaga_id, user_id, papel)` — papel: `principal | secundario | acesso`. RLS: admin/editor total; recrutador lê onde `user_id = auth.uid()`.
- `vaga_historico(id, vaga_id, user_id, tipo, descricao, payload jsonb, created_at)` — append-only.
- `auditoria(id, user_id, acao, entidade, entidade_id, payload jsonb, created_at)` — admin-only read.
- `saved_filters(id, user_id, escopo, nome, payload jsonb)` — por usuário.

Política de leitura de `vagas` estendida (OR):
```
private.is_role('admin'|'editor'|'viewer')
OR (recrutador AND responsavel_user_id = auth.uid())
OR (recrutador AND EXISTS vaga_access WHERE user_id=auth.uid())
OR visibilidade = 'todos'
```
Idem para escrita (admin/editor OR responsável principal OR `vaga_access.papel in ('principal','secundario')`).

### Fase 2 — Nova aba "Mapeamento" (consolidado)

Rota `/mapeamento` + item na sidebar. Componente `MapeamentoGeral.tsx`:
- Achata `vagas[].candidatos[]` em uma linha por candidato com `vaga_id`, `vaga_nome`, `responsavel`.
- Colunas: Nome, Vaga, Responsável, Etapa, Status, Data inclusão, Origem, Observações, Última atualização.
- Filtros: Vaga (multi), Responsável, Etapa, Status, Data (range), Busca por nome (debounced).
- Realtime: `supabase.channel('vagas-consolidado').on('postgres_changes', {table:'vagas'}, ...)` só nesta tela.
- Paginação client-side (50/pg) + virtualização se >2k.

### Fase 3 — Cadastro & Ações em massa

- Botão **+ Novo candidato** (dialog) com select de vaga limitado a `vagas` visíveis + campos padrão.
- Botão **Importar** — reaproveita `parseXlsxFile` com fluxo de prévia atual, mas exigindo `vaga_id` (dropdown).
- Seleção múltipla (checkbox por linha + "selecionar todos filtrados") → barra fixa inferior com: Mover etapa, Alterar status, Vincular a vaga, Excluir, Exportar CSV/XLSX, Enviar para vaga.
- Toda ação grava linha em `auditoria` + `vaga_historico`.

### Fase 4 — Gestão de Vagas: toggle Cards ⇄ Tabela + novos campos

- Toggle `ToggleGroup` (Cards / Tabela) na barra superior, preferência em `localStorage:gestao_view`.
- `VagasTable.tsx` já existe → reutilizar, adicionando colunas novas.
- `NovaVagaDialog.tsx` e `EditableCard.tsx` ganham os novos campos (datas, status_vaga, motivo_fechamento).
- Campos calculados (funções puras em `vagas-data.ts`): `tempoEmAberto`, `diasParaShortlist`, `slaFarol` → `verde | amarelo | vermelho`.
- Badge de farol discreto nos cards e na tabela.

### Fase 5 — Kanban de vagas

Rota `/kanban`, colunas fixas: Em prospecção → Mapeamento → Entrevista RH → Entrevista Gestor → Shortlist enviada → Processo final → Finalizada. Drag-and-drop com `@dnd-kit/core` (a instalar). Ao soltar, atualiza `status_vaga` + registra `vaga_historico`. Congelada/Cancelada/Contratada aparecem em coluna lateral "Fora do fluxo".

### Fase 6 — Encerramento, Histórico e Auditoria

- Ação **Fechar vaga** no card/detalhe → dialog com opção (Finalizada/Congelada/Cancelada) + motivo → escreve `status_vaga`, `data_fechamento`, `motivo_fechamento`, `vaga_historico`, `auditoria`.
- Aba **Histórico** no detalhe da vaga (`VagaDetail.tsx`) — timeline read-only.
- Aba **Auditoria** em Admin — filtrável por usuário/ação/data.

### Fase 7 — Dashboard executivo (aditivo)

Em `Consolidado.tsx` (Gestão de Vagas), adicionar seção "Indicadores de SLA e Pipeline":
- Contadores por `status_vaga`, vagas em atraso (farol vermelho).
- Tempo médio para shortlist (`avg(data_envio - data_abertura)`), tempo médio de fechamento, candidatos/vaga, conversão etapa a etapa.
- Nada é removido — seção nova abaixo das existentes.

### Fase 8 — Extras de baixo risco

- Favoritar / Fixar (usa `favorita`/`pinned`) — ordenação client-side.
- Filtros salvos (`saved_filters`).
- Exportação CSV do Mapeamento Geral.
- Comentários por vaga (nova tabela `vaga_comentarios` — opcional, se houver tempo).
- Pesquisa global (Cmd+K) — client-side sobre stores.

Notificações, upload de documentos e SLA por recrutador ficam **fora deste ciclo** (exigem storage/edge functions — proposta separada) para preservar estabilidade.

## Detalhes técnicos

- Stack: TanStack Start + Supabase + Zustand + shadcn (mantido).
- Novas libs: `@dnd-kit/core`, `@dnd-kit/sortable` (Kanban); nada mais.
- Nenhum arquivo em `src/integrations/supabase/*` será tocado.
- `vagas-store.ts` ganha helpers `updateVagaStatus`, `logHistorico`, `logAuditoria` — **sem** alterar assinaturas atuais.
- Migrações separadas por fase para revisão incremental.

## Ordem de entrega sugerida

1. Migração Fase 1 (schema aditivo + RLS OR).
2. Fase 4 (novos campos + toggle Cards/Tabela) — baixo risco, alto valor.
3. Fase 2 (Mapeamento Geral) + Fase 3 (cadastro/ações em massa).
4. Fase 6 (encerramento + histórico + auditoria).
5. Fase 5 (Kanban).
6. Fase 7 (dashboard aditivo).
7. Fase 8 (extras).

Confirma para eu começar pela **Fase 1 (migração)**?
