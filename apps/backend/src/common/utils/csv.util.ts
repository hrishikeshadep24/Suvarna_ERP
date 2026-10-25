/**
 * SUVARNA ERP - Secure CSV Generation Utility
 * Features:
 * - RFC 4180 compliant CSV serialization
 * - Protection against CSV Injection / Formula Injection (CWE-1236)
 */

export function sanitizeCsvCell(cell: any): string {
  if (cell === null || cell === undefined) {
    return '';
  }

  if (typeof cell === 'number') {
    return isFinite(cell) ? cell.toString() : '';
  }

  if (typeof cell === 'boolean') {
    return cell ? 'TRUE' : 'FALSE';
  }

  if (cell instanceof Date) {
    return cell.toISOString();
  }

  let str = String(cell);

  // Prevent CSV Formula Injection
  // Triggers: '=', '+', '-', '@', tab '\t', CR '\r'
  // When a text starts with any of these characters, Excel/Calc may evaluate it as a formula.
  // We prepend a single quote (') to force spreadsheet processors to treat it as plain text.
  // Exception: purely numeric negative strings like "-50" or "-50.25" are allowed if purely numeric.
  const isPureNumber = /^-?\d+(\.\d+)?$/.test(str.trim());
  if (!isPureNumber && /^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }

  // RFC 4180 Escaping: If the string contains comma, quote, newline, or tab, wrap in quotes and escape quotes
  if (str.includes('"') || str.includes(',') || str.includes('\n') || str.includes('\r') || str.includes('\t')) {
    return `"${str.replace(/"/g, '""')}"`;
  }

  return str;
}

export function toCsvRow(cells: any[]): string {
  return cells.map(sanitizeCsvCell).join(',');
}

export function generateCsv(headers: string[], rows: any[][]): string {
  const headerRow = toCsvRow(headers);
  const dataRows = rows.map(toCsvRow);
  return [headerRow, ...dataRows].join('\r\n');
}
