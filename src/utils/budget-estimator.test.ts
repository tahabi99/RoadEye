/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { estimateRepairBudget } from './budget-estimator';

test('estimateRepairBudget calculates emergency cold mix patch correctly', () => {
  const result = estimateRepairBudget({
    distressAreaSqMeters: 10,
    distressDepthAvgCm: 8,
    requiresSubbaseReconstruction: false,
    monsoonProofingNeeded: false,
    emergencyColdMixPatch: true,
  });

  assert.equal(result.boqItems.length, 1);
  assert.equal(result.boqItems[0].itemCode, 'RHD-EMERGENCY-01');
  assert.equal(result.estimatedDurationDays, 1);
  assert.ok(result.grandTotalBdt > 0);
  assert.ok(result.grandTotalLakhBdt > 0);
});

test('estimateRepairBudget includes subbase and geotextile when monsoonProofingNeeded is true', () => {
  const result = estimateRepairBudget({
    distressAreaSqMeters: 250,
    distressDepthAvgCm: 12,
    requiresSubbaseReconstruction: true,
    monsoonProofingNeeded: true,
    emergencyColdMixPatch: false,
  });

  // Must include milling, aggregate base, geotextile, tack coat, and wearing course with PMB
  const itemCodes = result.boqItems.map((i) => i.itemCode);
  assert.ok(itemCodes.includes('RHD-EW-02'), 'Should include milling');
  assert.ok(itemCodes.includes('RHD-BASE-04'), 'Should include aggregate base course');
  assert.ok(itemCodes.includes('RHD-GEO-07'), 'Should include geotextile membrane');
  assert.ok(itemCodes.includes('RHD-BIT-01'), 'Should include tack coat');
  assert.ok(itemCodes.includes('RHD-AC-05'), 'Should include wearing course');

  assert.ok(result.grandTotalBdt > 500000);
  assert.equal(result.recommendedContractorGrade, 'RHD Class B');
});
