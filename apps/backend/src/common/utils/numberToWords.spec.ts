import { describe, it, expect } from 'vitest';
import { numberToIndianWords } from '@jewellery-erp/shared';

describe('numberToIndianWords Utility Tests', () => {
  it('should handle zero and falsy numbers', () => {
    expect(numberToIndianWords(0)).toBe('Zero Rupees Only');
    expect(numberToIndianWords(NaN)).toBe('Zero Rupees Only');
  });

  it('should format small amounts in rupees', () => {
    expect(numberToIndianWords(50)).toBe('Fifty Rupees Only');
    expect(numberToIndianWords(750)).toBe('Seven Hundred Fifty Rupees Only');
  });

  it('should format thousands, lakhs, and crores accurately', () => {
    expect(numberToIndianWords(1500)).toBe('One Thousand Five Hundred Rupees Only');
    expect(numberToIndianWords(50000)).toBe('Fifty Thousand Rupees Only');
    expect(numberToIndianWords(125000)).toBe('One Lakh Twenty Five Thousand Rupees Only');
    expect(numberToIndianWords(10000000)).toBe('One Crore Rupees Only');
    expect(numberToIndianWords(15234500)).toBe('One Crore Fifty Two Lakh Thirty Four Thousand Five Hundred Rupees Only');
  });

  it('should format paise accurately when decimal part is present', () => {
    expect(numberToIndianWords(100.50)).toBe('One Hundred Rupees and Fifty Paise Only');
    expect(numberToIndianWords(0.75)).toBe('Seventy Five Paise Only');
  });
});
