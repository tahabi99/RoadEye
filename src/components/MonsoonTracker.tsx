/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';

interface BasinRisk {
  name: string;
  nameBengali: string;
  division: string;
  riskLevel: 'Extreme' | 'High' | 'Moderate';
  waterLoggingHoursAvg: number;
  criticalHighway: string;
  pavementStrippingRate: string;
  recommendedMitigation: string;
  soilDrainageIndex: number; // 0-100
}

const RIVER_BASINS: BasinRisk[] = [
  {
    name: 'Meghna Estuary & Noakhali Coastal Polder Zone',
    nameBengali: 'মেঘনা মোহনা ও নোয়াখালী উপকূলীয় পোল্ডার এলাকা',
    division: 'Noakhali',
    riskLevel: 'Extreme',
    waterLoggingHoursAvg: 54,
    criticalHighway: 'Z1432 (Basurhat - Companiganj) & Z1435 (Subarnachar)',
    pavementStrippingRate: 'Severe (Saline tidal surge dissolves bitumen adhesion)',
    recommendedMitigation: 'Elevated subgrade with non-woven needle-punched geotextile separation layer and concrete edge curbs.',
    soilDrainageIndex: 24,
  },
  {
    name: 'Dhaka Metropolitan Low-Lying Wards & DND Catchment',
    nameBengali: 'ঢাকা মহানগর নিম্নভূমি ও ডিএনডি নিষ্কাশন এলাকা',
    division: 'Dhaka',
    riskLevel: 'Extreme',
    waterLoggingHoursAvg: 22,
    criticalHighway: 'DNCC-A1 (Begum Rokeya Sarani) & Pragati Sarani',
    pavementStrippingRate: 'Rapid (Surface cavitation under heavy bus axles)',
    recommendedMitigation: 'Reinforced RCC box culvert discharge connection with 3% pavement cross-slope camber.',
    soilDrainageIndex: 32,
  },
  {
    name: 'Noakhali Khal & Maijdee Municipal Basin',
    nameBengali: 'নোয়াখালী খাল ও মাইজদী পৌর নিষ্কাশন অববাহিকা',
    division: 'Noakhali',
    riskLevel: 'High',
    waterLoggingHoursAvg: 36,
    criticalHighway: 'R140 (Maijdee Court Main Road Corridor)',
    pavementStrippingRate: 'High (Bitumen stripping from waterlogged brick sub-base)',
    recommendedMitigation: 'Excavation of silted municipal outfalls with Stone Matrix Asphalt (SMA) wearing course.',
    soilDrainageIndex: 28,
  },
  {
    name: 'Buriganga - Turag - Balu River Floodplain',
    nameBengali: 'বুড়িগঙ্গা-তুরাগ-বালু নদী প্লাবনভূমি করিডোর',
    division: 'Dhaka',
    riskLevel: 'High',
    waterLoggingHoursAvg: 18,
    criticalHighway: 'N1 (Kanchpur Shimrail) & N8 (Keraniganj Link)',
    pavementStrippingRate: 'High (Industrial runoff chemical degradation)',
    recommendedMitigation: 'Polymer modified bitumen (PMB Grade 60/70) with open-graded friction course.',
    soilDrainageIndex: 42,
  },
  {
    name: 'Begumganj - Chaumuhani Railway Drainage Depression',
    nameBengali: 'বেগমগঞ্জ-চৌমুহনী রেলওয়ে নিষ্কাশন নিম্নভূমি',
    division: 'Noakhali',
    riskLevel: 'Extreme',
    waterLoggingHoursAvg: 44,
    criticalHighway: 'N104 (Feni - Chaumuhani Highway Junction)',
    pavementStrippingRate: 'Severe (Sub-base liquefaction under overloaded freight)',
    recommendedMitigation: 'Cement-stabilized crushed stone base with perforated subsurface edge french drains.',
    soilDrainageIndex: 20,
  },
];

export const MonsoonTracker: React.FC = () => {
  const [selectedBasin, setSelectedBasin] = useState<BasinRisk>(RIVER_BASINS[0]);
  const [monsoonMonth, setMonsoonMonth] = useState<'June' | 'July' | 'August' | 'September' | 'October'>('July');

  return (
    <div className="space-y-6">
      {/* Overview Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">
            Monsoon Pavement Vulnerability & Hydrological Risk Intelligence
          </h2>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl">
            In Bangladesh, prolonged water inundation during the Southwest Monsoon causes 74% of premature asphalt failures. This module forecasts bitumen stripping and sub-base softening across major river catchments.
          </p>
        </div>

        {/* Month selector */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-950 rounded-lg border border-slate-800">
          {(['June', 'July', 'August', 'September', 'October'] as const).map((m) => (
            <button
              key={m}
              onClick={() => setMonsoonMonth(m)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                monsoonMonth === m
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* Grid: Basin Cards & Deep-Dive Telemetry */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Basin List */}
        <div className="lg:col-span-5 space-y-3">
          <div className="text-xs font-semibold text-slate-300">
            Critical Vulnerability Zones (Waterlogging & Scour)
          </div>

          <div className="space-y-2">
            {RIVER_BASINS.map((basin) => (
              <button
                key={basin.name}
                onClick={() => setSelectedBasin(basin)}
                className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                  selectedBasin.name === basin.name
                    ? 'bg-slate-800/90 border-emerald-500 text-white shadow-md'
                    : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:bg-slate-800/40'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">{basin.name}</span>
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold ${
                      basin.riskLevel === 'Extreme'
                        ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                        : basin.riskLevel === 'High'
                        ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                        : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                    }`}
                  >
                    {basin.riskLevel} Risk
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 mt-1">{basin.nameBengali}</div>
                <div className="flex items-center gap-3 mt-2 text-[11px] text-slate-400 font-mono">
                  <span>Corridor: {basin.criticalHighway}</span>
                  <span>·</span>
                  <span>Submersion: ~{basin.waterLoggingHoursAvg}h</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Selected Basin Detail & Civil Engineering Prescription */}
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-5">
          <div className="border-b border-slate-800 pb-3 flex items-start justify-between">
            <div>
              <span className="text-xs font-mono text-emerald-400 uppercase">
                {selectedBasin.division} Division · Hydrological Corridor
              </span>
              <h3 className="text-lg font-bold text-white mt-0.5">
                {selectedBasin.name}
              </h3>
              <p className="text-xs text-slate-400">{selectedBasin.nameBengali}</p>
            </div>
            <div className="text-right">
              <div className="text-xs text-slate-400 font-mono">Drainage Index</div>
              <div className="text-xl font-bold font-mono text-rose-400 tabular-nums">
                {selectedBasin.soilDrainageIndex}/100
              </div>
            </div>
          </div>

          {/* Stats Bar */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 text-center">
              <div className="text-[10px] text-slate-400">Peak Submersion</div>
              <div className="text-sm font-bold font-mono text-rose-400 mt-0.5 tabular-nums">
                {selectedBasin.waterLoggingHoursAvg} Hours
              </div>
            </div>
            <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 text-center">
              <div className="text-[10px] text-slate-400">Bitumen Degradation</div>
              <div className="text-xs font-bold font-mono text-amber-400 mt-0.5 truncate">
                Accelerated
              </div>
            </div>
            <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 text-center">
              <div className="text-[10px] text-slate-400">Season Window</div>
              <div className="text-xs font-bold font-mono text-emerald-400 mt-0.5">
                {monsoonMonth} 2026
              </div>
            </div>
          </div>

          {/* Moisture Stripping Mechanics */}
          <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-4 space-y-1.5">
            <div className="text-xs font-semibold text-rose-400">
              Pavement Stripping & Hydrodynamic Pumping Dynamics
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              {selectedBasin.pavementStrippingRate}. When heavy freight tires roll over waterlogged asphalt, water trapped in microscopic pores is forced under high hydraulic pore pressure (up to 400 kPa), stripping the bitumen film directly off the stone aggregate surface and disintegrating the pavement matrix.
            </p>
          </div>

          {/* Engineering Mitigation Prescription */}
          <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-4 space-y-1.5">
            <div className="text-xs font-semibold text-emerald-400">
              RHD Standard Monsoon Resilience Specification
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              {selectedBasin.recommendedMitigation}
            </p>
          </div>

          {/* Best Practices Checklist for Bangladesh Monsoons */}
          <div className="border-t border-slate-800 pt-3 space-y-2">
            <div className="text-xs font-semibold text-slate-300">
              Pre-Monsoon Preparedness Protocol (RHD Circular)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-400">
              <div className="bg-slate-950 p-2.5 rounded border border-slate-800/80 flex items-start gap-2">
                <span className="text-emerald-400 font-mono font-bold">01.</span>
                <span>Clear all roadside drains and culvert outfalls before June 1.</span>
              </div>
              <div className="bg-slate-950 p-2.5 rounded border border-slate-800/80 flex items-start gap-2">
                <span className="text-emerald-400 font-mono font-bold">02.</span>
                <span>Seal all alligator hairline cracks with polymer crack sealant.</span>
              </div>
              <div className="bg-slate-950 p-2.5 rounded border border-slate-800/80 flex items-start gap-2">
                <span className="text-emerald-400 font-mono font-bold">03.</span>
                <span>Deploy emergency cold-mix stockpiles to every Upazila depot.</span>
              </div>
              <div className="bg-slate-950 p-2.5 rounded border border-slate-800/80 flex items-start gap-2">
                <span className="text-emerald-400 font-mono font-bold">04.</span>
                <span>Enforce 10-ton axle load limit stations along N1 & N8 during floods.</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
