/**
 * Serializes numeric values to 2 decimal places for consistent API responses
 */
export function serializeDecimal(value: number, places = 2): number {
  return Number(Number(value).toFixed(places));
}

/**
 * Rounds a number to 2 decimal places (useful for calculations)
 */
export function roundDecimal(value: number, places = 2): number {
  const multiplier = Math.pow(10, places);
  return Math.round(value * multiplier) / multiplier;
}

export default { serializeDecimal, roundDecimal };
