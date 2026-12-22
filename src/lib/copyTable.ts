export function cleanCellText(text: string): string {
  return text.replace(/[\r\n\t]+/g, ' ').trim();
}

export function tablesToTsv(tables: string[][][]): string {
  return tables
    .filter(rows => rows.length > 0)
    .map(rows => rows.map(row => row.map(cleanCellText).join('\t')).join('\n'))
    .join('\n\n');
}

export function extractTables(root: ParentNode): string[][][] {
  return Array.from(root.querySelectorAll('table')).map(table =>
    Array.from(table.rows).map(tr => Array.from(tr.cells).map(cell => cell.textContent ?? ''))
  );
}
