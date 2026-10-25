import { describe, it, expect } from 'vitest';
import { sanitizeCsvCell, toCsvRow, generateCsv } from './csv.util';

describe('CSV Utility & Security Tests', () => {
  describe('sanitizeCsvCell', () => {
    it('should format null and undefined as empty strings', () => {
      expect(sanitizeCsvCell(null)).toBe('');
      expect(sanitizeCsvCell(undefined)).toBe('');
    });

    it('should format numbers correctly without quoting', () => {
      expect(sanitizeCsvCell(1234)).toBe('1234');
      expect(sanitizeCsvCell(0)).toBe('0');
      expect(sanitizeCsvCell(-123.45)).toBe('-123.45');
    });

    it('should allow purely numeric negative strings', () => {
      expect(sanitizeCsvCell('-50.25')).toBe('-50.25');
    });

    it('should neutralize formula injection vectors starting with =, +, -, @, \\t, \\r', () => {
      expect(sanitizeCsvCell('=1+1')).toBe(`'=1+1`);
      expect(sanitizeCsvCell('+cmd|/c calc')).toBe(`'+cmd|/c calc`);
      expect(sanitizeCsvCell('-2+3*4')).toBe(`'-2+3*4`);
      expect(sanitizeCsvCell('@SUM(A1:A10)')).toBe(`'@SUM(A1:A10)`);
      expect(sanitizeCsvCell('\tmalicious')).toBe(`"'\tmalicious"`);
    });

    it('should escape double quotes and wrap in quotes if comma or quote present', () => {
      expect(sanitizeCsvCell('Gold, 22K')).toBe('"Gold, 22K"');
      expect(sanitizeCsvCell('Ring with "Ruby" stone')).toBe('"Ring with ""Ruby"" stone"');
      expect(sanitizeCsvCell('Line1\nLine2')).toBe('"Line1\nLine2"');
    });
  });

  describe('generateCsv', () => {
    it('should generate valid RFC 4180 CSV with headers and rows', () => {
      const headers = ['Invoice No', 'Customer', 'Amount'];
      const rows = [
        ['INV-001', 'Ramesh Patel', 50000],
        ['INV-002', '=malicious_formula', 25000],
      ];

      const csv = generateCsv(headers, rows);
      expect(csv).toContain('Invoice No,Customer,Amount\r\n');
      expect(csv).toContain('INV-001,Ramesh Patel,50000\r\n');
      expect(csv).toContain(`INV-002,'=malicious_formula,25000`);
    });
  });
});
