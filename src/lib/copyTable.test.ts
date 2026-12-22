import { describe, expect, it } from 'vitest';
import { cleanCellText, tablesToTsv } from './copyTable';

describe('copyTable', () => {
  it('replaces newlines and tabs inside cells with spaces', () => {
    expect(cleanCellText('  Line 1\nLine 2\tValue  ')).toBe('Line 1 Line 2 Value');
  });

  it('includes headings, body rows, and total rows separated by tabs', () => {
    const tsv = tablesToTsv([
      [
        ['Task', 'Cost'],
        ['Build\nAPI', '100'],
        ['Total', '100']
      ]
    ]);
    expect(tsv).toBe('Task\tCost\nBuild API\t100\nTotal\t100');
  });

  it('separates multiple tables with an empty line and skips empty tables', () => {
    const tsv = tablesToTsv([
      [['A', 'B'], ['1', '2']],
      [],
      [['C', 'D'], ['3\t4', '5']]
    ]);
    expect(tsv).toBe('A\tB\n1\t2\n\nC\tD\n3 4\t5');
  });
});
