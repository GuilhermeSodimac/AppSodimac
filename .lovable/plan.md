
## Objetivo

Introduzir o perfil **Recrutador**, transformar o campo **Responsável RH** em vínculo real com um usuário, permitir que o Admin **gerencie perfil e senha** dos usuários, e reforçar a segurança para que Recrutadores só enxerguem/editem as vagas atribuídas a eles — inclusive no banco (RLS), não só na tela.

---

## 1. Banco de dados (migrations)

**Enum de papéis**
- Adicionar `'recrutador'` ao enum `app_role` (já existe admin/editor/viewer).

**Tabela `vagas`**
- Nova coluna `responsavel_user_id uuid` (FK lógica para `profiles.user_id`, nullable).
- Manter `cfg->>responsavel` como texto legível (nome exibido); a fonte de verdade para permissão passa a ser `responsavel_user_id`.
- Migration de dados: para cada vaga existente, tentar casar `cfg->>responsavel` com `profiles.nome` (case-insensitive) e preencher `responsavel_user_id`. Sem match → fica NULL e aparece como "Responsável não vinculado".

**Funções SECURITY DEFINER (novas/atualizadas)**
- `has_role` já existe.
- `is_admin()` / `is_recruiter()` helpers.
- `can_access_vaga(_vaga_id text)` → admin/editor liberado; recrutador só se `responsavel_user_id = auth.uid()`; viewer só leitura conforme política.
- `admin_set_role`: atualizar para aceitar `'recrutador'` e parar de auto-inserir role `editor` para admin (mantém só o role escolhido — evita confusão que hoje deixa o "admin" também com editor).
- `admin_upsert_profile`: passa a aceitar `_role app_role` e grava atomicamente em `user_roles` (isso corrige o bug de "perfil não salva no modal").
- `admin_set_password(_target uuid, _new_password text)` — usa `auth.admin` via extension `pgcrypto`/`supabase_functions` NÃO é possível direto no SQL público; **na verdade** essa operação exige service role. Portanto vamos expor via **server function** `adminSetPassword` que usa `supabaseAdmin.auth.admin.updateUserById`. Idem `adminCreateUser` (cria auth user + profile + role em uma chamada).

**RLS reforçado em `vagas`**
- SELECT: admin/editor = todas; recrutador = somente onde `responsavel_user_id = auth.uid()`; viewer = todas (leitura) — configurável, por padrão todas.
- UPDATE/DELETE: admin/editor = todas; recrutador = somente as suas; viewer = nenhuma.
- INSERT: admin/editor; recrutador só se `responsavel_user_id = auth.uid()`.

**RLS em `textos`**
- SELECT autenticados; UPDATE só admin/editor (recrutador não altera textos globais).

---

## 2. Server functions novas (`src/lib/admin.functions.ts`)

Protegidas por `requireSupabaseAuth` + checagem `has_role('admin')`:

- `adminCreateUser({ email, password, nome, cargo, responsavelRh, role, status })` → cria em `auth.users`, cria profile, define role.
- `adminUpdateUserPassword({ userId, newPassword })`.
- `adminDeleteUser({ userId })` (opcional; hoje não existe).

Registrar bearer middleware já está OK (`attachSupabaseAuth`).

---

## 3. Frontend — Perfis e permissões

**`auth-store.ts`**
- Adicionar `role: 'recrutador'` ao union `Role`.
- Novos flags: `isRecruiter`, `canEditVaga(vaga)`, `canSeeVaga(vaga)`.

**`filter-store.ts` / listas**
- `listaResponsaveis` passa a vir dos **profiles ativos** (não do texto das vagas).
- Filtro global de Responsável RH:
  - Admin/editor: pode escolher qualquer um ou "Todos".
  - Recrutador: filtro **travado** no próprio user e oculto.

**`vagas-store.ts`**
- `Vaga` ganha `responsavelUserId?: string`.
- Getter derivado `vagasVisiveis` que já aplica o filtro por permissão (a RLS já filtra também no servidor, mas isso mantém a UI consistente antes do fetch retornar).

---

## 4. Frontend — Responsável RH como dropdown

Substituir os inputs de texto de "Responsável RH" por um `<Select>` populado com profiles ativos (nome, com o role como legenda) em:
- Cabeçalho / edição da vaga (`VagaDetail.tsx`)
- `NovaVagaDialog.tsx`
- `VagasTable.tsx` (coluna editável)
- Filtro global (`GlobalFilters.tsx`)
- Importação: quando o parser vir a coluna Responsável, tenta match por nome/email. Não achou → item entra numa lista "Responsáveis não vinculados" mostrada no `ImportacaoPage.tsx` com botão para vincular a um usuário existente antes de confirmar.

Persistência: sempre grava `responsavel_user_id` + snapshot do nome em `cfg.responsavel` (para exportações e legibilidade histórica).

---

## 5. Correção do modal de Admin (`AdminUsers.tsx`)

Reescrever o `UserDialog`:
- Campo **Perfil de acesso** (select: Administrador, Editor, Recrutador, Visualizador) — hoje está faltando, esse é o bug principal.
- Campos **Senha inicial / Confirmar** (só na criação; obrigatórios).
- Na edição: campos **Nova senha / Confirmar** (opcionais); se vazios, mantém a senha.
- Botão "Alterar senha" separado na linha da tabela também.
- Ao salvar, chama server functions:
  - Criar: `adminCreateUser` (cria auth + profile + role em uma transação lógica).
  - Editar: `admin_upsert_profile` (agora aceita role) + `adminUpdateUserPassword` se preenchido.
- Toast: "Perfil atualizado com sucesso" / "Senha atualizada com sucesso".

Também remover o hack atual de pedir "User ID (UUID)" na criação — o admin agora cria de fato o usuário.

---

## 6. Dashboards e exportações

- `Consolidado.tsx`, `PlanoAcao.tsx`, `VagasTable.tsx`, `BaseMapeamento.tsx`, `pptx-export.ts`, `xlsx-utils` (export) já recebem `vagasFiltradas`; passar a alimentar essa lista a partir de `vagasVisiveis` (aplica permissão + filtro RH).
- Rota `/vaga/:id` (view atual): se recrutador tentar abrir vaga que não é dele, mostra tela "Você não tem acesso a esta vaga".

---

## 7. Testes manuais que vou rodar

Os 9 cenários que você listou (alterar perfil, criar/alterar senha, recrutador vê só suas vagas, mudança de responsável não zera KPIs, importação com match automático de responsável etc.).

---

## Detalhes técnicos (para referência)

- Enum ALTER: `ALTER TYPE app_role ADD VALUE 'recrutador'` (em migration própria — Postgres exige commit antes de usar o valor novo).
- Senha: usada via `supabaseAdmin.auth.admin.createUser({ email, password, email_confirm: true })` e `updateUserById(id, { password })`.
- RLS recrutador: `USING (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'editor') OR responsavel_user_id = auth.uid())`.
- Mantemos backwards-compat: se `responsavel_user_id` é NULL, apenas admin/editor veem/editam — recrutadores não são "donos" implícitos por nome.

---

## Confirmações rápidas antes de eu começar

1. **Editor** deve continuar vendo/editando **todas** as vagas (comportamento atual) ou você quer que também fique restrito ao Responsável RH dele? *Default proposto: continua vendo todas.*
2. **Visualizador** deve ver **todas** as vagas (leitura) ou **só as vagas do responsável RH escolhido em `profiles.responsavel_rh`**? *Default proposto: vê todas em leitura.*
3. Confirma que ao **criar usuário** a senha inicial é sempre definida pelo Admin (sem envio de e-mail de convite)?

Se você responder "manda ver" eu sigo com os defaults acima.
