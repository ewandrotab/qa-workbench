export interface JiraTableCell {
  text: string;
  bold?: boolean;
}

export interface JiraTableSpec {
  headers: string[];
  rows: JiraTableCell[][];
}

export type JiraCopyOutcome =
  | { ok: true; mode: 'rich' }
  | { ok: true; mode: 'plain' }
  | { ok: false };

/**
 * Constrói uma tabela HTML limpa compatível com ProseMirror/Jira
 * usando exclusivamente métodos do DOM (document.createElement),
 * sem <tfoot>, sem colspan e sem estilos CSS inline.
 */
export function buildCleanJiraTableElement(spec: JiraTableSpec): HTMLTableElement {
  const table = document.createElement('table');

  const thead = document.createElement('thead');
  const headerRow = document.createElement('tr');
  for (const headerText of spec.headers) {
    const th = document.createElement('th');
    const p = document.createElement('p');
    p.textContent = headerText;
    th.appendChild(p);
    headerRow.appendChild(th);
  }
  thead.appendChild(headerRow);
  table.appendChild(thead);

  const tbody = document.createElement('tbody');
  for (const rowCells of spec.rows) {
    const tr = document.createElement('tr');
    for (const cell of rowCells) {
      const td = document.createElement('td');
      const p = document.createElement('p');
      if (cell.bold) {
        const strong = document.createElement('strong');
        strong.textContent = cell.text;
        p.appendChild(strong);
      } else {
        p.textContent = cell.text;
      }
      td.appendChild(p);
      tr.appendChild(td);
    }
    tbody.appendChild(tr);
  }
  table.appendChild(tbody);

  return table;
}

/**
 * Gera representação em texto puro separada por tabulações (\t),
 * sem uso de pipes (|).
 */
export function buildTabSeparatedText(spec: JiraTableSpec): string {
  const lines: string[] = [spec.headers.join('\t')];
  for (const rowCells of spec.rows) {
    lines.push(rowCells.map((c) => c.text).join('\t'));
  }
  return lines.join('\n');
}

/**
 * Copia uma tabela para a área de transferência utilizando estratégia em 3 camadas:
 * 1. navigator.clipboard.write com ClipboardItem (text/html + text/plain)
 * 2. Fallback com seleção DOM + interceptação do evento 'copy' + execCommand('copy')
 * 3. Fallback final com navigator.clipboard.writeText (somente text/plain tabulado)
 */
export async function copyTableForJira(spec: JiraTableSpec): Promise<JiraCopyOutcome> {
  const tableEl = buildCleanJiraTableElement(spec);
  const htmlContent = tableEl.outerHTML;
  const plainText = buildTabSeparatedText(spec);

  // Camada 1: Clipboard API moderna (text/html + text/plain)
  if (
    typeof navigator !== 'undefined' &&
    navigator.clipboard &&
    typeof navigator.clipboard.write === 'function' &&
    typeof ClipboardItem !== 'undefined'
  ) {
    try {
      const item = new ClipboardItem({
        'text/html': new Blob([htmlContent], { type: 'text/html' }),
        'text/plain': new Blob([plainText], { type: 'text/plain' }),
      });
      await navigator.clipboard.write([item]);
      return { ok: true, mode: 'rich' };
    } catch {
      // Prossegue para a camada 2
    }
  }

  // Camada 2: DOM temporário + window.getSelection() + evento 'copy' + execCommand('copy')
  try {
    const container = document.createElement('div');
    container.setAttribute('aria-hidden', 'true');
    container.style.position = 'fixed';
    container.style.left = '-9999px';
    container.style.top = '0';
    container.appendChild(tableEl);
    document.body.appendChild(container);

    const selection = window.getSelection();
    const previousRanges: Range[] = [];
    if (selection) {
      for (let i = 0; i < selection.rangeCount; i += 1) {
        previousRanges.push(selection.getRangeAt(i));
      }
      selection.removeAllRanges();
      const range = document.createRange();
      range.selectNode(tableEl);
      selection.addRange(range);
    }

    let intercepted = false;
    const onCopy = (event: ClipboardEvent) => {
      if (event.clipboardData) {
        event.preventDefault();
        event.clipboardData.setData('text/html', htmlContent);
        event.clipboardData.setData('text/plain', plainText);
        intercepted = true;
      }
    };

    document.addEventListener('copy', onCopy);
    let copied = false;
    try {
      copied = document.execCommand('copy');
    } finally {
      document.removeEventListener('copy', onCopy);
      if (selection) {
        selection.removeAllRanges();
        for (const r of previousRanges) {
          selection.addRange(r);
        }
      }
      document.body.removeChild(container);
    }

    if (copied || intercepted) {
      return { ok: true, mode: 'rich' };
    }
  } catch {
    // Prossegue para a camada 3
  }

  // Camada 3: Fallback final somente texto tabulado
  if (
    typeof navigator !== 'undefined' &&
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === 'function'
  ) {
    try {
      await navigator.clipboard.writeText(plainText);
      return { ok: true, mode: 'plain' };
    } catch {
      return { ok: false };
    }
  }

  return { ok: false };
}
