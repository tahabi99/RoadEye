/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { calculatePCI, calculatePriorityIndex } from './pci-calculator';

test('calculatePCI returns 100 for zero distresses', () => {
  const result = calculatePCI({
    sampleAreaSqMeters: 200,
    distresses: [],
  });
  assert.equal(result.pci, 100);
  assert.equal(result.conditionRating, 'Good');
  assert.equal(result.totalDeduct, 0);
});

test('calculatePCI calculates reasonable deduction for deep pothole', () => {
  const result = calculatePCI({
    sampleAreaSqMeters: 100,
    distresses: [
      {
        type: 'pothole_deep',
        severity: 'critical',
        affectedAreaSqMeters: 5,
        depthCm: 14,
      },
    ],
  });

  // Deep critical pothole should drop PCI into Poor or Very Poor
  assert.ok(result.pci < 60, `Expected PCI < 60, got ${result.pci}`);
  assert.ok(result.totalDeduct > 30, `Expected totalDeduct > 30, got ${result.totalDeduct}`);
});

test('calculatePriorityIndex assigns P1 Critical for low PCI on national highway', () => {
  const result = calculatePriorityIndex({
    pci: 28,
    roadClass: 'national_highway',
    dailyTrafficPcu: 45000,
    monsoonFloodRisk: 'high',
    publicTransitRoute: true,
  });

  assert.equal(result.priorityTier, 'P1 - Critical (24h)');
  assert.equal(result.targetResponseHours, 24);
  assert.ok(result.priorityScore >= 80);
});

test('calculatePriorityIndex assigns lower priority for high PCI rural road', () => {
  const result = calculatePriorityIndex({
    pci: 82,
    roadClass: 'rural_feeder',
    dailyTrafficPcu: 800,
    monsoonFloodRisk: 'low',
    publicTransitRoute: false,
  });

  assert.equal(result.priorityTier, 'P4 - Routine');
  assert.equal(result.targetResponseHours, 2160);
});
