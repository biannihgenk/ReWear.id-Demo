// Adjustable demo amounts in integer rupiah. Commission applies only to completed sewing.
export const businessRules = {
  sewingCommissionPercent: 10,
  measurementToleranceCm: 2,
  promotionPrice: 25000,
  promotionDays: 7,
  warrantyHours: 48,
  courierFee: 15000,
  materials: {
    Batik: 12000,
    Denim: 10000,
    Tenun: 15000,
    Katun: 8000,
  } as Record<string, number>,
  completionPoints: 50,
  redemptionPoints: 50,
  redemptionValue: 5000,
  freeCredits: 5,
  plusCredits: 20,
} as const;
