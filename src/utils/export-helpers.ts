/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { RoadIncident } from '../data/bangladesh-roads';
import { BoqItem } from './budget-estimator';

export interface ReportSummary {
  totalCount: number;
  criticalCount: number; // PCI < 40
  poorCount: number;     // PCI 40-59
  fairGoodCount: number; // PCI 60+
  inRepairCount: number;
  totalBudgetBdt: number;
  totalBudgetLakhBdt: number;
  divisionCounts: Record<string, number>;
  distressCounts: Record<string, number>;
}

/**
 * Calculates aggregated summary metrics from a set of road incidents.
 */
export function calculateReportSummary(incidents: RoadIncident[]): ReportSummary {
  let criticalCount = 0;
  let poorCount = 0;
  let fairGoodCount = 0;
  let inRepairCount = 0;
  let totalBudgetBdt = 0;

  const divisionCounts: Record<string, number> = {};
  const distressCounts: Record<string, number> = {};

  for (const item of incidents) {
    if (item.pci < 40) {
      criticalCount++;
    } else if (item.pci < 60) {
      poorCount++;
    } else {
      fairGoodCount++;
    }

    if (item.status === 'In Repair') {
      inRepairCount++;
    }

    totalBudgetBdt += item.estimatedBudgetBdt;

    divisionCounts[item.division] = (divisionCounts[item.division] || 0) + 1;
    distressCounts[item.primaryDistress] = (distressCounts[item.primaryDistress] || 0) + 1;
  }

  return {
    totalCount: incidents.length,
    criticalCount,
    poorCount,
    fairGoodCount,
    inRepairCount,
    totalBudgetBdt,
    totalBudgetLakhBdt: Math.round((totalBudgetBdt / 100000) * 100) / 100,
    divisionCounts,
    distressCounts,
  };
}

/**
 * Escapes a single CSV cell value according to RFC-4180.
 */
function escapeCsvCell(val: string | number | undefined | null): string {
  if (val === undefined || val === null) return '""';
  const str = String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return `"${str}"`;
}

/**
 * Generates an RFC-4180 compliant CSV string with UTF-8 BOM for RHD Incident Data.
 */
export function generateIncidentsCsv(incidents: RoadIncident[]): string {
  const headers = [
    'Ticket ID',
    'Highway Code',
    'Road Name (EN)',
    'Road Name (BN)',
    'Division',
    'District',
    'Location / Chainage',
    'Latitude',
    'Longitude',
    'PCI Score',
    'Condition Rating',
    'Primary Distress',
    'Damaged Area (m2)',
    'Depth (cm)',
    'Daily Traffic (PCU/day)',
    'Monsoon Flood Risk',
    'Status (EN)',
    'Status (BN)',
    'Estimated Budget (BDT)',
    'Estimated Budget (Lakh BDT)',
    'Responsible RHD Division',
    'Verified Inspector',
    'Reported Date',
    'Root Cause Diagnostics',
  ];

  const rows = incidents.map((item) => [
    escapeCsvCell(item.id),
    escapeCsvCell(item.highwayCode),
    escapeCsvCell(item.roadName),
    escapeCsvCell(item.roadNameBengali),
    escapeCsvCell(item.division),
    escapeCsvCell(item.district),
    escapeCsvCell(item.locationDetails),
    escapeCsvCell(item.coordinates[0]),
    escapeCsvCell(item.coordinates[1]),
    escapeCsvCell(item.pci),
    escapeCsvCell(item.conditionRating),
    escapeCsvCell(item.primaryDistress),
    escapeCsvCell(item.distressAreaSqMeters),
    escapeCsvCell(item.depthCm),
    escapeCsvCell(item.dailyTrafficPcu),
    escapeCsvCell(item.monsoonFloodRisk),
    escapeCsvCell(item.status),
    escapeCsvCell(item.statusBengali),
    escapeCsvCell(item.estimatedBudgetBdt),
    escapeCsvCell(Math.round((item.estimatedBudgetBdt / 100000) * 100) / 100),
    escapeCsvCell(item.rhdDivisionInCharge),
    escapeCsvCell(item.verifiedInspector),
    escapeCsvCell(item.reportedDate),
    escapeCsvCell(item.rootCause),
  ]);

  // Include UTF-8 BOM (\uFEFF) so Excel opens Bengali and English characters flawlessly
  return '\uFEFF' + [headers.map((h) => `"${h}"`).join(','), ...rows.map((r) => r.join(','))].join('\r\n');
}

/**
 * Generates an RFC-4180 compliant CSV string for Bill of Quantities (BOQ).
 */
export function generateBoqCsv(
  roadName: string,
  boqItems: BoqItem[],
  grandTotalBdt: number
): string {
  const metadata = [
    `"Project Corridor","${roadName.replace(/"/g, '""')}"`,
    `"Standard Reference","RHD Bangladesh Schedule of Rates"`,
    `"Export Timestamp","${new Date().toISOString()}"`,
    '',
  ];

  const headers = [
    'Item Code',
    'Description (EN)',
    'Description (BN)',
    'Unit',
    'Quantity',
    'Unit Rate (BDT)',
    'Total Cost (BDT)',
  ];

  const rows = boqItems.map((item) => [
    escapeCsvCell(item.itemCode),
    escapeCsvCell(item.description),
    escapeCsvCell(item.descriptionBengali),
    escapeCsvCell(item.unit),
    escapeCsvCell(item.quantity),
    escapeCsvCell(item.unitRateBdt),
    escapeCsvCell(item.totalCostBdt),
  ]);

  const totalRow = [
    '"TOTAL"',
    '"Grand Total Estimated Cost"',
    '""',
    '""',
    '""',
    '""',
    escapeCsvCell(grandTotalBdt),
  ];

  return (
    '\uFEFF' +
    [
      ...metadata,
      headers.map((h) => `"${h}"`).join(','),
      ...rows.map((r) => r.join(',')),
      totalRow.join(','),
    ].join('\r\n')
  );
}

/**
 * Initiates a browser file download for a Blob or text content.
 */
export function triggerFileDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
