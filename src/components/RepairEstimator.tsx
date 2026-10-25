/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { estimateRepairBudget, RepairScopeInput, BoqItem } from '../utils/budget-estimator';
import { RoadIncident } from '../data/bangladesh-roads';
import { generateBoqCsv, triggerFileDownload } from '../utils/export-helpers';
import { exportRhdPdfReport } from '../utils/pdf-exporter';

interface RepairEstimatorProps {
  initialIncident?: RoadIncident | null;
  initialDistressData?: any;
  onOpenExportModal?: () => void;
  onBoqCalculated?: (boqItems: BoqItem[], grandTotalBdt: number) => void;
}

export const RepairEstimator: React.FC<RepairEstimatorProps> = ({
  initialIncident,
  initialDistressData,
  onBoqCalculated,
}) => {
  const [distressArea, setDistressArea] = useState<number>(
    initialDistressData?.estimatedAreaSqMeters || initialIncident?.distressAreaSqMeters || 120
  );
  const [distressDepth, setDistressDepth] = useState<number>(
    initialDistressData?.estimatedDepthCm || initialIncident?.depthCm || 10
  );
  const [requiresSubbase, setRequiresSubbase] = useState<boolean>(true);
  const [monsoonProofing, setMonsoonProofing] = useState<boolean>(true);
  const [isEmergencyPatch, setIsEmergencyPatch] = useState<boolean>(false);
  const [corridorName, setCorridorName] = useState<string>(
    initialDistressData?.roadName || initialIncident?.roadName || 'Dhaka - Chattogram National Highway (N1)'
  );

  const [isGeneratingBrief, setIsGeneratingBrief] = useState<boolean>(false);
  const [tenderBrief, setTenderBrief] = useState<string | null>(null);

  // Synchronize state when initialIncident or initialDistressData changes
  useEffect(() => {
    if (initialDistressData) {
      if (initialDistressData.estimatedAreaSqMeters) {
        setDistressArea(Math.round(initialDistressData.estimatedAreaSqMeters));
      }
      if (initialDistressData.estimatedDepthCm) {
        setDistressDepth(Math.round(initialDistressData.estimatedDepthCm));
      }
      if (initialDistressData.roadName) {
        setCorridorName(initialDistressData.roadName);
      }
    } else if (initialIncident) {
      if (initialIncident.distressAreaSqMeters) {
        setDistressArea(Math.round(initialIncident.distressAreaSqMeters));
      }
      if (initialIncident.depthCm) {
        setDistressDepth(Math.round(initialIncident.depthCm));
      }
      if (initialIncident.roadName) {
        setCorridorName(initialIncident.roadName);
      }
    }
  }, [initialDistressData, initialIncident]);

  // Compute live budget
  const scopeInput: RepairScopeInput = {
    distressAreaSqMeters: distressArea,
    distressDepthAvgCm: distressDepth,
    requiresSubbaseReconstruction: requiresSubbase,
    monsoonProofingNeeded: monsoonProofing,
    emergencyColdMixPatch: isEmergencyPatch,
  };

  const budgetResult = estimateRepairBudget(scopeInput);

  // Notify parent component of current BOQ calculation for exports
  useEffect(() => {
    if (onBoqCalculated) {
      onBoqCalculated(budgetResult.boqItems, budgetResult.grandTotalBdt);
    }
  }, [budgetResult.grandTotalBdt, onBoqCalculated]);

  // Call Server-side Tender Specification generator
  const handleGenerateTenderBrief = async () => {
    setIsGeneratingBrief(true);
    try {
      const response = await fetch('/api/tender-brief', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roadData: {
            roadName: corridorName,
            location: initialIncident?.district || 'Bangladesh Highway Corridor',
            division: initialIncident?.division || 'Dhaka',
            pci: initialIncident?.pci || 36,
          },
          boqData: budgetResult,
        }),
      });

      const res = await response.json();
      setTenderBrief(res.brief);
    } catch (err) {
      console.error('Failed to generate tender brief:', err);
    } finally {
      setIsGeneratingBrief(false);
    }
  };

    // Export BOQ as CSV
  const handleExportBoqCsv = () => {
    const csv = generateBoqCsv(corridorName, budgetResult.boqItems, budgetResult.grandTotalBdt);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    triggerFileDownload(blob, `RHD_BOQ_${corridorName.replace(/[^a-zA-Z0-9]/g, '_')}.csv`);
  };

  // Export BOQ as PDF Dossier
  const handleExportBoqPdf = () => {
    exportRhdPdfReport({
      incidents: initialIncident ? [initialIncident] : [],
      selectedIncident: initialIncident || null,
      boqItems: budgetResult.boqItems,
      boqTotalBdt: budgetResult.grandTotalBdt,
    });
  };

  // Export All BOQ Formats
  const handleExportBoqAll = async () => {
    handleExportBoqCsv();
    await new Promise((r) => setTimeout(r, 400));
    handleExportBoqPdf();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">
            RHD Repair Intelligence & Bill of Quantities (BOQ) Estimator
          </h2>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl">
            Compliant with Roads & Highways Department (RHD) Bangladesh Schedule of Rates. Calculates precise asphalt tonnage, geotextile sub-base filtration, and labor logistics in Bangladeshi Taka (BDT ৳).
          </p>
        </div>

        <div className="text-right bg-slate-950 border border-slate-800 px-4 py-2.5 rounded-xl">
          <div className="text-[11px] text-slate-400 font-medium">Estimated Project Budget</div>
          <div className="text-2xl font-black font-mono text-emerald-400 tabular-nums">
            ৳ {budgetResult.grandTotalLakhBdt.toFixed(2)} Lakh
          </div>
          <div className="text-[10px] text-slate-500 font-mono tabular-nums">
            (৳ {budgetResult.grandTotalBdt.toLocaleString('en-IN')} BDT)
          </div>
        </div>
      </div>

      {/* Main Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Interactive Parameters */}
        <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-5">
          <div className="border-b border-slate-800 pb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">Project Engineering Parameters</h3>
            <span className="text-xs font-mono text-emerald-400">RHD Rate-Book 2026</span>
          </div>

          <div>
            <label className="text-xs text-slate-300 font-medium block mb-1">
              Corridor / Highway Section
            </label>
            <input
              type="text"
              value={corridorName}
              onChange={(e) => setCorridorName(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 font-medium"
            />
          </div>

          {/* Damaged Area Slider */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-300">Damaged Surface Area</span>
              <span className="font-mono font-bold text-emerald-400 tabular-nums text-sm">
                {distressArea} m²
              </span>
            </div>
            <input
              type="range"
              min="10"
              max="1500"
              step="10"
              value={distressArea}
              onChange={(e) => setDistressArea(Number(e.target.value))}
              className="w-full accent-emerald-400 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-500 font-mono">
              <span>10 m² (Spot Patch)</span>
              <span>500 m² (Section Overhaul)</span>
              <span>1500 m² (Kilometer Resurface)</span>
            </div>
          </div>

          {/* Distress Depth Slider */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-300">Pothole / Rutting Depth</span>
              <span className="font-mono font-bold text-emerald-400 tabular-nums text-sm">
                {distressDepth} cm
              </span>
            </div>
            <input
              type="range"
              min="2"
              max="25"
              step="1"
              value={distressDepth}
              onChange={(e) => setDistressDepth(Number(e.target.value))}
              className="w-full accent-emerald-400 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-500 font-mono">
              <span>2 cm (Surface Scalp)</span>
              <span>10 cm (Full Wearing Depth)</span>
              <span>25 cm (Sub-base Breach)</span>
            </div>
          </div>

          {/* Engineering Options Toggles */}
          <div className="space-y-3 pt-2 border-t border-slate-800">
            <div className="text-xs font-semibold text-slate-400">Rehabilitation Strategy</div>

            {/* Repair Type: Emergency vs Full */}
            <div className="flex items-center justify-between p-3 rounded-lg bg-slate-950 border border-slate-800">
              <div>
                <div className="text-xs font-medium text-white">Emergency Cold-Mix Patch</div>
                <div className="text-[11px] text-slate-400">Immediate 24h hazard mitigation with cold-asphalt</div>
              </div>
              <input
                type="checkbox"
                checked={isEmergencyPatch}
                onChange={(e) => setIsEmergencyPatch(e.target.checked)}
                className="w-4 h-4 accent-emerald-400 cursor-pointer"
              />
            </div>

            {/* Sub-base reconstruction */}
            <div className="flex items-center justify-between p-3 rounded-lg bg-slate-950 border border-slate-800">
              <div>
                <div className="text-xs font-medium text-white">Reconstruct Granular Sub-base</div>
                <div className="text-[11px] text-slate-400">Excavate to 150mm Crushed Stone Base (Grade-1)</div>
              </div>
              <input
                type="checkbox"
                disabled={isEmergencyPatch}
                checked={requiresSubbase && !isEmergencyPatch}
                onChange={(e) => setRequiresSubbase(e.target.checked)}
                className="w-4 h-4 accent-emerald-400 cursor-pointer disabled:opacity-40"
              />
            </div>

            {/* Monsoon proofing */}
            <div className="flex items-center justify-between p-3 rounded-lg bg-slate-950 border border-slate-800">
              <div>
                <div className="text-xs font-medium text-white">Monsoon Resilience Package</div>
                <div className="text-[11px] text-slate-400">Polymer Modified Bitumen (PMB) + Geotextile Membrane</div>
              </div>
              <input
                type="checkbox"
                disabled={isEmergencyPatch}
                checked={monsoonProofing && !isEmergencyPatch}
                onChange={(e) => setMonsoonProofing(e.target.checked)}
                className="w-4 h-4 accent-emerald-400 cursor-pointer disabled:opacity-40"
              />
            </div>
          </div>

          {/* Quick Telemetry KPI cards */}
          <div className="grid grid-cols-3 gap-2 pt-1">
            <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 text-center">
              <div className="text-[10px] text-slate-400">Duration</div>
              <div className="text-xs font-bold font-mono text-white mt-0.5 tabular-nums">
                {budgetResult.estimatedDurationDays} Days
              </div>
            </div>
            <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 text-center">
              <div className="text-[10px] text-slate-400">Contractor Grade</div>
              <div className="text-[11px] font-bold text-amber-400 mt-0.5 truncate">
                {budgetResult.recommendedContractorGrade}
              </div>
            </div>
            <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 text-center">
              <div className="text-[10px] text-slate-400">Carbon Footprint</div>
              <div className="text-xs font-bold font-mono text-sky-400 mt-0.5 tabular-nums">
                {budgetResult.carbonFootprintKgCo2} kg
              </div>
            </div>
          </div>

          {/* Tender Specification CTA */}
          <button
            onClick={handleGenerateTenderBrief}
            disabled={isGeneratingBrief}
            className="w-full py-2.5 px-4 text-xs font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 active:bg-emerald-500 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
          >
            {isGeneratingBrief ? 'Drafting Technical Tender Brief...' : 'Generate Official RHD Tender Specification'}
          </button>
        </div>

        {/* Right Column: Itemized BOQ Table */}
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div>
              <h3 className="text-sm font-bold text-white">Itemized Bill of Quantities (BOQ)</h3>
              <p className="text-[11px] text-slate-400">Schedule of Rates reference: RHD-SR-BD</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleExportBoqCsv}
                className="px-2.5 py-1 text-xs font-medium text-slate-300 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-md cursor-pointer transition-colors"
                title="Export BOQ as CSV Spreadsheet"
              >
                CSV
              </button>
              <button
                onClick={handleExportBoqPdf}
                className="px-2.5 py-1 text-xs font-medium text-emerald-400 bg-slate-950 hover:bg-slate-800 border border-emerald-500/40 rounded-md cursor-pointer transition-colors"
                title="Export official RHD PDF Dossier"
              >
                PDF
              </button>
              <button
                onClick={handleExportBoqAll}
                className="px-3 py-1 text-xs font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 active:bg-emerald-500 rounded-md cursor-pointer transition-colors shadow-sm"
                title="Export BOQ in all formats"
              >
                Export BOQ (All)
              </button>
            </div>
          </div>

          {/* High Density Table */}
          <div className="overflow-x-auto border border-slate-800 rounded-lg">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 text-slate-400 font-mono text-[11px] border-b border-slate-800">
                <tr>
                  <th className="py-2.5 px-3">Item Code</th>
                  <th className="py-2.5 px-3">Description & Material</th>
                  <th className="py-2.5 px-3 text-right">Qty</th>
                  <th className="py-2.5 px-3 text-right">Unit Rate (৳)</th>
                  <th className="py-2.5 px-3 text-right">Total (৳)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {budgetResult.boqItems.map((item, idx) => (
                  <tr key={idx} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-2.5 px-3 font-mono font-medium text-emerald-400 whitespace-nowrap">
                      {item.itemCode}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="text-white font-medium">{item.description}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{item.descriptionBengali}</div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-200 whitespace-nowrap">
                      {item.quantity} {item.unit}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-300 whitespace-nowrap">
                      ৳ {item.unitRateBdt.toLocaleString('en-IN')}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-white whitespace-nowrap">
                      ৳ {item.totalCostBdt.toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Subtotal & Summary lines */}
          <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 space-y-2 text-xs">
            <div className="flex justify-between text-slate-400">
              <span>Subtotal Materials:</span>
              <span className="font-mono text-slate-200 tabular-nums">
                ৳ {budgetResult.subtotalMaterialsBdt.toLocaleString('en-IN')}
              </span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Equipment (Roller & Paver) + Skilled Labor:</span>
              <span className="font-mono text-slate-200 tabular-nums">
                ৳ {budgetResult.equipmentAndLaborBdt.toLocaleString('en-IN')}
              </span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Traffic Safety Barriers, Flaggers & Contingency (10%):</span>
              <span className="font-mono text-slate-200 tabular-nums">
                ৳ {budgetResult.contingencyAndTrafficSafetyBdt.toLocaleString('en-IN')}
              </span>
            </div>
            <div className="flex justify-between text-white font-bold text-sm pt-2 border-t border-slate-800">
              <span>Grand Total Estimated Cost:</span>
              <span className="font-mono text-emerald-400 tabular-nums">
                ৳ {budgetResult.grandTotalBdt.toLocaleString('en-IN')} BDT
              </span>
            </div>
          </div>

          {/* Tender Specification Document Drawer / Panel if generated */}
          {tenderBrief && (
            <div className="mt-4 p-4 bg-slate-950 border border-emerald-500/40 rounded-xl space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider font-mono">
                  Official RHD Technical Specification
                </span>
                <button
                  onClick={() => window.print()}
                  className="px-2.5 py-1 text-[11px] font-semibold text-slate-200 bg-slate-800 hover:bg-slate-700 rounded cursor-pointer"
                >
                  Print / Export PDF
                </button>
              </div>
              <div className="prose prose-invert prose-xs max-h-[350px] overflow-y-auto text-xs text-slate-300 space-y-2 leading-relaxed bg-slate-900/80 p-3 rounded-lg border border-slate-800 font-sans whitespace-pre-line">
                {tenderBrief}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
