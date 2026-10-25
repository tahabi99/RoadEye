/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface RepairScopeInput {
  distressAreaSqMeters: number; // e.g. 50 m²
  distressDepthAvgCm: number; // e.g. 10 cm
  requiresSubbaseReconstruction: boolean; // if waterlogged/alligator structural failure
  monsoonProofingNeeded: boolean; // Polymer Modified Bitumen (PMB) & drainage geotextile
  emergencyColdMixPatch: boolean; // instant temporary patch vs full hot-mix overhaul
}

export interface BoqItem {
  itemCode: string;
  description: string;
  descriptionBengali: string;
  unit: string;
  quantity: number;
  unitRateBdt: number;
  totalCostBdt: number;
}

export interface BudgetEstimationResult {
  boqItems: BoqItem[];
  subtotalMaterialsBdt: number;
  equipmentAndLaborBdt: number;
  contingencyAndTrafficSafetyBdt: number; // 10%
  grandTotalBdt: number;
  grandTotalLakhBdt: number; // In Bangladeshi Lakhs (৳ ১ লাখ = 100,000)
  recommendedContractorGrade: 'RHD Class A' | 'RHD Class B' | 'LGED Enlisted / City Corp Ward Crew';
  estimatedDurationDays: number;
  carbonFootprintKgCo2: number;
}

// Current RHD Bangladesh Schedule of Rates (Standardized)
export const RHD_RATES = {
  millingExistingPavement: 480, // BDT per m³
  primeCoatBitumen: 120, // BDT per m²
  tackCoatEmulsion: 95, // BDT per m²
  denseBituminousMacadam: 15200, // BDT per m³
  asphaltWearingCourse40mm: 18800, // BDT per m³
  aggregateBaseCourseGr1: 6200, // BDT per m³
  geotextileDrainageFilter: 340, // BDT per m²
  coldMixEmergencyAsphalt: 12500, // BDT per m³
  polymerModifiedBitumenExtraPerM3: 2600, // BDT extra per m³ for PMB
  rollerAndPaverHireDaily: 36000, // BDT per day
  skilledCrewDaily: 24000, // BDT per day (foreman + asphalt rakers + laborers)
  trafficSafetyBarriersAndSigns: 18000, // Lump sum / allowance
};

export function estimateRepairBudget(input: RepairScopeInput): BudgetEstimationResult {
  const {
    distressAreaSqMeters,
    distressDepthAvgCm,
    requiresSubbaseReconstruction,
    monsoonProofingNeeded,
    emergencyColdMixPatch,
  } = input;

  const area = Math.max(distressAreaSqMeters, 1);
  const depthM = Math.max(distressDepthAvgCm, 2) / 100;
  const volumeM3 = area * depthM;

  const items: BoqItem[] = [];

  if (emergencyColdMixPatch) {
    // Fast-acting cold-patching for immediate pothole hazard clearance
    const coldMixQty = volumeM3 * 1.15; // 15% compaction allowance
    items.push({
      itemCode: 'RHD-EMERGENCY-01',
      description: 'Emergency Cold-Mix Pre-packaged Bituminous Patching & Rammer Compaction',
      descriptionBengali: 'জরুরি কোল্ড-মিক্স বিটুমিনাস প্যাচিং ও রেমার কম্প্যাকশন',
      unit: 'm³',
      quantity: Math.round(coldMixQty * 100) / 100,
      unitRateBdt: RHD_RATES.coldMixEmergencyAsphalt,
      totalCostBdt: Math.round(coldMixQty * RHD_RATES.coldMixEmergencyAsphalt),
    });

    const equipmentAndLabor = RHD_RATES.skilledCrewDaily * 0.5 + 8000;
    const materialsCost = items.reduce((sum, item) => sum + item.totalCostBdt, 0);
    const contingency = Math.round((materialsCost + equipmentAndLabor) * 0.08);
    const total = materialsCost + equipmentAndLabor + contingency;

    return {
      boqItems: items,
      subtotalMaterialsBdt: materialsCost,
      equipmentAndLaborBdt: equipmentAndLabor,
      contingencyAndTrafficSafetyBdt: contingency,
      grandTotalBdt: total,
      grandTotalLakhBdt: Math.round((total / 100000) * 100) / 100,
      recommendedContractorGrade: 'LGED Enlisted / City Corp Ward Crew',
      estimatedDurationDays: 1,
      carbonFootprintKgCo2: Math.round(volumeM3 * 85),
    };
  }

  // Full Hot-Mix RHD Standard Overhaul
  // 1. Milling / excavation of failed pavement
  items.push({
    itemCode: 'RHD-EW-02',
    description: 'Cold Milling & Removal of Damaged Bituminous Pavement to Designated Depth',
    descriptionBengali: 'ক্ষতিগ্রস্ত পিচঢালাই কর্তন ও নিষ্কাশন (কোল্ড মিলিং)',
    unit: 'm³',
    quantity: Math.round(volumeM3 * 100) / 100,
    unitRateBdt: RHD_RATES.millingExistingPavement,
    totalCostBdt: Math.round(volumeM3 * RHD_RATES.millingExistingPavement),
  });

  // 2. Base course if structural/subbase failure
  if (requiresSubbaseReconstruction) {
    const baseVolume = area * 0.15; // 150mm crushed stone base
    items.push({
      itemCode: 'RHD-BASE-04',
      description: 'Crushed Stone Aggregate Base Course (Grade-1) Compaction to 98% MDD',
      descriptionBengali: 'পাথর ভাঙা শক্ত বেস কোর্স স্থাপন ও ভাইব্রেটরি রোলার দ্বারা কম্প্যাকশন',
      unit: 'm³',
      quantity: Math.round(baseVolume * 100) / 100,
      unitRateBdt: RHD_RATES.aggregateBaseCourseGr1,
      totalCostBdt: Math.round(baseVolume * RHD_RATES.aggregateBaseCourseGr1),
    });

    if (monsoonProofingNeeded) {
      items.push({
        itemCode: 'RHD-GEO-07',
        description: 'Non-woven High Permeability Geotextile Membrane for Sub-base Drainage Barrier',
        descriptionBengali: 'উচ্চ নিষ্কাশনক্ষম জিওটেক্সটাইল মেমব্রেন স্থাপন (বর্ষাকালীন আর্দ্রতা রোধ)',
        unit: 'm²',
        quantity: Math.round(area * 1.1),
        unitRateBdt: RHD_RATES.geotextileDrainageFilter,
        totalCostBdt: Math.round(area * 1.1 * RHD_RATES.geotextileDrainageFilter),
      });
    }
  }

  // 3. Bituminous Tack Coat
  items.push({
    itemCode: 'RHD-BIT-01',
    description: 'Rapid Setting Cationic Bitumen Emulsion Tack Coat Application (0.30 kg/m²)',
    descriptionBengali: 'র‍্যাপিড সেটিং ক্যাটায়নিক বিটুমিন ইমালশন ট্যাক কোট স্প্রে',
    unit: 'm²',
    quantity: Math.round(area * 100) / 100,
    unitRateBdt: RHD_RATES.tackCoatEmulsion,
    totalCostBdt: Math.round(area * RHD_RATES.tackCoatEmulsion),
  });

  // 4. Asphalt Concrete Wearing Course
  const wearingCourseVolume = area * 0.05; // 50mm compacted thickness
  let acRate = RHD_RATES.asphaltWearingCourse40mm;
  let acDesc = 'Hot Mix Asphalt Concrete (Wearing Course 50mm) with 60/70 Grade Bitumen';
  let acDescBn = 'হট-মিক্স অ্যাসফল্ট কংক্রিট ওয়্যারিং কোর্স (৬০/৭০ গ্রেড বিটুমিন)';

  if (monsoonProofingNeeded) {
    acRate += RHD_RATES.polymerModifiedBitumenExtraPerM3;
    acDesc += ' + Polymer Modified Bitumen (PMB) Anti-Stripping Agent';
    acDescBn += ' + পলিমার মডিফায়েড বিটুমিন (বৃষ্টির পানিতে ক্ষয় প্রতিরোধক)';
  }

  items.push({
    itemCode: 'RHD-AC-05',
    description: acDesc,
    descriptionBengali: acDescBn,
    unit: 'm³',
    quantity: Math.round(wearingCourseVolume * 100) / 100,
    unitRateBdt: acRate,
    totalCostBdt: Math.round(wearingCourseVolume * acRate),
  });

  const materialsCost = items.reduce((sum, item) => sum + item.totalCostBdt, 0);

  // Machinery & labor calculation based on area scale
  const estDays = Math.max(1, Math.ceil(area / 150));
  const equipmentCost = estDays * RHD_RATES.rollerAndPaverHireDaily;
  const laborCost = estDays * RHD_RATES.skilledCrewDaily;
  const equipmentAndLabor = equipmentCost + laborCost;

  const safetyAndContingency = Math.round((materialsCost + equipmentAndLabor) * 0.10) + RHD_RATES.trafficSafetyBarriersAndSigns;
  const grandTotal = materialsCost + equipmentAndLabor + safetyAndContingency;

  let contractorGrade: 'RHD Class A' | 'RHD Class B' | 'LGED Enlisted / City Corp Ward Crew';
  if (grandTotal > 5000000 || area > 1000) {
    contractorGrade = 'RHD Class A';
  } else if (grandTotal > 800000 || area > 200) {
    contractorGrade = 'RHD Class B';
  } else {
    contractorGrade = 'LGED Enlisted / City Corp Ward Crew';
  }

  return {
    boqItems: items,
    subtotalMaterialsBdt: materialsCost,
    equipmentAndLaborBdt: equipmentAndLabor,
    contingencyAndTrafficSafetyBdt: safetyAndContingency,
    grandTotalBdt: grandTotal,
    grandTotalLakhBdt: Math.round((grandTotal / 100000) * 100) / 100,
    recommendedContractorGrade: contractorGrade,
    estimatedDurationDays: estDays,
    carbonFootprintKgCo2: Math.round(volumeM3 * 165),
  };
}
