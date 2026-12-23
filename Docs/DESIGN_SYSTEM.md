# Design System — Kima RH

Documentação técnica e guia de referência visual extraído dos protótipos e folhas de estilo da pasta `Docs/` (`ds.css` e módulos HTML: `funcionarios.html`, `cargos.html`, `departamentos.html`, `frequencia.html`, `escalas.html`, `licencas.html`, `eventos.html`, `folha.html` e `configuracoes.html`).

---

## 1. Visão Geral e Princípios

- **Identidade:** Sistema administrativo de Recursos Humanos com foco em densidade informacional equilibrada, hierarquia clara e alto contraste.
- **Estrutura de shell:** Navegação lateral escura fixa/sticky (`.rail`) combinada com área principal clara (`.canvas`) e cartões brancos (`.surface`) delimitados por bordas sutis de `1px` (sem sombras pesadas nos cards).
- **Cor de destaque:** Violeta/Índigo (`#7c3aed` → `#6366f1`) aplicada exclusivamente em ações primárias, item ativo de navegação, foco e estados selecionados.
- **Números tabulares:** Tabelas, métricas (`.stat-value`) e resumos financeiros (`.payroll-summary`) usam `font-variant-numeric: tabular-nums` para alinhamento vertical perfeito.

---

## 2. Design Tokens (`:root`)

Definidos em `Docs/ds.css`:

### 2.1 Superfícies, Fundos e Bordas

| Token | Valor | Uso |
|---|---|---|
| `--canvas` | `#f4f5f9` | Fundo geral da aplicação (`body`) |
| `--surface` | `#ffffff` | Fundo de cartões, topbar, inputs, modais e paginação |
| `--surface-muted` | `#fbfcfe` | Cabeçalho de tabela (`thead`), rodapé de formulário (`.form-actions`), `.segmented`, `.badge-neutral` |
| `--rail` | `#1e293b` | Fundo da barra lateral de navegação (`.rail`) |
| `--line` | `#e6e8ef` | Bordas principais de cartões, `.topbar`, `.dialog`, `.stat-card` |
| `--line-soft` | `#f2f4f9` | Divisores internos (`.card-header.bordered`, `.toolbar`, células `td`/`th`, `.setting-row`) |
| `--line-strong` | `#d7dce6` | Bordas de inputs, selects, botões secundários, switches desligados e chips |

### 2.2 Tipografia e Texto

| Token | Valor | Uso |
|---|---|---|
| `--ink` | `#0f172a` | Títulos principais, valores de métricas, nomes em destaque, fundo do `.toast` |
| `--body` | `#334155` | Texto padrão (`body`), células de tabela, labels de formulário |
| `--muted` | `#64748b` | Descrições, subtítulos, cabeçalhos de tabela (`th`), metadados |
| `--subtle` | `#94a3b8` | Hints, labels de grupo no rail, ícones inativos, notas de rodapé |
| `--faint` | `#a3aec0` | Placeholders de inputs e textareas |

### 2.3 Marca e Gradiente

| Token | Valor | Uso |
|---|---|---|
| `--brand` | `#7c3aed` | Cor primária, foco em inputs, switch ativo, asterisco `.req` |
| `--brand-strong` | `#6d28d9` | Tom mais escuro da marca |
| `--brand-ink` | `#5b21b6` | Texto sobre fundos `--brand-soft` (botão ghost, avatares, chips/paginação ativos) |
| `--brand-soft` | `#f5f3ff` | Hover de linhas de tabela, fundo de avatares, badges de marca, `.snav-link.active` |
| `--brand-tint` | `#ede9fe` | Borda de itens ativos (`.pager button.active`, `.segmented`, `.chip`, `.payroll-net`) |
| `--indigo` | `#6366f1` | Segundo ponto do gradiente |
| `--gradient` | `linear-gradient(135deg, #7c3aed, #6366f1)` | Botão primário, `.brand-mark`, `.rail-link.active`, `.avatar-lg` |
| `--ring` | `rgba(124, 58, 237, 0.14)` | Anel de foco (`:focus` e `:focus-visible`) |

### 2.4 Cores Semânticas (Status)

| Categoria | Base | Texto (`-ink`) | Fundo suave (`-soft`) |
|---|---|---|---|
| **Sucesso** | `#10b981` | `#047857` | `#ecfdf5` |
| **Informação** | `#3b82f6` | `#1d4ed8` | `#eff6ff` |
| **Aviso** | `#f59e0b` | `#b45309` | `#fffbeb` |
| **Perigo / Erro** | `#f43f5e` | `#be123c` | `#fff1f2` |

### 2.5 Raios de Borda (`border-radius`)

| Token | Valor | Aplicação |
|---|---|---|
| `--r-sm` | `9px` | Botões, inputs, selects, `.rail-link`, `.brand-mark`, `.chip`, `.pager`, `.segmented` |
| `--r` | `12px` | Cartões (`.card`), `.stat-card`, `.settings-nav`, `.empty-icon`, `.avatar-lg` |
| `--r-lg` | `16px` | Diálogos modais (`.dialog`) |
| `--r-xl` | `20px` | Reservado para superfícies amplas |
| Pill | `999px` | Avatares circulares, badges, switches, `.toast` |

---

## 3. Tipografia

- **Família principal:** `Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif` (pesos `400`, `500`, `600`, `700`).
- **Base:** `13.5px` no `body` com `-webkit-font-smoothing: antialiased`.

| Elemento | Classe | Tamanho | Peso | Line-height / Tracking |
|---|---|---|---|---|
| Título de página | `.page-title` | `25px` | `700` | `1.15` / `-0.01em` |
| Valor de métrica | `.stat-value` | `22px` | `700` | `tabular-nums` |
| Título de modal | `.dialog h2` | `18px` | `700` | — |
| Título de cartão / Empty | `.card-title`, `.empty h3` | `16px` | `700` | — |
| Nome da marca | `.brand-name` | `16px` | `700` | `1.2` |
| Corpo / Tabela | `body`, `td` | `13.5px` / `13px` | `400` | — |
| Botões / Labels | `.btn`, `.field label` | `12.5px` | `600` | — |
| Metadados / Hints / Subtítulos | `.card-desc`, `.hint`, `.stat-sub` | `11.5px` | `400–500` | — |
| Cabeçalhos de seção / Tabela | `th`, `.rail-group-label`, `.stat-label` | `11px` | `700` | `uppercase`, `letter-spacing: 0.04em` (`.stat-label`: `0.02em`) |

---

## 4. Arquitetura de Layout e Responsividade

### 4.1 Shell da Aplicação
- `.app`: Flex container (`min-height: 100vh`).
- `.rail`: Largura fixa de `256px` (`flex: 0 0 256px`), `position: sticky; top: 0; height: 100vh;`, fundo `--rail`.
  - `.brand`: Padding `20px`, marca `.brand-mark` (`36×36px`) + texto.
  - `.rail-nav`: Área rolável com grupos `.rail-group` e links `.rail-link` (`36px` altura).
  - `.rail-footer`: Rodapé fixo separado por `1px solid rgba(255,255,255,.1)`.
- `.main`: `flex: 1; min-width: 0; overflow: auto;`.
- `.topbar`: Altura `60px`, `position: sticky; top: 0; z-index: 20;`, padding `0 28px`, breadcrumbs (`.crumbs`) à esquerda e ações (`.topbar-actions`, `.avatar-user`) à direita.
- `.container`: `max-width: 1420px; margin: 0 auto; padding: 26px 28px;`.

### 4.2 Breakpoints
- **`≤ 1024px`:** `.rail` colapsa para `68px` (oculta `.brand-text`, `.rail-group-label`, textos dos links e footer); `.container` e `.topbar` reduzem padding para `16px`.
- **`≤ 900px`:** `.stat-row` muda de 4 colunas para 2 colunas.
- **`≤ 860px`:** `.settings-wrap` (de `configuracoes.html`) muda de `200px 1fr` para 1 coluna com `.settings-nav` em linha (`flex-wrap`).
- **`≤ 820px`:** `.payroll-summary` muda de `repeat(3, 1fr) auto` para 2 colunas.
- **`≤ 720px`:** `.form-grid` e `.stat-row.cols-3` passam para 1 coluna; `.span-2` volta a 1 coluna; `.toolbar-meta` é ocultado; `.time-row` ajusta `.time-total` para largura total.

---

## 5. Catálogo de Componentes

### 5.1 Botões (`.btn`)
Altura padrão `32px` (`.btn-md` aumenta para `40px` com padding `0 16px`), `border-radius: var(--r-sm)`, `font-size: 12.5px`, `font-weight: 600`.
- **`.btn-primary`**: Fundo `--gradient`, texto `#fff`, hover `brightness(1.08)`.
- **`.btn-secondary`**: Fundo `--surface`, borda `--line-strong`, texto `--body`, hover `--surface-muted`.
- **`.btn-ghost`**: Fundo transparente, texto `--brand-ink`, hover `--brand-soft`.
- **`.btn-danger`**: Fundo `--danger`, texto `#fff`, hover `brightness(1.06)`.
- **`.btn-icon`**: Botão quadrado `32×32px` sem padding horizontal.
- **`.icon-btn`**: Botão de ação em linha de tabela (`30×30px`), transparente, hover `--brand-soft` (ou `--danger-soft` com `.danger`).

### 5.2 Cartões e Métricas
- **`.card`**: Fundo `--surface`, borda `1px solid var(--line)`, raio `--r`.
  - **`.card-header`** (opcional `.bordered`): Padding `16px 20px`, contém `.card-title` e `.card-desc`.
- **`.stat-row`** / **`.stat-card`**: Grade de 4 colunas (ou `.cols-3` para 3 colunas) com cartões de KPI contendo `.stat-label`, `.stat-value` e `.stat-sub`.
- **`.payroll-summary`**: Grade de resumo financeiro (`3 colunas + .payroll-net` destacada com `--brand-soft` e borda `--brand-tint`).

### 5.3 Avatares e Badges
- **`.avatar`**: `30×30px` circular, fundo `--brand-soft`, texto `--brand-ink`, `11px` bold.
- **`.avatar-user`**: `32×32px` circular na topbar.
- **`.avatar-lg`**: `60×60px`, raio `--r`, fundo `--gradient`, texto `#fff` (`configuracoes.html`).
- **`.badge`**: Pill (`999px`), `padding: 2px 10px`, `11px` semibold, opcionalmente com `<span class="dot"></span>` de `6×6px`.
  - Variantes: `.badge-success`, `.badge-warning`, `.badge-info`, `.badge-danger`, `.badge-neutral`, `.badge-brand`.

### 5.4 Tabelas, Toolbar e Paginação
- **`.toolbar`**: Barra superior do cartão com `.search` (input com ícone à esquerda `padding-left: 34px`), filtros `.select-sm` (`34px` altura) e `.toolbar-meta` alinhado à direita.
- **`.table-wrap` + `table`**: Cabeçalho `--surface-muted`, padding `10px 20px` (`th`) e `11px 20px` (`td`), hover de linha em `--brand-soft`.
  - Células auxiliares: `.cell-name` (avatar + `strong`/`small`), `.cell-sub`, `.cell-count`, `.cell-actions`, `.days`.
- **`.table-footer` + `.pager`**: Rodapé com contagem e botões `30×30px` (`.active` em `--brand-soft`).

### 5.5 Formulários e Controles
- **`.form` / `.form-section` / `.form-grid`**: Grade de 2 colunas (`gap: 14px 16px`), suporte a `.span-2`.
- **`.field`**: Label (`12.5px`, com `.req` ou `.opt`), controle (`38px` altura para `input`/`select`, `min-height: 84px` para `textarea`), `.hint` e `.error`. Estado `.field.invalid` exibe `.error`, oculta `.hint` e aplica borda `--danger`.
- **`.segmented`**: Controle segmentado tipo rádio com fundo `--surface-muted` e opção ativa em `--surface` + borda `--brand-tint`.
- **`.switch` / `.switch-row`**: Interruptor `38×22px` (`thumb` `16×16px`) com `.switch-label`. (Em `configuracoes.html`, variante `.toggle` `42×24px`).
- **`.chip-group` / `.chip`**: Seleção múltipla em pílulas/botões (`30px` altura, útil para dias da semana em escalas).
- **`.time-row` / `.time-field` / `.time-total`**: Grade para horários de entrada/saída com caixa pontilhada de total calculado.
- **`.form-actions`**: Rodapé do formulário com fundo `--surface-muted`, `.note` à esquerda e botões à direita.

### 5.6 Feedback e Sobreposições
- **`.empty`**: Estado vazio centralizado (`padding: 56px 20px`) com `.empty-icon` (`44×44px`), `h3` e `p`.
- **`.overlay` + `.dialog`**: Modal centralizado (`max-width: 420px`, fundo `rgba(15, 23, 42, .45)`), ativado com classe `.open`.
- **`.toast`**: Notificação flutuante inferior central (`#0f172a`, texto `#fff`, ícone `#6ee7b7`), ativada com classe `.open`.

### 5.7 Configurações (`configuracoes.html`)
- **`.settings-wrap`**: Grade `200px 1fr` com menu lateral `.settings-nav` (`.snav-link`, `.snav-link.active`), painéis `.settings-panel` e linhas `.setting-row` com `.toggle`.

---

## 6. Iconografia e Acessibilidade

- **Ícones:** SVGs inline estilo Lucide/Feather (`fill="none"`, `stroke="currentColor"`, `stroke-linecap="round"`, `stroke-linejoin="round"`).
  - Rail: `16×16px`, `stroke-width="2"`.
  - Botões e buscas: `15×15px`, `stroke-width="2"` (ou `2.2` no ícone `+`).
  - Breadcrumbs: `14×14px`.
- **Acessibilidade:**
  - Anel de foco global em `:focus-visible` (`box-shadow: 0 0 0 2px var(--ring), 0 0 0 1px var(--brand)`).
  - Links ativos no rail usam `aria-current="page"`.
  - Inputs de busca e botões de ícone devem incluir `aria-label` descritivo.
