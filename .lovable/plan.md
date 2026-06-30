
## Resposta rápida à sua dúvida

Sim, exatamente isso. A ideia é ter no topo do dashboard um botão **"Importar planilha"**. Você arrasta um arquivo `.xlsx` no formato padrão e o site:

1. Lê a planilha direto no navegador (sem backend, sem upload pra lugar nenhum).
2. Identifica cada vaga presente na planilha (por uma coluna `Vaga`).
3. Cria automaticamente uma aba/sessão pra cada vaga, com o mesmo layout (KPIs, funil, motivos, pretensão).
4. Salva tudo no `localStorage` do seu navegador, então fica persistido entre visitas até você importar uma nova planilha ou apagar.

Você também poderá criar uma vaga **manualmente**, respondendo um formulário no próprio site (sem precisar de planilha), caso queira adicionar uma vaga avulsa.

---

## O que vai ser feito

### 1. Ajustes pontuais no layout atual
- **Remover** a tabela "Próximos passos" de cada vaga (em `VagaDetail.tsx`).
- **Funil + Principais motivos lado a lado**: hoje já estão em grid `lg:col-span-3 / col-span-2`. Vou ajustar para ficarem **lado a lado a partir de telas médias (`md:`)** com proporção mais equilibrada (1:1), e garantir que no mobile empilhem.

### 2. Edição livre de TODO texto do site
Hoje só alguns campos usam `EditableField`. Vou estender pra que **todo** texto visível seja editável inline (clicar → editar → salvar):
- Títulos das abas (nomes das vagas)
- Cabeçalho da vaga (nome, área, senioridade, badges)
- Metadados (solicitante, responsável, modelo, localidade, prazo, próximo passo)
- Cenário atual, pontos de atenção
- Textos da Visão Executiva e do Plano de Ação consolidado
- Rótulos dos KPIs (opcional — confirmar)

Todas as edições ficam salvas no `localStorage` (mesma store dos dados importados).

### 3. Vagas dinâmicas (adicionar / remover sessões)
Hoje as 3 vagas estão fixas em `src/routes/index.tsx` (`CFG_FIN`, `CFG_RS`, `CFG_AB`) e em `src/lib/vagas-data.ts`. Vou refatorar para um **store único** (Zustand + persist no localStorage) com a forma:

```
vagas: [
  { id, nome, area, senioridade, cfg: {...}, candidatos: [...] }
]
```

A barra de navegação passa a ser gerada a partir desse array. Adicionar/remover vaga = adicionar/remover item.

### 4. Duas formas de adicionar uma nova vaga

**A) Upload de planilha** (botão "Importar planilha")
- Lib `xlsx` (SheetJS), parse no navegador.
- Schema esperado (uma linha por candidato):

| Coluna | Obrigatório | Exemplo |
|---|---|---|
| `Vaga` | sim | GG Financeiro |
| `Area` | não | Financeiro |
| `Senioridade` | não | Gerência Geral |
| `Candidato` | sim | Nome |
| `Status` | sim | Entrevista RH / Agendar com RH / Sem retorno / Reprovado / ... |
| `Motivo` | não | Pretensão acima do teto |
| `Pretensao` | não | 18000 |
| `Observacoes` | não | livre |

- Comportamento: se a `Vaga` já existir no store, **atualiza** os candidatos; se for nova, **cria** uma nova aba com layout padrão e textos placeholder editáveis.
- Vou disponibilizar um botão **"Baixar modelo de planilha"** que gera um `.xlsx` em branco com esses headers, pra você ter o template oficial.

**B) Formulário "Nova vaga"** (botão "+ Adicionar vaga")
- Modal com perguntas: nome da vaga, área, senioridade, solicitante, responsável, modelo, localidade, prazo, cenário atual, pontos de atenção (lista), criticidade, risco.
- Sem candidatos no início — você pode subir uma planilha depois só pra essa vaga, ou os KPIs ficam zerados até ter dados.

### 5. Botão "Exportar PowerPoint"
Já que tudo vira dinâmico, adiciono no topo um botão que gera o `.pptx` na hora com `pptxgenjs`, refletindo o estado atual (vagas importadas + edições). Mantém a mesma identidade visual do PPT que já entreguei.

### 6. Botões de manutenção
- **Limpar tudo** (volta ao estado inicial)
- **Exportar dados** (baixa um JSON com o estado, pra backup)
- **Importar dados** (sobe o JSON de volta)

---

## Onde mexo

- `src/lib/vagas-store.ts` (novo) — Zustand store com persist.
- `src/lib/xlsx-parser.ts` (novo) — parser da planilha + gerador de modelo.
- `src/lib/pptx-export.ts` (novo) — geração do PPT no navegador.
- `src/components/dashboard/Toolbar.tsx` (novo) — botões topo (Importar / Nova vaga / Exportar PPT / Modelo / Limpar).
- `src/components/dashboard/NovaVagaDialog.tsx` (novo) — formulário.
- `src/components/dashboard/VagaDetail.tsx` — remover "Próximos passos", funil+motivos lado a lado, ler do store, textos 100% editáveis.
- `src/components/dashboard/Consolidado.tsx` e `PlanoAcao.tsx` — ler do store, textos editáveis.
- `src/routes/index.tsx` — abas geradas dinamicamente, mover constantes pro seed inicial do store.
- `src/lib/vagas-data.ts` — mantido só com tipos e helpers de cálculo; dados viram seed.
- `package.json` — adicionar `xlsx`, `zustand`, `pptxgenjs`.

---

## Confirmações antes de implementar

1. Confirma o **schema da planilha** acima (1 linha por candidato, colunas listadas)? Se você já tem um formato fixo diferente, me passa um exemplo (mesmo só os headers) que eu adapto o parser pra ele.
2. Pra "adicionar vaga via formulário", os campos que listei (nome, área, senioridade, solicitante, responsável, modelo, localidade, prazo, cenário, pontos de atenção, criticidade, risco) cobrem o que você precisa, ou quer adicionar/remover algum?
3. Os dados das 3 vagas atuais (Financeiro, R&S, Abastecimento) viram **seed inicial** (aparecem na primeira visita, e você pode editar/apagar). Ok?
