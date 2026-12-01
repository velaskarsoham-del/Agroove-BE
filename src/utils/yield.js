export const KG_PER_UNIT = {
  kg: 1,
  quintals: 100,
  tonnes: 1000,
  bags: 50,
};

export const VALID_YIELD_UNITS = Object.keys(KG_PER_UNIT);

/**
 * Convert a harvest quantity in the given unit to kilograms.
 * Defaults missing/unknown units to 1 kg/unit.
 * @param {number} quantity
 * @param {string} [unit='kg']
 * @returns {number}
 */
export const convertToKg = (quantity, unit = 'kg') => {
  const numericQty = Number(quantity) || 0;
  const factor = KG_PER_UNIT[unit] ?? 1;
  return numericQty * factor;
};

/**
 * Build a MongoDB aggregation $multiply + $switch expression converting
 * details.yieldQuantity using details.yieldUnit (missing -> kg).
 */
export const buildYieldKgExpression = () => ({
  $multiply: [
    '$details.yieldQuantity',
    {
      $switch: {
        branches: Object.entries(KG_PER_UNIT).map(([unit, factor]) => ({
          case: { $eq: ['$details.yieldUnit', unit] },
          then: factor,
        })),
        default: 1,
      },
    },
  ],
});
