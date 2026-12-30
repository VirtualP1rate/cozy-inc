/**
 * Phase 0 rule numbers, in one data module so tuning does not touch sim logic. These are the
 * documented numbers the golden fixture is recorded against; changing any of them changes the
 * fixture and must be recorded as a fixture change, not silently overwritten.
 *
 * All values are integers. Currency and meters are stored in milli-units so tick accumulation is
 * exact integer arithmetic.
 */
export const TUNABLES = {
  /** One sim tick is one second of game time. */
  tickSeconds: 1,

  /** Per tick, the chance in permille that a wandering zombie visits the block. */
  visitChancePermille: 12,

  /** Litter a visiting zombie leaves, in milli-units. */
  litterPerVisitMilli: 35,

  /** Comfort lost per milli-unit of litter, in permille of the base comfort. */
  comfortPenaltyPermillePerLitterMilli: 4,

  /** Comfort the block holds when it is perfectly tidy, in milli-units. */
  baseComfortMilli: 140,

  /** Comfort cannot exceed this, so a tidy block cannot spike past its ceiling. */
  maxComfortMilli: 200,

  /** Calm produced per tick per milli-unit of comfort, in permille. */
  /** Litter milli-units removed by one tidy action. */
  tidyClearMilli: 120,

  calmRatePermille: 8,
} as const;
