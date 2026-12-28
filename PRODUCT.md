# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- User type: PME angolanas.
- Service users: contabilistas externos ou internos.

## Product Purpose

Gerir contas financeiras e manter a contabilidade organizada em conformidade com a operação local.

## Positioning

Indeciso. O repositório demonstra uma integração entre contabilidade, financeiro, contactos, relatórios e configurações, mas o usuário ainda não confirmou uma diferença competitiva definitiva.

## Operating Context

- Aplicação administrativa executada em navegador.
- Operação centrada em gestão financeira e contabilidade.
- Operações locais incluem plano de contas, diário contábil, revisões, balancetes, contas bancárias e a receber/a pagar.
- Interface e documentação estão em português de Angola.
- A moeda de operação declarada é AOA.
- Utiliza PGC Angola como plano contabilístico e um regime fiscal geral configurável.

## Capabilities and Constraints

- Funcionalidades previstas ou implementadas: dashboard, contabilidade, financeiro, relatórios, clientes e fornecedores e configurações.
- Contabilidade: visão geral, diário, plano de contas, revisão, lançamentos e balancete.
- Financeiro: visão geral, contas financeiras, contas a receber e contas a pagar.
- Relatórios: demonstração de resultados, fluxo de caixa, receitas e despesas, balancete, balanço, diário geral, razão geral, contas a receber e a pagar, antiguidade e extrato bancário.
- Configurações: empresa, exercícios, equipa e acessos, plano de contas, diários, contas financeiras e preferências.
- Backend e dados: Appwrite.
- A operação assume o contexto contabilístico angolano.
- Tradução, terminologia e formatos devem permanecer adequados ao português de Angola.
- O diferencial de mercado permanece indeciso.

## Brand Commitments

- Nome confirmado: Kima.
- O sistema usa uma interface administrativa densa, clara e profissional.
- A identidade visual aprovada é Aqua técnica: navegação petróleo, acções Aqua e superfícies claras.
- Plus Jakarta Sans é a família tipográfica principal; verde fica reservado a estados de sucesso.
- As cores de marca são `#103638` (petróleo), `#075F63` (Aqua), `#EDF5F4` (fundo) e `#D5E5E3` (divisórias).

## Evidence on Hand

- Rotas e capacidades da aplicação: `lib/app-routes.ts`.
- Interface principal: `app/finance-app.tsx`.
- Estilos globais: `app/globals.css`.
- Sistema visual documentado: `Docs/DESIGN_SYSTEM.md`.
- Integrações de dados e autenticação: `lib/appwrite/`.
- Scripts de configuração: `scripts/setup-appwrite.mjs`.
- Dependências e comandos: `package.json`.

## Product Principles

- Organizar a operação contábil e financeira em fluxos verificáveis.
- Tornar informação fiscal e financeira scanável para usuários profissionais.
- Preservar a terminologia e o contexto contabilístico angolano.
- Integrar contas, contactos, lançamentos e relatórios em uma mesma aplicação.
- Manter consistência operacional e permitir revisão antes de operações críticas.

## Accessibility & Inclusion

- A interface deve manter foco visível, hierarquia clara e controles com nomes acessíveis.
- No estado atual existe documentação de foco global e uso de `aria-label` em buscas e ações de ícone.
