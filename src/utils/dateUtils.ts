import { addMonths, differenceInMonths, isAfter, isBefore } from 'date-fns';

export function calculateMonthsPassed(creationDate: Date, referenceDate: Date): number {
  let months = 0;
  let current = creationDate;

  while (isBefore(current, referenceDate) || current.getTime() === referenceDate.getTime()) {
    const next = addMonths(current, 1);
    if (isAfter(next, referenceDate)) break;
    months++;
    current = next;
  }
  return months;
}

export function calculateBalance(initial: number, months: number): number {
  const rate = 0.0052; // 0.52%
  return Number((initial * Math.pow(1 + rate, months)).toFixed(2));
}

export function calculateTaxRate(creationDate: Date, withdrawalDate: Date): number {
  const years = differenceInMonths(withdrawalDate, creationDate) / 12;
  if (years < 1) return 0.225;
  if (years < 2) return 0.185;
  return 0.15;
}