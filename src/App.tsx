/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { TopBar } from './components/TopBar';
import { MapView } from './components/MapView';
import { AIVisionScanner } from './components/AIVisionScanner';
import { RepairEstimator } from './components/RepairEstimator';
import { MonsoonTracker } from './components/MonsoonTracker';
import { EngineerChatModal } from './components/EngineerChatModal';
import { ReportHazardModal } from './components/ReportHazardModal';
import { ExportReportModal } from './components/ExportReportModal';
import { INITIAL_ROAD_INCIDENTS, RoadIncident } from './data/bangladesh-roads';
import { BoqItem } from './utils/budget-estimator';

export default function App() {
  const [activeTab, setActiveTab] = useState<'map' | 'scanner' | 'boq' | 'monsoon' | 'consult'>('map');
  const [incidents, setIncidents] = useState<RoadIncident[]>(INITIAL_ROAD_INCIDENTS);
  const [selectedIncident, setSelectedIncident] = useState<RoadIncident | null>(INITIAL_ROAD_INCIDENTS[0]);
  const [scannerData, setScannerData] = useState<any>(null);
  const [liveBoqItems, setLiveBoqItems] = useState<BoqItem[] | undefined>(undefined);
  const [liveBoqTotalBdt, setLiveBoqTotalBdt] = useState<number | undefined>(undefined);
  const [isReportModalOpen, setIsReportModalOpen] = useState<boolean>(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState<boolean>(false);
  const [exportDivision, setExportDivision] = useState<string>('All Divisions');
  const [clickedMapCoords, setClickedMapCoords] = useState<[number, number] | undefined>(undefined);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((current) => (current === msg ? null : current));
    }, 3500);
  };

  // Quick stats across Bangladesh
  const criticalCount = incidents.filter((i) => i.pci < 40).length;
  const inRepairCount = incidents.filter((i) => i.status === 'In Repair').length;
  const totalBudgetLakh = incidents.reduce((sum, i) => sum + i.estimatedBudgetBdt, 0) / 100000;

  const handleSelectIncident = (incident: RoadIncident) => {
    setSelectedIncident(incident);
  };

  const handleOpenScannerWithIncident = (incident: RoadIncident) => {
    setSelectedIncident(incident);
    setActiveTab('scanner');
  };

  const handleOpenBoqWithIncident = (incident: RoadIncident) => {
    setSelectedIncident(incident);
    setActiveTab('boq');
  };

  const handleTransferToBoqFromScanner = (analysisData: any) => {
    setScannerData(analysisData);
    setActiveTab('boq');
  };

  const handleAddNewPinFromMap = (coords: [number, number]) => {
    setClickedMapCoords(coords);
    setIsReportModalOpen(true);
  };

  const handleNewIncidentSubmitted = (newIncident: RoadIncident) => {
    setIncidents((prev) => [newIncident, ...prev]);
    setSelectedIncident(newIncident);
    showToast(`Hazard ticket ${newIncident.id} successfully queued for dispatch`);
  };

  const handleUpdateIncidentStatus = (incidentId: string, newStatus: RoadIncident['status']) => {
    setIncidents((prev) =>
      prev.map((inc) =>
        inc.id === incidentId
          ? {
              ...inc,
              status: newStatus,
              statusBengali:
                newStatus === 'Pending Review'
                  ? 'পর্যালোচনাধীন'
                  : newStatus === 'Tender Allocated'
                  ? 'দরপত্র বরাদ্দকৃত'
                  : newStatus === 'In Repair'
                  ? 'মেরামত চলছে'
                  : 'মেরামত সম্পন্ন ও পরীক্ষিত',
            }
          : inc
      )
    );
    if (selectedIncident && selectedIncident.id === incidentId) {
      setSelectedIncident((prev) => (prev ? { ...prev, status: newStatus } : null));
    }
    showToast(`Corridor ${incidentId} status updated to "${newStatus}"`);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Top Bar adhering to the Top Bar Contract */}
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenReportModal={() => {
          setClickedMapCoords(undefined);
          setIsReportModalOpen(true);
        }}
      />

      {/* Main Content Viewport */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Editorial Hero Header & Bangladesh Highway KPI Strip */}
        <div className="border-b border-slate-800/80 pb-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <div className="text-xs font-mono uppercase tracking-wider text-emerald-400 font-semibold">
                Civil Infrastructure & Highway Telemetry · Dhaka & Noakhali Highway Divisions
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-1">
                Dhaka & Noakhali Damaged Road Mapping & Repair
              </h1>
              <p className="text-xs text-slate-400 mt-1 max-w-3xl leading-relaxed">
                Automated Pavement Condition Index (PCI) monitoring, AI distress diagnostics via Gemini, and RHD-compliant Bill of Quantities forecasting exclusively for Dhaka arterial expressways and Noakhali district highway corridors.
              </p>
            </div>

            {/* National Telemetry & Export Strip */}
            <div className="flex flex-wrap items-center gap-3 text-xs font-mono shrink-0">
              <div className="flex items-center gap-3 bg-slate-900 border border-slate-800 px-4 py-2 rounded-xl">
                <div>
                  <span className="text-slate-400">Dhaka: </span>
                  <span className="font-bold text-emerald-400 tabular-nums">{incidents.filter(i => i.division === 'Dhaka').length}</span>
                </div>
                <span className="text-slate-700">|</span>
                <div>
                  <span className="text-slate-400">Noakhali: </span>
                  <span className="font-bold text-sky-400 tabular-nums">{incidents.filter(i => i.division === 'Noakhali').length}</span>
                </div>
                <span className="text-slate-700">|</span>
                <div>
                  <span className="text-slate-400">Critical (P1): </span>
                  <span className="font-bold text-rose-400 tabular-nums">{criticalCount}</span>
                </div>
                <span className="text-slate-700">|</span>
                <div>
                  <span className="text-slate-400">Backlog: </span>
                  <span className="font-bold text-amber-400 tabular-nums">৳ {totalBudgetLakh.toFixed(1)}L</span>
                </div>
              </div>

              {/* Master Export Trigger Button */}
              <button
                onClick={() => {
                  setExportDivision('All (Dhaka & Noakhali)');
                  setIsExportModalOpen(true);
                }}
                className="px-3.5 py-2 font-semibold text-xs text-emerald-300 bg-slate-900 hover:bg-slate-800 hover:text-white border border-emerald-500/40 rounded-xl flex items-center gap-1.5 cursor-pointer transition-colors shadow-sm whitespace-nowrap"
                title="Export current view as PDF, CSV, PNG, JPG, or all formats"
              >
                <span className="font-mono text-emerald-400">↓</span> Export Dossier (PDF/CSV/PNG/JPG)
              </button>
            </div>
          </div>
        </div>

        {/* Tab Content Display */}
        {activeTab === 'map' && (
          <MapView
            incidents={incidents}
            onSelectIncident={handleSelectIncident}
            onOpenScannerWithIncident={handleOpenScannerWithIncident}
            onOpenBoqWithIncident={handleOpenBoqWithIncident}
            onAddNewPin={handleAddNewPinFromMap}
            onOpenExportModal={(div) => {
              setExportDivision(div);
              setIsExportModalOpen(true);
            }}
            onUpdateStatus={handleUpdateIncidentStatus}
          />
        )}

        {activeTab === 'scanner' && (
          <AIVisionScanner
            initialIncident={selectedIncident}
            onNavigateToBoq={handleTransferToBoqFromScanner}
          />
        )}

        {activeTab === 'boq' && (
          <RepairEstimator
            initialIncident={selectedIncident}
            initialDistressData={scannerData}
            onOpenExportModal={() => {
              setExportDivision('All Divisions');
              setIsExportModalOpen(true);
            }}
            onBoqCalculated={(items, total) => {
              setLiveBoqItems(items);
              setLiveBoqTotalBdt(total);
            }}
          />
        )}

        {activeTab === 'monsoon' && <MonsoonTracker />}

        {activeTab === 'consult' && <EngineerChatModal />}
      </main>

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 bg-slate-900 border border-emerald-500/50 text-white px-4 py-3 rounded-xl shadow-2xl animate-in fade-in slide-in-from-bottom-2 duration-200">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping"></span>
          <span className="text-xs font-medium text-emerald-200">{toastMessage}</span>
          <button
            onClick={() => setToastMessage(null)}
            className="text-slate-400 hover:text-white text-xs ml-2 cursor-pointer font-mono"
          >
            ✕
          </button>
        </div>
      )}

      {/* Report Modal */}
      <ReportHazardModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        onSubmitIncident={handleNewIncidentSubmitted}
        initialCoords={clickedMapCoords}
      />

      {/* Export Report Modal (PNG, JPG, CSV, PDF, All) */}
      <ExportReportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        incidents={incidents}
        selectedDivision={exportDivision}
        selectedIncident={selectedIncident}
        boqItems={liveBoqItems}
        boqTotalBdt={liveBoqTotalBdt}
      />

      {/* Clean Editorial Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 py-6 mt-12 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <span className="text-slate-400 font-semibold">RoadEye AI</span>
            <span className="mx-2">·</span>
            <span>Roads & Highways Department (RHD) Bangladesh Standard Calibration</span>
          </div>
          <div className="flex items-center gap-4 text-slate-400">
            <span>ASTM D6433 Pavement Condition Standard</span>
            <span>·</span>
            <span>Gemini 3.8 Flash Vision Engine</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
