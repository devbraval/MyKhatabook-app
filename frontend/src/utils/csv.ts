export type CsvCellValue = string | number | boolean | null | undefined;

export function escapeCsvCell(value: CsvCellValue): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function serializeCsv(
  headers: string[],
  rows: CsvCellValue[][],
  includeBom = true
): string {
  const headerLine = headers.map(escapeCsvCell).join(',');
  const dataLines = rows.map((row) => row.map(escapeCsvCell).join(','));
  const content = [headerLine, ...dataLines].join('\r\n');
  return includeBom ? `\uFEFF${content}` : content;
}

export function serializeCsvSections(
  sections: CsvCellValue[][],
  includeBom = true
): string {
  const lines = sections.map((row) =>
    row.length === 0 ? '' : row.map(escapeCsvCell).join(',')
  );
  const content = lines.join('\r\n');
  return includeBom ? `\uFEFF${content}` : content;
}

export interface ParsedCsvTable {
  headers: string[];
  rows: Record<string, string>[];
}

export function parseCsvMatrix(rawText: string): string[][] {
  const text = rawText.replace(/^\uFEFF/, '');
  const matrix: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\r') {
      if (text[i + 1] === '\n') {
        i += 1;
      }
      row.push(cell);
      matrix.push(row);
      row = [];
      cell = '';
    } else if (ch === '\n') {
      row.push(cell);
      matrix.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    matrix.push(row);
  }

  return matrix;
}

export function matrixToParsedCsv(nonEmptyRows: string[][]): ParsedCsvTable {
  if (nonEmptyRows.length === 0) {
    return { headers: [], rows: [] };
  }

  const headers = nonEmptyRows[0].map((h) => h.trim().toLowerCase());
  const rows: Record<string, string>[] = [];

  for (let i = 1; i < nonEmptyRows.length; i += 1) {
    const r = nonEmptyRows[i];
    const obj: Record<string, string> = {};
    for (let c = 0; c < headers.length; c += 1) {
      const key = headers[c];
      if (key) {
        obj[key] = (r[c] ?? '').trim();
      }
    }
    rows.push(obj);
  }

  return { headers, rows };
}

export function parseCsv(rawText: string): ParsedCsvTable {
  const nonEmptyRows = parseCsvMatrix(rawText).filter((r) =>
    r.some((c) => c.trim() !== '')
  );
  return matrixToParsedCsv(nonEmptyRows);
}
