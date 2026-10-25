/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateReportSummary, generateIncidentsCsv, generateBoqCsv } from './export-helpers';
import { INITIAL_ROAD_INCIDENTS } from '../data/bangladesh-roads';
import { estimateRepairBudget } from './budget-estimator';

test('calculateReportSummary accurately computes counts and totals', () => {
  const summary = calculateReportSummary(INITIAL_ROAD_INCIDENTS);

  assert.equal(summary.totalCount, INITIAL_ROAD_INCIDENTS.length);
  assert.ok(summary.criticalCount > 0, 'Should have critical incidents');
  assert.ok(summary.totalBudgetBdt > 0, 'Total budget should be positive');
  assert.ok(summary.totalBudgetLakhBdt > 0, 'Total budget in lakhs should be positive');
  assert.equal(
    summary.criticalCount + summary.poorCount + summary.fairGoodCount,
    INITIAL_ROAD_INCIDENTS.length,
    'Sum of tiers must equal total count'
  );
  assert.ok(summary.divisionCounts['Dhaka'] > 0, 'Dhaka division should be represented');
});

test('generateIncidentsCsv outputs valid RFC-4180 CSV with UTF-8 BOM', () => {
  const csv = generateIncidentsCsv(INITIAL_ROAD_INCIDENTS);

  // Must begin with UTF-8 BOM
  assert.ok(csv.startsWith('\uFEFF'), 'CSV must start with UTF-8 BOM');

  // Must contain essential column headers
  assert.ok(csv.includes('"Ticket ID"'));
  assert.ok(csv.includes('"Road Name (EN)"'));
  assert.ok(csv.includes('"PCI Score"'));
  assert.ok(csv.includes('"Estimated Budget (BDT)"'));

  // Must contain rows for each incident
  for (const item of INITIAL_ROAD_INCIDENTS) {
    assert.ok(csv.includes(item.id), `CSV must contain ticket id ${item.id}`);
  }
});

test('generateBoqCsv produces valid itemized cost table with metadata and totals', () => {
  const boq = estimateRepairBudget({
    distressAreaSqMeters: 100,
    distressDepthAvgCm: 8,
    requiresSubbaseReconstruction: true,
    monsoonProofingNeeded: true,
    emergencyColdMixPatch: false,
  });

  const csv = generateBoqCsv('Dhaka-Chattogram Highway (N1)', boq.boqItems, boq.grandTotalBdt);

  assert.ok(csv.startsWith('\uFEFF'));
  assert.ok(csv.includes('Dhaka-Chattogram Highway (N1)'));
  assert.ok(csv.includes('"Item Code"'));
  assert.ok(csv.includes('RHD-AC-05'));
  assert.ok(csv.includes('"Grand Total Estimated Cost"'));
  assert.ok(csv.includes(String(boq.grandTotalBdt)));
});
