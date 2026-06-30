
# Plano — Talent Analytics v2

Reorganização grande do app mantendo dados, identidade visual (navy/branco), importação, exportações e edição inline já existentes. Antes de codar, alinhar 4 pontos abaixo.

## Perguntas rápidas antes de começar
1. **Perfis de usuário**: posso usar os papéis `admin`, `editor`, `viewer` (substituindo o atual `editor` único)? O primeiro usuário vira `admin` automaticamente (como hoje vira editor).
2. **Atribuição de vagas a usuários**: o Editor enxerga *todas* as vagas ou só as vagas onde o `Responsável RH` bate com o nome dele? (Recomendo: todas — atribuição por responsável fica só como filtro, não como permissão, pra não travar operação.)
3. **Filtros por Responsável RH em Plano de Ação e Exportações**: confirmo que devem filtrar também o PPTX/Excel? (Vou assumir que sim.)
4. **Cargo / Responsável RH no cadastro de usuário**: posso amarrar o campo "Responsável RH" do usuário ao mesmo nome usado nas vagas (para futura atribuição automática)? Só metadado por enquanto, sem regra de permissão.

Se não responder, sigo com as suposições acima.

## Arquitetura

### Backend (migrações Supabase)
- **`app_role`**: adicionar valores `'admin'` e `'viewer'` ao enum existente (`'editor'` já existe).
- **`profiles`** (novo): `user_id (PK, FK auth.users)`, `nome`, `cargo`, `responsavel_rh`, `status ('ativo'|'inativo')`. RLS: leitura para autenticados; escrita só admin (via `has_role`).
- **`claim_admin()`** (nova RPC, security definer): se não existir admin, promove o chamador a admin. Mantém `claim_editor` por compat.
- **Funções admin** (`admin_set_role`, `admin_set_status`): security definer, só admin pode invocar — para gerenciar papéis e ativar/inativar usuários sem expor service role.
- **Gating de login**: trigger ou checagem no app que bloqueia usuário `inativo`.
- Habilitar Realtime em `profiles` e `user_roles`.

### Frontend — nova estrutura de rotas
Migrar pra sidebar com TanStack Router file-based:
```
/                      → redireciona a /executivo
/executivo             → Visão Executiva (header rico, KPIs, comparativo)
/vagas                 → Gestão de Vagas (tabela + filtros + busca)
/vagas/$id             → Detalhe individual da vaga
/plano-acao            → Plano de Ação
/importacao            → Importar planilha (com preview e validação)
/admin/usuarios        → Lista + cadastro/edição (só admin)
/admin/configuracoes   → Reset, dados gerais
/auth                  → login (já existe)
```
Tudo dentro de `_authenticated/`. Layout raiz com `SidebarProvider` (shadcn sidebar) + header fino com: filtro global de Responsável RH, modo Visualização/Edição, menu de usuário.

### Estado global
- **`useFilterStore`** (novo, zustand): `responsavelRH`, `modoEdicao (bool)`. Persistido em sessionStorage.
- **`useAuthStore`** estendido: `role: 'admin'|'editor'|'viewer'|null`, helpers `canEdit()`, `canAdmin()`.
- **`useVagasStore`**: sem mudança estrutural; adicionar selector `vagasFiltradas()` que aplica `responsavelRH`.

## Telas

### Visão Executiva (`/executivo`)
Header navy aproveitado: título, subtítulo dinâmico ("12 vagas — 3 críticas — filtro: João Silva"), data, responsável, resumo executivo editável. KPIs consolidados (Vagas analisadas, Críticas, Mapeados, Andamento, Descartados, Sem retorno, Conversão, Pretensão mediana) com cores semânticas. Quadro comparativo das vagas filtradas. Estado vazio elegante.

### Gestão de Vagas (`/vagas`)
- Toolbar: busca, filtros (Responsável RH, status, criticidade, risco, área, etapa), botão "+ Nova vaga".
- Tabela responsiva com colunas pedidas + ações (abrir, editar, excluir).
- Em telas menores: vira lista de cards.
- Botão "ir para detalhe" navega a `/vagas/$id`.

### Detalhe da Vaga (`/vagas/$id`)
Mantém o layout atual (header navy, KPIs, funil + motivos lado a lado, cenário, pontos de atenção, pretensão) reorganizado em seções claras. Adicionar blocos editáveis: Principais desafios, Impacto, Riscos, Próximos passos, Observações.

### Plano de Ação (`/plano-acao`)
Respeita filtro global.

### Admin → Usuários (`/admin/usuarios`)
- Lista com filtros (nome, e-mail, perfil, status) e badge do papel.
- Dialog "Novo usuário": nome, e-mail, cargo, responsável RH, perfil, status. Cria via `supabase.auth.admin.inviteUserByEmail` chamando uma server function admin (usa `supabaseAdmin` dentro do handler, gated por `has_role('admin')`).
- Editar usuário: muda perfil/status via RPCs `admin_set_role`/`admin_set_status`.
- Inativar = `status='inativo'` (bloqueia login no app + nada de hard delete).

### Modo Visualização / Edição
Toggle no header (só visível pra admin/editor). Quando OFF: `EditableField` renderiza como texto puro, lápis some, dialogs de edição bloqueados. Quando ON: campos ganham borda destacada, aparece barra fixa "Você está editando — alterações são salvas automaticamente". Viewer nunca vê o toggle.

### Filtro global Responsável RH
Dropdown fixo no header. Opções derivadas de `vagas[].cfg.responsavel` + "Todos" + "Responsável não informado". Aplica em todas as telas e nas exportações.

## Componentes novos
- `src/components/layout/AppSidebar.tsx`
- `src/components/layout/AppHeader.tsx` (filtro global + modo edição + user menu)
- `src/components/admin/UsersTable.tsx`, `UserDialog.tsx`
- `src/components/vagas/VagasTable.tsx`, `VagasFilters.tsx`
- `src/lib/filter-store.ts`, `src/lib/admin.functions.ts`, `src/lib/profiles-store.ts`
- Rotas: `_authenticated/route.tsx` (layout com sidebar), `executivo.tsx`, `vagas.index.tsx`, `vagas.$id.tsx`, `plano-acao.tsx`, `importacao.tsx`, `admin.usuarios.tsx`, `admin.configuracoes.tsx`

## Importação / Exportação
- Importação ganha tela própria com preview, validação de colunas obrigatórias, contagem de vagas, destaque de campos faltando, confirmação antes de aplicar.
- Exportações leem `vagasFiltradas()` em vez de `vagas` completas.

## Ordem de execução
1. Migração SQL (papéis, profiles, RPCs admin, realtime).
2. Auth store estendido + filter store + reorganização de rotas com sidebar.
3. Tela Gestão de Vagas + filtro global de Responsável RH (cobre o pedido mais urgente de escalabilidade).
4. Refatorar Visão Executiva (header rico) e Detalhe da Vaga (blocos novos).
5. Modo Visualização/Edição em todos os `EditableField`/`EditableCard`.
6. Admin → Usuários (server fn `admin_invite_user`, RPCs de role/status).
7. Tela de Importação revisada.
8. Exportações respeitando filtros.
9. Polimento responsivo + estados vazios.

## Riscos / notas
- Convidar usuário precisa de `supabaseAdmin` dentro de server function gated por `has_role('admin')` — sem expor service role no cliente.
- Adicionar valores ao enum `app_role` exige `ALTER TYPE ... ADD VALUE` em migração própria (não pode rodar dentro de transação multi-statement em alguns casos — vou separar em duas migrações se necessário).
- Mudar de abas para sidebar é mudança visual grande; mantenho identidade (navy, cantos arredondados, cards brancos).

Confirma as 4 perguntas no topo (ou diz "segue com as suposições") e eu começo pela migração + sidebar + filtro global.
