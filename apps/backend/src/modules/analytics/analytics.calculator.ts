import { BadRequestException } from '@nestjs/common';

/**
 * Standard financial currency rounding to 2 decimal places (Rupees).
 */
export function roundCurrency(val: number): number {
  return Math.round((val + Number.EPSILON) * 100) / 100;
}

/**
 * Standard precious metal weight rounding to 3 decimal places (0.001g milligram precision).
 */
export function roundWeight(val: number): number {
  return Math.round((val + Number.EPSILON) * 1000) / 1000;
}

/**
 * Standard percentage rounding to 1 decimal place.
 */
export function roundPercentage(val: number): number {
  return Math.round((val + Number.EPSILON) * 10) / 10;
}

/**
 * Parses optional start and end date strings into inclusive Date objects.
 * - For YYYY-MM-DD strings, start becomes 00:00:00.000 and end becomes 23:59:59.999.
 * - Validates date format and rejects start > end.
 */
export function parseDateRange(
  startDateStr?: string,
  endDateStr?: string,
): { start?: Date; end?: Date } {
  let start: Date | undefined;
  let end: Date | undefined;

  if (startDateStr) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(startDateStr)) {
      start = new Date(`${startDateStr}T00:00:00.000Z`);
    } else {
      start = new Date(startDateStr);
    }
    if (isNaN(start.getTime())) {
      throw new BadRequestException(`Invalid startDate format: "${startDateStr}"`);
    }
  }

  if (endDateStr) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(endDateStr)) {
      end = new Date(`${endDateStr}T23:59:59.999Z`);
    } else {
      end = new Date(endDateStr);
    }
    if (isNaN(end.getTime())) {
      throw new BadRequestException(`Invalid endDate format: "${endDateStr}"`);
    }
  }

  if (start && end && start.getTime() > end.getTime()) {
    throw new BadRequestException(
      `Invalid date range: startDate (${startDateStr}) cannot be after endDate (${endDateStr})`,
    );
  }

  return { start, end };
}

/**
 * Formats a Date into a string key:
 * - 'day': 'YYYY-MM-DD'
 * - 'month': 'YYYY-MM'
 */
export function formatDateKey(date: Date, groupBy: 'day' | 'month'): string {
  const pad = (n: number) => n.toString().padStart(2, '0');
  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  if (groupBy === 'month') {
    return `${year}-${month}`;
  }
  const day = pad(date.getDate());
  return `${year}-${month}-${day}`;
}

/**
 * Calculates Month-over-Month (MoM) growth percentage.
 * Returns null if previous period has zero revenue and current is zero.
 */
export function calculateMoMGrowth(current: number, previous: number): number | null {
  if (previous > 0) {
    return roundPercentage(((current - previous) / previous) * 100);
  }
  if (previous === 0 && current > 0) {
    return 100.0;
  }
  return null;
}

/**
 * Calculates the mathematical average of an array of numbers.
 */
export function calculateAverage(numbers: number[]): number {
  if (!numbers || numbers.length === 0) return 0;
  return numbers.reduce((sum, n) => sum + n, 0) / numbers.length;
}
