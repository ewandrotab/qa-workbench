# QA Workbench

Suite de ferramentas web em português do Brasil voltada para **testes funcionais, conferência e auditoria de folha de pagamento**. Todo o processamento ocorre localmente no navegador, sem necessidade de login ou banco de dados externo.

---

## Ferramentas Disponíveis

A página inicial (`/`) apresenta um portal com cards para acesso rápido às ferramentas:

### 1. Conciliação de Encargos (`/conciliacao-encargos`)
Ferramenta para comparar encargos trabalhistas e previdenciários (**FPAS**, **RAT** e **Terceiros**) por código de funcionário entre dois cenários (**ANTES** e **DEPOIS**), identificando divergências e alocação de centavos.

- **Entrada de dados:** dois quadros lado a lado com contador de registros para colagem de linhas no formato:
  ```text
  Código | FPAS | RAT | Terceiros
  ```
  Aceita valores numéricos no formato brasileiro (vírgula decimal e ponto de milhar, ex: `1001 | 1.500,50 | 120,00 | 85,25`).
- **Validação:** aponta em quadro de alerta vermelho a linha exata, o cenário e o motivo em caso de erro de colunas, código vazio ou valor numérico inválido.
- **Regras de negócio:**
  - **Herança Automática (Regra de Ausência):** funcionários presentes no cenário **ANTES** e ausentes no **DEPOIS** herdam automaticamente os valores do **ANTES** (status `Inalterado`).
  - **Unificação e Ordenação:** os códigos são unificados sem duplicidade e ordenados em ordem crescente numérica/alfabética.
  - **Cálculo de Variação (`Depois - Antes`):** valores positivos exibidos em verde com `+`, negativos em vermelho e valores zerados (`< 0,005`) em cinza (`R$ 0,00`).
- **Resumo Geral dos Totais:** 3 cards consolidados (**Total FPAS**, **Total RAT** e **Total Terceiros**) com valores **Antes**, **Depois** e **Variação** em `R$`.
- **Tabela Detalhada:** filtros interativos (**Todos**, **Com Alteração**, **Sem Alteração**), 12 colunas sem quebra de linha (`whitespace-nowrap`) e badges de status (`Alterado`, `Inalterado`, `Igual`).

---

### 2. Calculadora de Afastamentos (`/calculadora-afastamentos`)
Ferramenta para calcular múltiplos períodos de afastamento simultaneamente, decompor os dias por competência (`MM/AAAA`) e copiar os resultados diretamente como tabela formatada para o editor visual do Jira (ProseMirror).

- **Entrada dinâmica:** permite adicionar e remover períodos numerados sequencialmente (`Período 1`, `Período 2`, ...), carregar um exemplo pronto (cobrindo ano bissexto, virada de ano e período regular, totalizando 55 dias) e limpar os dados.
- **Validação e invalidação automática:** bloqueia o cálculo se faltar alguma data ou se a data de retorno for anterior à de início; qualquer edição, adição ou remoção após um cálculo invalida os resultados anteriores até que **Gerar tabela** seja acionado novamente.
- **Regras de cálculo:**
  - Datas normalizadas manualmente com `Date.UTC(ano, mes - 1, dia)` (sem componente de hora, evitando erros de fuso horário ou horário de verão).
  - **Dias afastados:** `Retorno − Início` em dias corridos (inclui o início e conta até o dia anterior ao retorno; `0` se as datas forem iguais).
  - **Decomposição por competência (`MM/AAAA`):** distribui o intervalo `[início, retorno - 1 dia]` mês a mês em UTC em ordem cronológica crescente, garantindo que a soma das competências seja idêntica ao total dos períodos.
- **Cópia compatível com o Jira:**
  - Construção de tabela HTML limpa via DOM (`document.createElement`), sem `<tfoot>`, `colspan` ou estilos inline, com a linha **Total** dentro do `<tbody>`.
  - Fallback em texto puro separado por tabulações (`\t`), sem uso de pipes (`|`).
  - Estratégia de cópia em 3 camadas: `navigator.clipboard.write` (`ClipboardItem`), fallback via seleção DOM + evento `copy` (`execCommand('copy')`), e fallback final com `navigator.clipboard.writeText`.

---

## Tecnologias Utilizadas

- **Framework:** Next.js 16 (App Router)
- **UI:** React 19 + Tailwind CSS v4
- **Linguagem:** TypeScript
- **Testes:** Node.js Test Runner (`node --test`)

---

## Estrutura do Projeto

```text
src/
├── app/
│   ├── layout.tsx                          # Layout raiz e metadados
│   ├── globals.css                         # Configuração Tailwind CSS
│   ├── page.tsx                            # Página inicial (Portal de ferramentas)
│   ├── conciliacao-encargos/
│   │   └── page.tsx                        # Rota da Conciliação de Encargos
│   └── calculadora-afastamentos/
│       └── page.tsx                        # Rota da Calculadora de Afastamentos
├── components/
│   ├── ConciliacaoWorkbench.tsx            # Interface da Conciliação de Encargos
│   ├── SummarySection.tsx                  # Cards do Resumo Geral dos Totais
│   ├── DetailedTable.tsx                   # Tabela detalhada com filtros
│   └── CalculadoraAfastamentos.tsx         # Interface da Calculadora de Afastamentos
└── lib/
    ├── reconciliation.ts                   # Motor de conciliação e formatação BRL
    ├── reconciliation.test.ts              # Testes unitários da conciliação
    ├── afastamentos.ts                     # Motor de cálculo de afastamentos em UTC
    ├── afastamentos.test.ts                # Testes unitários dos afastamentos
    └── jiraClipboard.ts                    # Construção DOM e cópia em 3 camadas para Jira
```

---

## Como Rodar Localmente

1. Instale as dependências (caso ainda não estejam instaladas):
   ```powershell
   npm.cmd install
   ```
   *(No Windows PowerShell com política de execução restrita, utilize `npm.cmd` em vez de `npm`, ou execute no CMD/Git Bash.)*

2. Inicie o servidor de desenvolvimento:
   ```powershell
   npm.cmd run dev
   ```

3. Acesse no navegador: **http://localhost:3000**

---

## Scripts Disponíveis

- **Testes unitários:**
  ```powershell
  node --test src/lib/reconciliation.test.ts src/lib/afastamentos.test.ts
  ```
- **Lint (ESLint):**
  ```powershell
  npm.cmd run lint
  ```
- **Build de produção:**
  ```powershell
  npm.cmd run build
  npm.cmd run start
  ```
