/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type DistressType =
  | 'pothole_deep'
  | 'pothole_shallow'
  | 'alligator_cracking'
  | 'longitudinal_cracking'
  | 'rutting'
  | 'ravelling'
  | 'edge_break'
  | 'waterlogged_depression';

export type RoadClassification =
  | 'national_highway' // N1 - N8
  | 'regional_highway' // R-series
  | 'zilla_road'       // Z-series
  | 'city_arterial'    // Dhaka/Chattogram City Corporation
  | 'rural_feeder';    // LGED Upazila connecting

export interface DistressEntry {
  type: DistressType;
  severity: 'low' | 'medium' | 'high' | 'critical';
  affectedAreaSqMeters: number; // e.g. 12 m²
  depthCm?: number; // e.g. 12 cm for potholes
}

export interface PciCalculationInput {
  sampleAreaSqMeters: number; // typically 100m² - 500m² segment
  distresses: DistressEntry[];
}

export interface PriorityCalculationInput {
  pci: number; // 0 to 100
  roadClass: RoadClassification;
  dailyTrafficPcu: number; // Passenger Car Units per day (e.g. 35,000 on N1)
  monsoonFloodRisk: 'low' | 'moderate' | 'high' | 'extreme'; // BD monsoon river inundation
  publicTransitRoute: boolean; // bus corridor
}

// Deduct value weights per distress type and severity level
const DEDUCT_WEIGHTS: Record<DistressType, Record<'low' | 'medium' | 'high' | 'critical', number>> = {
  pothole_deep: { low: 18, medium: 32, high: 48, critical: 65 },
  pothole_shallow: { low: 8, medium: 16, high: 26, critical: 38 },
  alligator_cracking: { low: 12, medium: 24, high: 40, critical: 55 },
  longitudinal_cracking: { low: 5, medium: 12, high: 22, critical: 32 },
  rutting: { low: 10, medium: 20, high: 35, critical: 48 },
  ravelling: { low: 4, medium: 10, high: 18, critical: 25 },
  edge_break: { low: 6, medium: 14, high: 24, critical: 35 },
  waterlogged_depression: { low: 15, medium: 28, high: 45, critical: 60 },
};

/**
 * Calculates Pavement Condition Index (PCI) on a standard 0 to 100 scale.
 * 100 = Brand New Pavement, 0 = Impassable / Completely Destroyed.
 */
export function calculatePCI(input: PciCalculationInput): {
  pci: number;
  conditionRating: 'Good' | 'Satisfactory' | 'Fair' | 'Poor' | 'Very Poor' | 'Failed';
  ratingBengali: string;
  totalDeduct: number;
} {
  const { sampleAreaSqMeters, distresses } = input;
  const area = Math.max(sampleAreaSqMeters, 1);

  let totalDeduct = 0;

  for (const item of distresses) {
    const baseWeight = DEDUCT_WEIGHTS[item.type][item.severity];
    // Density calculation: ratio of damaged area to sample area
    const densityPct = Math.min((item.affectedAreaSqMeters / area) * 100, 100);
    // Depth amplification for potholes if deeper than 8cm
    const depthFactor = (item.depthCm && item.depthCm > 6) ? 1.0 + Math.min((item.depthCm - 6) * 0.08, 1.0) : 1.0;
    
    // Deduct curve: baseWeight scaled by log/power of density
    const deduct = baseWeight * Math.pow(Math.max(densityPct, 0.5) / 10, 0.6) * depthFactor;
    totalDeduct += deduct;
  }

  // Corrected deduct value (CDV) damping according to ASTM standard curves
  const dampedDeduct = totalDeduct > 100 ? 100 - (1000 / (10 + totalDeduct)) : totalDeduct;
  const rawPci = Math.max(0, Math.min(100, Math.round(100 - dampedDeduct)));

  let conditionRating: 'Good' | 'Satisfactory' | 'Fair' | 'Poor' | 'Very Poor' | 'Failed';
  let ratingBengali: string;

  if (rawPci >= 85) {
    conditionRating = 'Good';
    ratingBengali = 'চমৎকার (Good)';
  } else if (rawPci >= 70) {
    conditionRating = 'Satisfactory';
    ratingBengali = 'সন্তোষজনক (Satisfactory)';
  } else if (rawPci >= 55) {
    conditionRating = 'Fair';
    ratingBengali = 'মাঝারি (Fair)';
  } else if (rawPci >= 40) {
    conditionRating = 'Poor';
    ratingBengali = 'দুর্বল / ঝুঁকিপূর্ণ (Poor)';
  } else if (rawPci >= 20) {
    conditionRating = 'Very Poor';
    ratingBengali = 'অত্যন্ত খারাপ (Very Poor)';
  } else {
    conditionRating = 'Failed';
    ratingBengali = 'সম্পূর্ণ বিধ্বস্ত (Failed)';
  }

  return {
    pci: rawPci,
    conditionRating,
    ratingBengali,
    totalDeduct: Math.round(dampedDeduct * 10) / 10,
  };
}

/**
 * Calculates Repair Priority Index (0 to 100, where 100 = Most Urgent).
 */
export function calculatePriorityIndex(input: PriorityCalculationInput): {
  priorityScore: number;
  priorityTier: 'P1 - Critical (24h)' | 'P2 - Urgent (7d)' | 'P3 - Scheduled (30d)' | 'P4 - Routine';
  targetResponseHours: number;
  justification: string;
} {
  const { pci, roadClass, dailyTrafficPcu, monsoonFloodRisk, publicTransitRoute } = input;

  // PCI Deficit contribution (up to 50 points)
  const pciDeficitScore = ((100 - pci) / 100) * 50;

  // Road classification multiplier
  const classMultiplier: Record<RoadClassification, number> = {
    national_highway: 1.4,
    city_arterial: 1.3,
    regional_highway: 1.15,
    zilla_road: 1.0,
    rural_feeder: 0.85,
  };

  // Traffic volume scale (logarithmic up to 25 points)
  const trafficFactor = Math.min(Math.log10(Math.max(dailyTrafficPcu, 100)) / 5, 1.0) * 25;

  // Monsoon risk bonus (0 to 15 points)
  const monsoonPoints: Record<'low' | 'moderate' | 'high' | 'extreme', number> = {
    low: 0,
    moderate: 5,
    high: 10,
    extreme: 15,
  };

  // Transit bonus (10 points)
  const transitPoints = publicTransitRoute ? 10 : 0;

  const rawScore = (pciDeficitScore * classMultiplier[roadClass]) + trafficFactor + monsoonPoints[monsoonFloodRisk] + transitPoints;
  const clampedScore = Math.max(1, Math.min(100, Math.round(rawScore)));

  let priorityTier: 'P1 - Critical (24h)' | 'P2 - Urgent (7d)' | 'P3 - Scheduled (30d)' | 'P4 - Routine';
  let targetResponseHours = 720;
  let justification = '';

  if (clampedScore >= 80 || pci < 30) {
    priorityTier = 'P1 - Critical (24h)';
    targetResponseHours = 24;
    justification = `Severe structural hazard on high-traffic ${roadClass.replace('_', ' ')}. Immediate safety hazard to heavy vehicles and commuters.`;
  } else if (clampedScore >= 60 || pci < 50) {
    priorityTier = 'P2 - Urgent (7d)';
    targetResponseHours = 168;
    justification = `Substantial deterioration accelerating under monsoon/traffic stress. Dispatch repair crew within one week to prevent road sub-base collapse.`;
  } else if (clampedScore >= 40) {
    priorityTier = 'P3 - Scheduled (30d)';
    targetResponseHours = 720;
    justification = `Moderate distress requiring planned bituminous patching before seasonal deterioration.`;
  } else {
    priorityTier = 'P4 - Routine';
    targetResponseHours = 2160;
    justification = `Surface defects within safe operating tolerance. Scheduled for periodic RHD preventive sealing.`;
  }

  return {
    priorityScore: clampedScore,
    priorityTier,
    targetResponseHours,
    justification,
  };
}
