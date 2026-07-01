
# Parâmetros do Sistema — Central de Configuração

A especificação cobre 24 blocos. Fazer tudo em uma única entrega gera um PR gigante, difícil de testar e propenso a regressão nos dashboards que já funcionam. Proponho **entregar em 3 fases**, cada uma testável de ponta a ponta. Você aprova a Fase 1 e eu já começo; as fases 2 e 3 seguem em turnos seguintes.

---

## Arquitetura comum (vale para as 3 fases)

- Nova tabela `app_settings` no backend, chave/valor JSONB, versionada, com RLS: leitura para autenticados, escrita apenas para Admin.
- Store `useSettingsStore` no front, carrega uma vez, subscreve Realtime → qualquer alteração de Admin reflete em todos os usuários abertos.
- Substituir a função `classifyStatus` fixa por um **resolver** que lê o mapa parametrizado (`statusName → categoria`), com fallback para as regras atuais quando o status não estiver cadastrado (compatibilidade retroativa — nenhum dado se perde).
- Cores das categorias viram tokens semânticos (`--status-ativo`, `--status-sem-retorno`, `--status-descartado`, `--status-contratado`, `--status-neutro`) — badges, funis e gráficos passam a ler daí.
- Nova rota `/parametros` (só Admin), com layout em abas laterais estilo consultoria (Marinho/Cinza/Branco), consistente com o resto do sistema.

---

## Fase 1 — Núcleo (o que você mais pediu)

Objetivo: **Admin define como cada status é contabilizado**, e todos os KPIs recalculam automaticamente.

1. Backend: tabela `app_settings` + seed com os status atuais mapeados nas 5 categorias (Ativo, Sem Retorno, Descartado, Contratado, Não Contabilizar).
2. Tela **Parâmetros do Sistema** com as 3 primeiras abas:
   - **Classificação dos Status** — tabela editável (nome, categoria, cor, ordem, ativo/inativo, nº de candidatos usando, ações). Adicionar / editar / inativar / excluir (bloqueado se em uso, com confirmação forte).
   - **Motivos de Descarte** — CRUD equivalente. Mantém a regra estrita de "Não informou motivo" (Status ∈ {Sem interesse, Declinou} **e** motivo vazio/—).
   - **Pendências de Parametrização** — lista status/motivos vistos na base mas ainda não cadastrados, com botão "Classificar agora".
3. Refactor de `classifyStatus`, `STATUS_COR`, `MOTIVO_COR` para consumirem o store parametrizado.
4. Impacto propagado automaticamente em: cards de vaga, funil, KPIs consolidados, VagaDetail, VagasTable, Base de Mapeamento, exportações PPTX/Excel.
5. Ao importar planilha com status novo: modal "Novo status identificado — classificar como…" (Admin classifica na hora; Recrutador cria como pendente).

**Testes cobertos nesta fase:** 1, 2, 3, 4, 5, 6, 9, 10 da sua lista.

---

## Fase 2 — Taxonomias da vaga

Abas adicionais (mesmo padrão CRUD + cor + ordem + ativo/inativo + bloqueio de exclusão em uso):

- **Criticidade da Vaga**
- **Risco da Vaga**
- **Áreas / Departamentos**
- **Modelo de Trabalho**
- **Localidades**

Todos alimentando dropdowns e filtros da Gestão de Vagas, cadastro/edição, e exportações. Cores viram tokens semânticos.

---

## Fase 3 — Importação, Exibição e Exportação

- **Mapeamento de Colunas da Planilha** — sinônimos configuráveis por campo (Nome, WhatsApp, LinkedIn, Pretensão, Observações…). O parser de import lê essa config.
- **Regras de Duplicidade** — checkboxes de critérios ativos (e-mail, WhatsApp, LinkedIn, nome+empresa, nome+vaga) + ação padrão (atualizar / manter os dois / ignorar).
- **Exibição da Gestão de Vagas** — toggles (cards vs tabela, itens por página, mostrar/ocultar Pretensão Mediana, Cenário Atual, Pontos Críticos, funil, densidade do card).
- **Exportações** — defaults (apenas filtradas, incluir/excluir seções no PPTX e Excel, ordem de colunas).

**Testes cobertos:** 7, 8 da sua lista.

---

## Detalhes técnicos (para referência)

```text
src/
├── routes/_authenticated/parametros.tsx           (nova rota, gate Admin)
├── components/parametros/
│   ├── ParametrosLayout.tsx                       (abas laterais)
│   ├── StatusConfig.tsx                           (Fase 1)
│   ├── MotivosConfig.tsx                          (Fase 1)
│   ├── PendenciasConfig.tsx                       (Fase 1)
│   ├── CriticidadeConfig.tsx / RiscoConfig.tsx    (Fase 2)
│   ├── AreasConfig.tsx / LocalidadesConfig.tsx    (Fase 2)
│   ├── ModeloTrabalhoConfig.tsx                   (Fase 2)
│   ├── ImportacaoConfig.tsx                       (Fase 3)
│   ├── DuplicidadesConfig.tsx                     (Fase 3)
│   ├── ExibicaoConfig.tsx                         (Fase 3)
│   └── ExportacaoConfig.tsx                       (Fase 3)
├── lib/settings-store.ts                          (Zustand + Realtime)
└── lib/vagas-data.ts                              (classifyStatus consome store)

DB: app_settings(key text PK, value jsonb, updated_at, updated_by)
    + RLS admin-write / authenticated-read + GRANTs.
```

Fallback: enquanto a config estiver vazia, o sistema mantém as regras atuais — zero regressão no dia da entrega.

---

## Pergunta antes de começar

Confirma que posso **iniciar pela Fase 1** agora? Ela já entrega o principal objetivo declarado (parametrizar a contagem de cada status e recalcular tudo). Fase 2 e 3 seguem em turnos seguintes com o mesmo padrão visual e de permissões.
