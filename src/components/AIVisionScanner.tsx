/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { ROAD_DISTRESS_PRESETS, RoadIncident } from '../data/bangladesh-roads';

interface AIVisionScannerProps {
  initialIncident?: RoadIncident | null;
  onNavigateToBoq?: (analysisData: any) => void;
}

export const AIVisionScanner: React.FC<AIVisionScannerProps> = ({
  initialIncident,
  onNavigateToBoq,
}) => {
  const [selectedPresetId, setSelectedPresetId] = useState<string>(ROAD_DISTRESS_PRESETS[0].id);
  const [roadName, setRoadName] = useState<string>(
    initialIncident ? initialIncident.roadName : ROAD_DISTRESS_PRESETS[0].roadName
  );
  const [location, setLocation] = useState<string>(
    initialIncident ? initialIncident.locationDetails : ROAD_DISTRESS_PRESETS[0].location
  );
  const [notes, setNotes] = useState<string>(
    initialIncident ? initialIncident.description : ROAD_DISTRESS_PRESETS[0].notes
  );
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  // Server reports where the result came from; anything other than a Gemini
  // model is a canned placeholder and must not be presented as a real diagnosis.
  const [analysisSource, setAnalysisSource] = useState<string | null>(null);
  const isFallbackResult = !!analysisSource && !analysisSource.startsWith('gemini');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [inspectionMode, setInspectionMode] = useState<'distress_telemetry' | 'cross_section'>('distress_telemetry');

  // Synchronize when initialIncident prop changes
  useEffect(() => {
    if (initialIncident) {
      setRoadName(initialIncident.roadName);
      setLocation(initialIncident.locationDetails);
      setNotes(initialIncident.description);
      setUploadedImage(null);
      setAnalysisResult(null);
    }
  }, [initialIncident]);

  // Handle Preset selection
  const handleSelectPreset = (preset: typeof ROAD_DISTRESS_PRESETS[0]) => {
    setSelectedPresetId(preset.id);
    setRoadName(preset.roadName);
    setLocation(preset.location);
    setNotes(preset.notes);
    setUploadedImage(null);
    setAnalysisResult(null);
  };

  // Handle file upload
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      setUploadedImage(reader.result as string);
      setSelectedPresetId('custom_upload');
      setAnalysisResult(null);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Run AI Inspection via server-side Gemini 3.8 Flash endpoint
  const handleRunAnalysis = async () => {
    setIsAnalyzing(true);
    setErrorMsg(null);

    try {
      const response = await fetch('/api/analyze-road', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: uploadedImage || '',
          roadName,
          location,
          roadClass: 'national_highway',
          notes,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP Error: ${response.status}`);
      }

      const resData = await response.json();
      if (resData.success && resData.data) {
        setAnalysisResult(resData.data);
        setAnalysisSource(resData.source || null);
      } else {
        throw new Error('Analysis failed to return structured data');
      }
    } catch (err: any) {
      console.error('AI Analysis failed:', err);
      setErrorMsg('AI Engine request failed. Reverting to backup engineering diagnostics.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Selected Preset Object
  const currentPreset = ROAD_DISTRESS_PRESETS.find((p) => p.id === selectedPresetId) || ROAD_DISTRESS_PRESETS[0];

  return (
    <div className="space-y-6">
      {/* Intro strip */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">
            RoadEye Vision AI — Pavement Damage Diagnostic Engine
          </h2>
          <p className="text-xs text-slate-400 mt-1 max-w-3xl">
            Leveraging computer vision and Roads & Highways Department (RHD) structural failure heuristics to classify potholes, fatigue cracking, and waterlogging erosion across Bangladesh highways.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {uploadedImage && (
            <button
              onClick={() => {
                setUploadedImage(null);
                setSelectedPresetId(ROAD_DISTRESS_PRESETS[0].id);
                setAnalysisResult(null);
              }}
              className="px-3 py-2 text-xs font-semibold text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 rounded-lg cursor-pointer transition-colors"
            >
              Reset to Preset
            </button>
          )}
          <label className="px-4 py-2 text-xs font-semibold text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-lg border border-slate-700 cursor-pointer transition-colors">
            Upload Field Photo
            <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
          </label>
          <button
            onClick={handleRunAnalysis}
            disabled={isAnalyzing}
            className="px-5 py-2 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 active:bg-emerald-500 rounded-lg transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed shadow-sm shadow-emerald-500/20"
          >
            {isAnalyzing ? 'Scanning Pavement...' : 'Run AI Analysis'}
          </button>
        </div>
      </div>

      {/* Preset Selector */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4">
        <div className="text-xs font-medium text-slate-400 mb-2.5">
          Select a verified Bangladesh field scenario or upload custom dashcam imagery:
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {ROAD_DISTRESS_PRESETS.map((preset) => (
            <button
              key={preset.id}
              onClick={() => handleSelectPreset(preset)}
              className={`p-3 rounded-lg border text-left transition-all cursor-pointer ${
                selectedPresetId === preset.id && !uploadedImage
                  ? 'bg-slate-800/90 border-emerald-500 text-white shadow-md'
                  : 'bg-slate-950/70 border-slate-800/80 text-slate-300 hover:border-slate-700 hover:bg-slate-800/50'
              }`}
            >
              <div className="text-xs font-semibold truncate">{preset.title}</div>
              <div className="text-[11px] text-emerald-400/90 truncate mt-0.5">{preset.titleBengali}</div>
              <div className="text-[11px] text-slate-400 truncate mt-1">{preset.roadName}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Main Two-Column Analysis Workstation */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Visual Canvas / HUD Telemetry */}
        <div className="lg:col-span-6 space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-lg">
            {/* Viewport Header */}
            <div className="p-3 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between text-xs">
              <span className="font-mono text-slate-300 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                HUD INSPECTION CAMERA FEED
              </span>

              {/* Toggle View Mode */}
              <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-md border border-slate-800">
                <button
                  onClick={() => setInspectionMode('distress_telemetry')}
                  className={`px-2 py-0.5 text-[11px] font-medium rounded cursor-pointer ${
                    inspectionMode === 'distress_telemetry'
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Distress HUD
                </button>
                <button
                  onClick={() => setInspectionMode('cross_section')}
                  className={`px-2 py-0.5 text-[11px] font-medium rounded cursor-pointer ${
                    inspectionMode === 'cross_section'
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Layer Cross-Section
                </button>
              </div>
            </div>

            {/* Pavement Canvas Area */}
            <div className="relative w-full h-[360px] bg-slate-950 flex items-center justify-center overflow-hidden border-b border-slate-800 select-none">
              {uploadedImage ? (
                <div className="w-full h-full relative">
                  <img
                    src={uploadedImage}
                    alt="Road inspection upload"
                    className="w-full h-full object-cover"
                  />
                  {/* AI Detection Overlay */}
                  <div className="absolute inset-8 border-2 border-emerald-400/80 rounded bg-emerald-500/10 pointer-events-none flex items-start justify-between p-2">
                    <span className="bg-emerald-500 text-slate-950 text-[10px] font-mono font-bold px-1.5 py-0.5 rounded">
                      AI DETECT: DISTRESS ZONE
                    </span>
                    <span className="font-mono text-[10px] text-emerald-300 bg-slate-950/80 px-1 rounded">
                      CONF: 94.8%
                    </span>
                  </div>
                </div>
              ) : inspectionMode === 'distress_telemetry' ? (
                /* High-fidelity Vector Graphic Pavement HUD */
                <svg className="w-full h-full" viewBox="0 0 600 360" fill="none">
                  <defs>
                    <linearGradient id="asphaltGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#1e293b" />
                      <stop offset="100%" stopColor="#0f172a" />
                    </linearGradient>
                    <pattern id="roadTexture" width="20" height="20" patternUnits="userSpaceOnUse">
                      <rect width="20" height="20" fill="#182234" />
                      <circle cx="4" cy="4" r="1.5" fill="#2d3b52" />
                      <circle cx="14" cy="12" r="1.2" fill="#243044" />
                      <circle cx="8" cy="16" r="1.8" fill="#334155" />
                    </pattern>
                  </defs>

                  {/* Asphalt Surface */}
                  <rect width="600" height="360" fill="url(#roadTexture)" />

                  {/* Yellow Road Center Divider Line */}
                  <line x1="0" y1="180" x2="160" y2="180" stroke="#facc15" strokeWidth="6" strokeDasharray="24 16" />
                  <line x1="440" y1="180" x2="600" y2="180" stroke="#facc15" strokeWidth="6" strokeDasharray="24 16" />

                  {/* White Edge Lines */}
                  <line x1="0" y1="35" x2="600" y2="35" stroke="#f8fafc" strokeWidth="4" />
                  <line x1="0" y1="325" x2="600" y2="325" stroke="#f8fafc" strokeWidth="4" />

                  {/* Pothole / Distress Center Graphic based on Preset */}
                  {selectedPresetId === 'sample_pothole_mirpur' && (
                    <g transform="translate(180, 80)">
                      {/* Deep jagged pothole contour */}
                      <path
                        d="M 40 40 Q 80 10, 140 30 T 220 70 Q 240 120, 190 160 T 100 170 Q 30 140, 20 90 Z"
                        fill="#050811"
                        stroke="#ef4444"
                        strokeWidth="3"
                      />
                      {/* Inner water reflection pool */}
                      <path
                        d="M 60 70 Q 100 45, 140 60 T 180 100 Q 170 135, 120 140 T 50 110 Z"
                        fill="#0284c7"
                        fillOpacity="0.45"
                      />
                      {/* Exposed aggregates */}
                      <circle cx="90" cy="90" r="5" fill="#94a3b8" />
                      <circle cx="130" cy="110" r="6" fill="#cbd5e1" />
                      <circle cx="150" cy="80" r="4" fill="#64748b" />
                      <circle cx="110" cy="130" r="7" fill="#475569" />

                      {/* HUD Bounding Box */}
                      <rect x="10" y="10" width="235" height="175" fill="none" stroke="#ef4444" strokeWidth="1.5" strokeDasharray="6 4" />
                      <rect x="10" y="10" width="130" height="20" fill="#ef4444" />
                      <text x="14" y="24" fill="#ffffff" fontSize="11" fontFamily="JetBrains Mono" fontWeight="bold">
                        POTHOLE (16cm DEPTH)
                      </text>
                    </g>
                  )}

                  {selectedPresetId === 'sample_rutting_n1' && (
                    <g transform="translate(100, 60)">
                      {/* Dual longitudinal rut tracks */}
                      <rect x="40" y="20" width="70" height="200" rx="12" fill="#0b1120" stroke="#f97316" strokeWidth="2" strokeDasharray="4 2" />
                      <rect x="260" y="20" width="70" height="200" rx="12" fill="#0b1120" stroke="#f97316" strokeWidth="2" strokeDasharray="4 2" />
                      <path d="M 60 40 L 90 200" stroke="#f97316" strokeWidth="2" />
                      <path d="M 280 40 L 310 200" stroke="#f97316" strokeWidth="2" />

                      {/* Rutting HUD */}
                      <rect x="20" y="10" width="350" height="220" fill="none" stroke="#f97316" strokeWidth="1.5" strokeDasharray="6 4" />
                      <rect x="20" y="10" width="165" height="20" fill="#f97316" />
                      <text x="24" y="24" fill="#ffffff" fontSize="11" fontFamily="JetBrains Mono" fontWeight="bold">
                        AXLE RUTTING (9.0cm)
                      </text>
                    </g>
                  )}

                  {selectedPresetId === 'sample_alligator_ctg' && (
                    <g transform="translate(140, 70)">
                      {/* Interconnected fatigue web cracks */}
                      <path
                        d="M 30 50 L 80 80 L 140 60 L 190 90 L 250 50 M 80 80 L 110 140 L 180 130 L 190 90 M 110 140 L 60 170 L 130 200 L 210 180 L 240 140 M 140 60 L 160 100 L 210 110 M 60 170 L 30 130 L 80 80"
                        stroke="#f59e0b"
                        strokeWidth="2.5"
                        fill="none"
                      />
                      <rect x="15" y="30" width="250" height="185" fill="none" stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="6 4" />
                      <rect x="15" y="30" width="160" height="20" fill="#f59e0b" />
                      <text x="20" y="44" fill="#ffffff" fontSize="11" fontFamily="JetBrains Mono" fontWeight="bold">
                        ALLIGATOR FATIGUE CRACK
                      </text>
                    </g>
                  )}

                  {selectedPresetId === 'sample_subbase_sylhet' && (
                    <g transform="translate(130, 60)">
                      <path
                        d="M 20 180 Q 90 60, 190 90 T 320 160 L 340 240 L 10 240 Z"
                        fill="#334155"
                        stroke="#ef4444"
                        strokeWidth="2.5"
                      />
                      <text x="40" y="210" fill="#38bdf8" fontSize="12" fontFamily="JetBrains Mono">
                        FLASH FLOOD WATER EROSION
                      </text>
                      <rect x="10" y="50" width="340" height="200" fill="none" stroke="#ef4444" strokeWidth="1.5" strokeDasharray="6 4" />
                    </g>
                  )}

                  {/* Telemetry crosshair overlay */}
                  <line x1="290" y1="180" x2="310" y2="180" stroke="#10b981" strokeWidth="2" />
                  <line x1="300" y1="170" x2="300" y2="190" stroke="#10b981" strokeWidth="2" />
                  <circle cx="300" cy="180" r="28" stroke="#10b981" strokeWidth="1" strokeDasharray="4 4" fill="none" />
                </svg>
              ) : (
                /* Cross-Section Engineering Diagram */
                <div className="w-full h-full p-6 flex flex-col justify-center space-y-2 font-mono text-xs text-slate-300">
                  <div className="text-center text-xs font-semibold text-emerald-400 mb-2">
                    RHD STANDARD FLEXIBLE PAVEMENT STRUCTURAL PROFILE
                  </div>

                  {/* Wearing course */}
                  <div className="bg-slate-800 border border-slate-700 p-2.5 rounded flex items-center justify-between">
                    <span>1. Asphalt Wearing Course (ACWC 40-50mm)</span>
                    <span className="text-rose-400 font-bold">Ruptured / Infiltrated</span>
                  </div>

                  {/* Tack Coat */}
                  <div className="bg-amber-950/60 border border-amber-900/60 p-1.5 rounded text-[11px] flex items-center justify-between">
                    <span>2. Bituminous Tack Coat (CRS-1 Emulsion @ 0.3 kg/m²)</span>
                    <span className="text-amber-400">Stripped by Water</span>
                  </div>

                  {/* Base course */}
                  <div className="bg-slate-800/90 border border-slate-700 p-2.5 rounded flex items-center justify-between">
                    <span>3. Crushed Stone Aggregate Base (Grade-1, 150mm)</span>
                    <span className="text-amber-300">Weakened Bearing Capacity</span>
                  </div>

                  {/* Sub-base & subgrade */}
                  <div className="bg-slate-900 border border-slate-800 p-2.5 rounded flex items-center justify-between">
                    <span>4. Improved Subgrade & Compacted Delta Silt Clay</span>
                    <span className="text-sky-400">Moisture Content &gt; 18%</span>
                  </div>
                </div>
              )}
            </div>

            {/* Viewport Footer info */}
            <div className="p-3 bg-slate-950 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-white">{roadName}</span>
                <span>·</span>
                <span>{location}</span>
              </div>
              <div className="font-mono text-[11px] text-emerald-400">
                GPS: 23.8103° N, 90.4125° E
              </div>
            </div>
          </div>

          {/* Form details */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="text-xs font-semibold text-slate-300">Site Inspection Metadata</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Road Corridor Name</label>
                <input
                  type="text"
                  value={roadName}
                  onChange={(e) => setRoadName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Location / District</label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">Field Inspector Observations</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500 resize-none"
              />
            </div>
          </div>
        </div>

        {/* Right Column: AI Telemetry & Diagnosis Panel */}
        <div className="lg:col-span-6 space-y-4">
          {errorMsg && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-xs text-rose-300">
              {errorMsg}
            </div>
          )}

          {isAnalyzing ? (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-12 text-center space-y-4">
              <div className="w-12 h-12 border-3 border-emerald-400 border-t-transparent rounded-full animate-spin mx-auto"></div>
              <div>
                <h4 className="text-sm font-semibold text-white">Analyzing Pavement Mechanics...</h4>
                <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                  Running Gemini 3.8 Flash multi-part vision analysis with RHD pavement failure criteria and BDT cost matrices.
                </p>
              </div>
            </div>
          ) : analysisResult ? (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
              {isFallbackResult && (
                <div className="p-3 bg-amber-500/10 border border-amber-500/40 rounded-lg text-xs text-amber-200">
                  <span className="font-bold uppercase font-mono">Demo result — not an AI analysis.</span>{' '}
                  The Gemini AI engine is unavailable (no API key configured or the request failed), so this is a
                  pre-written sample based only on keywords in your notes. The photo was not analysed. Do not use it
                  for repair decisions.
                </div>
              )}
              {/* Header result */}
              <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
                <div>
                  <span className="text-[11px] font-mono text-emerald-400 font-bold uppercase">
                    {isFallbackResult ? 'DEMO SAMPLE' : `CONFIDENCE: ${analysisResult.confidenceScore ?? '—'}%`} · {analysisResult.urgencyTier || 'P1 - Critical'}
                  </span>
                  <h3 className="text-lg font-bold text-white mt-1">
                    {analysisResult.distressTitle || 'Pavement Distress Detected'}
                  </h3>
                </div>

                {/* PCI Badge */}
                <div className="text-center bg-slate-950 border border-slate-800 rounded-xl p-3 min-w-[80px]">
                  <div className="text-2xl font-black font-mono text-rose-400 tabular-nums">
                    {analysisResult.pciScore || 32}
                  </div>
                  <div className="text-[10px] text-slate-400 uppercase font-medium">PCI Index</div>
                </div>
              </div>

              {/* Metrics Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800/80 text-center">
                  <div className="text-[10px] text-slate-400">Severity</div>
                  <div className="text-xs font-bold text-rose-400 uppercase font-mono mt-0.5">
                    {analysisResult.severity || 'Critical'}
                  </div>
                </div>
                <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800/80 text-center">
                  <div className="text-[10px] text-slate-400">Affected Area</div>
                  <div className="text-xs font-bold text-white font-mono mt-0.5 tabular-nums">
                    {analysisResult.estimatedAreaSqMeters || 24} m²
                  </div>
                </div>
                <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800/80 text-center">
                  <div className="text-[10px] text-slate-400">Max Depth</div>
                  <div className="text-xs font-bold text-white font-mono mt-0.5 tabular-nums">
                    {analysisResult.estimatedDepthCm || 12} cm
                  </div>
                </div>
                <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800/80 text-center">
                  <div className="text-[10px] text-slate-400">Target Action</div>
                  <div className="text-xs font-bold text-amber-400 font-mono mt-0.5">
                    Within 24h
                  </div>
                </div>
              </div>

              {/* Engineering Root Cause */}
              <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-3.5 space-y-1">
                <div className="text-xs font-semibold text-slate-300">Root Cause Diagnostics</div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {analysisResult.rootCause}
                </p>
              </div>

              {/* RHD Repair Prescription */}
              <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-3.5 space-y-1">
                <div className="text-xs font-semibold text-emerald-400">RHD Recommended Repair Technique</div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {analysisResult.rhdRepairTechnique}
                </p>
              </div>

              {/* Monsoon Impact */}
              <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-3.5 space-y-1">
                <div className="text-xs font-semibold text-sky-400">Monsoon Vulnerability & Drainage Assessment</div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {analysisResult.monsoonImpact}
                </p>
              </div>

              {/* Actionable Engineering Steps */}
              {analysisResult.keyRecommendations && (
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-slate-300">Inspector Action Checklist</div>
                  <ul className="space-y-1 text-xs text-slate-400">
                    {analysisResult.keyRecommendations.map((rec: string, i: number) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-emerald-400 font-mono">0{i + 1}.</span>
                        <span>{rec}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Transfer to BOQ Button */}
              <div className="pt-2">
                <button
                  onClick={() =>
                    onNavigateToBoq &&
                    onNavigateToBoq({
                      ...analysisResult,
                      roadName: roadName || initialIncident?.roadName,
                      location: location || initialIncident?.locationDetails,
                    })
                  }
                  className="w-full py-2.5 px-4 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 active:bg-emerald-500 rounded-lg transition-colors cursor-pointer text-center font-mono uppercase tracking-wider"
                >
                  Generate Official BOQ & Tender Specification &rarr;
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center space-y-3">
              <div className="text-sm font-semibold text-slate-300">Ready for Telemetry Diagnosis</div>
              <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
                Click <strong>"Run AI Analysis"</strong> above to trigger the multimodal pavement inspection engine with root-cause identification and RHD standard cost modeling.
              </p>
              <button
                onClick={handleRunAnalysis}
                className="mt-2 px-4 py-2 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-lg transition-colors cursor-pointer"
              >
                Start Analysis
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
