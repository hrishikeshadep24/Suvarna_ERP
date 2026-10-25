/**
 * Indian Numbering System to Words Converter (Rupees & Paise)
 */

const ONES = [
  '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
  'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'
];

const TENS = [
  '', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'
];

function twoDigitToWords(n: number): string {
  if (n === 0) return '';
  if (n < 20) return ONES[n];
  const ten = Math.floor(n / 10);
  const one = n % 10;
  return `${TENS[ten]}${one > 0 ? ' ' + ONES[one] : ''}`;
}

function threeDigitToWords(n: number): string {
  const hundred = Math.floor(n / 100);
  const rest = n % 100;
  const hundredPart = hundred > 0 ? `${ONES[hundred]} Hundred` : '';
  const restPart = twoDigitToWords(rest);

  if (hundredPart && restPart) return `${hundredPart} ${restPart}`;
  return hundredPart || restPart;
}

export function numberToIndianWords(amount: number): string {
  if (!amount || isNaN(amount) || amount === 0) {
    return 'Zero Rupees Only';
  }

  const rounded = Math.round(amount * 100) / 100;
  const rupees = Math.floor(rounded);
  const paise = Math.round((rounded - rupees) * 100);

  let remaining = rupees;
  const parts: string[] = [];

  // Crores (1,00,00,000)
  const crores = Math.floor(remaining / 10000000);
  if (crores > 0) {
    parts.push(`${twoDigitToWords(crores)} Crore`);
    remaining %= 10000000;
  }

  // Lakhs (1,00,000)
  const lakhs = Math.floor(remaining / 100000);
  if (lakhs > 0) {
    parts.push(`${twoDigitToWords(lakhs)} Lakh`);
    remaining %= 100000;
  }

  // Thousands (1,000)
  const thousands = Math.floor(remaining / 1000);
  if (thousands > 0) {
    parts.push(`${twoDigitToWords(thousands)} Thousand`);
    remaining %= 1000;
  }

  // Hundreds & tens (100)
  if (remaining > 0) {
    parts.push(threeDigitToWords(remaining));
  }

  const rupeeString = parts.length > 0 ? parts.join(' ') + ' Rupees' : '';
  const paiseString = paise > 0 ? `${twoDigitToWords(paise)} Paise` : '';

  if (rupeeString && paiseString) {
    return `${rupeeString} and ${paiseString} Only`;
  } else if (rupeeString) {
    return `${rupeeString} Only`;
  } else if (paiseString) {
    return `${paiseString} Only`;
  }
  return 'Zero Rupees Only';
}
