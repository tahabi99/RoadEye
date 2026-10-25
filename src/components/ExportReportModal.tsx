/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { RoadIncident } from '../data/bangladesh-roads';
import { generateIncidentsCsv, triggerFileDownload, calculateReportSummary } from '../utils/export-helpers';
import { exportRhdPdfReport } from '../utils/pdf-exporter';
import { exportRhdReportImage } from '../utils/image-exporter';
import { BoqItem } from '../utils/budget-estimator';

interface ExportReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  incidents: RoadIncident[];
  selectedDivision?: string;
  selectedIncident?: RoadIncident | null;
  boqItems?: BoqItem[];
  boqTotalBdt?: number;
}

export const ExportReportModal: React.FC<ExportReportModalProps> = ({
  isOpen,
  onClose,
  incidents,
  selectedDivision = 'All Divisions',
  selectedIncident,
  boqItems,
  boqTotalBdt,
}) => {
  if (!isOpen) return null;

  const [exportScope, setExportScope] = useState<'current_filtered' | 'all_national'>('current_filtered');
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string>('');

  const isDivisionFiltered = selectedDivision && selectedDivision !== 'All Divisions' && selectedDivision !== 'All (Dhaka & Noakhali)';
  const targetIncidents =
    exportScope === 'current_filtered' && isDivisionFiltered
      ? incidents.filter((i) => i.division.toLowerCase() === selectedDivision.toLowerCase())
      : incidents;
  const effectiveDivision = exportScope === 'all_national' ? 'Dhaka & Noakhali Highway Divisions' : selectedDivision;
  const summary = calculateReportSummary(targetIncidents);

  // Single CSV export
  const handleExportCsv = () => {
    setIsExporting(true);
    setStatusMessage('Compiling CSV dataset with UTF-8 BOM...');
    try {
      const csvData = generateIncidentsCsv(targetIncidents);
      const blob = new Blob([csvData], { type: 'text/csv;charset=utf-8;' });
      const filename = `RoadEye_AI_RHD_Incidents_${new Date().toISOString().split('T')[0]}.csv`;
      triggerFileDownload(blob, filename);
      setStatusMessage('CSV downloaded successfully.');
    } catch (err) {
      console.error(err);
      setStatusMessage('CSV export failed.');
    } finally {
      setTimeout(() => {
        setIsExporting(false);
        setStatusMessage('');
      }, 1000);
    }
  };

  // Single PDF export
  const handleExportPdf = () => {
    setIsExporting(true);
    setStatusMessage('Generating official RHD 2-page PDF Dossier...');
    try {
      exportRhdPdfReport({
        incidents: targetIncidents,
        filterDivision: effectiveDivision,
        selectedIncident,
        boqItems,
        boqTotalBdt,
      });
      setStatusMessage('PDF downloaded successfully.');
    } catch (err) {
      console.error(err);
      setStatusMessage('PDF export failed.');
    } finally {
      setTimeout(() => {
        setIsExporting(false);
        setStatusMessage('');
      }, 1200);
    }
  };

  // Single PNG export
  const handleExportPng = async () => {
    setIsExporting(true);
    setStatusMessage('Rendering high-res 1600x1050 PNG infographic...');
    try {
      await exportRhdReportImage({
        incidents: targetIncidents,
        filterDivision: effectiveDivision,
        format: 'png',
      });
      setStatusMessage('PNG downloaded successfully.');
    } catch (err) {
      console.error(err);
      setStatusMessage('PNG export failed.');
    } finally {
      setTimeout(() => {
        setIsExporting(false);
        setStatusMessage('');
      }, 1200);
    }
  };

  // Single JPG export
  const handleExportJpg = async () => {
    setIsExporting(true);
    setStatusMessage('Compressing executive JPEG report card...');
    try {
      await exportRhdReportImage({
        incidents: targetIncidents,
        filterDivision: effectiveDivision,
        format: 'jpg',
      });
      setStatusMessage('JPG downloaded successfully.');
    } catch (err) {
      console.error(err);
      setStatusMessage('JPG export failed.');
    } finally {
      setTimeout(() => {
        setIsExporting(false);
        setStatusMessage('');
      }, 1200);
    }
  };

  // Batch Export All Formats (PDF + CSV + PNG + JPG)
  const handleExportAll = async () => {
    setIsExporting(true);
    setStatusMessage('Initiating batch export of all formats (PDF, CSV, PNG, JPG)...');

    try {
      // 1. CSV
      const csvData = generateIncidentsCsv(targetIncidents);
      const csvBlob = new Blob([csvData], { type: 'text/csv;charset=utf-8;' });
      triggerFileDownload(csvBlob, `RoadEye_AI_RHD_Data_${new Date().toISOString().split('T')[0]}.csv`);

      // 2. PDF
      await new Promise((resolve) => setTimeout(resolve, 400));
      exportRhdPdfReport({
        incidents: targetIncidents,
        filterDivision: effectiveDivision,
        selectedIncident,
        boqItems,
        boqTotalBdt,
      });

      // 3. PNG
      await new Promise((resolve) => setTimeout(resolve, 600));
      await exportRhdReportImage({
        incidents: targetIncidents,
        filterDivision: effectiveDivision,
        format: 'png',
      });

      // 4. JPG
      await new Promise((resolve) => setTimeout(resolve, 600));
      await exportRhdReportImage({
        incidents: targetIncidents,
        filterDivision: effectiveDivision,
        format: 'jpg',
      });

      setStatusMessage('All 4 formats successfully compiled and downloaded.');
    } catch (err) {
      console.error(err);
      setStatusMessage('Batch export completed with partial notices.');
    } finally {
      setTimeout(() => {
        setIsExporting(false);
        setStatusMessage('');
      }, 2000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-2xl w-full p-6 space-y-5 shadow-2xl overflow-y-auto max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-emerald-400 font-semibold">
              Official Reporting & Government Archiving
            </div>
            <h3 className="text-lg font-bold text-white mt-0.5">
              Export RHD Pavement & Repair Intelligence
            </h3>
            <p className="text-xs text-slate-400">
              Download current road distress surveys and budget estimates for RHD procurement & divisional coordination.
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-md text-xs font-mono cursor-pointer"
          >
            ✕ CLOSE
          </button>
        </div>

        {/* Scope Selector & Summary Bar */}
        <div className="space-y-2">
          {isDivisionFiltered && (
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-400 font-medium">Export Scope:</span>
              <button
                type="button"
                onClick={() => setExportScope('current_filtered')}
                className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                  exportScope === 'current_filtered'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-semibold'
                    : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                Filtered: {selectedDivision} ({incidents.filter(i => i.division.toLowerCase() === selectedDivision.toLowerCase()).length})
              </button>
              <button
                type="button"
                onClick={() => setExportScope('all_national')}
                className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                  exportScope === 'all_national'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-semibold'
                    : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                All Dhaka & Noakhali ({incidents.length} Corridors)
              </button>
            </div>
          )}

          <div className="bg-slate-950 border border-slate-800 rounded-lg p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div>
              <span className="text-slate-400">Selected Scope: </span>
              <span className="font-semibold text-white">{effectiveDivision}</span>
              <span className="text-slate-500"> · </span>
              <span className="font-mono text-emerald-400 font-bold">{targetIncidents.length} Corridors</span>
            </div>
            <div className="flex items-center gap-4 text-xs font-mono">
              <div>
                <span className="text-slate-500">Critical P1: </span>
                <span className="text-rose-400 font-bold tabular-nums">{summary.criticalCount}</span>
              </div>
              <div>
                <span className="text-slate-500">Total Backlog: </span>
                <span className="text-emerald-400 font-bold tabular-nums">৳ {summary.totalBudgetLakhBdt.toFixed(1)}L</span>
              </div>
            </div>
          </div>
        </div>

        {/* Export Formats Grid */}
        <div className="space-y-2.5">
          <div className="text-xs font-semibold text-slate-300">Select Export Format</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* PDF Option */}
            <button
              onClick={handleExportPdf}
              disabled={isExporting}
              className="p-3.5 bg-slate-950/80 hover:bg-slate-800 border border-slate-800 hover:border-emerald-500/50 rounded-xl text-left transition-all cursor-pointer group disabled:opacity-50"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white group-hover:text-emerald-400">
                  PDF Document (.pdf)
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-bold">
                  VECTOR
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                2-page official RHD Inspection Dossier with executive metrics, BOQ breakdown, material directives, and approval signature blocks.
              </p>
            </button>

            {/* CSV Option */}
            <button
              onClick={handleExportCsv}
              disabled={isExporting}
              className="p-3.5 bg-slate-950/80 hover:bg-slate-800 border border-slate-800 hover:border-emerald-500/50 rounded-xl text-left transition-all cursor-pointer group disabled:opacity-50"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white group-hover:text-emerald-400">
                  CSV Spreadsheet (.csv)
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-sky-500/10 text-sky-400 border border-sky-500/30 font-bold">
                  EXCEL
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                RFC-4180 raw tabular dataset with UTF-8 BOM, latitude/longitude coordinates, chainage, PCI ratings, and BDT budget figures.
              </p>
            </button>

            {/* PNG Option */}
            <button
              onClick={handleExportPng}
              disabled={isExporting}
              className="p-3.5 bg-slate-950/80 hover:bg-slate-800 border border-slate-800 hover:border-emerald-500/50 rounded-xl text-left transition-all cursor-pointer group disabled:opacity-50"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white group-hover:text-emerald-400">
                  PNG Infographic (.png)
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-purple-500/10 text-purple-400 border border-purple-500/30 font-bold">
                  HI-RES 1600px
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                Lossless high-resolution visual report card with dark theme telemetry cards, top corridors table, and government branding.
              </p>
            </button>

            {/* JPG Option */}
            <button
              onClick={handleExportJpg}
              disabled={isExporting}
              className="p-3.5 bg-slate-950/80 hover:bg-slate-800 border border-slate-800 hover:border-emerald-500/50 rounded-xl text-left transition-all cursor-pointer group disabled:opacity-50"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white group-hover:text-emerald-400">
                  JPG Image (.jpg)
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/30 font-bold">
                  COMPRESSED
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                Lightweight JPEG format optimized for mobile field engineers, low-bandwidth transmission, and instant email dispatch.
              </p>
            </button>
          </div>
        </div>

        {/* Status Message if exporting */}
        {statusMessage && (
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-lg text-xs text-emerald-300 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span>{statusMessage}</span>
          </div>
        )}

        {/* Master Action: Export All Formats */}
        <div className="pt-2 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
          <span className="text-xs text-slate-400 text-center sm:text-left">
            Need all formats for an official procurement bundle?
          </span>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer w-full sm:w-auto text-center"
            >
              Cancel
            </button>
            <button
              onClick={handleExportAll}
              disabled={isExporting}
              className="px-5 py-2 text-xs font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 active:bg-emerald-500 rounded-lg transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap w-full sm:w-auto text-center shadow-sm shadow-emerald-500/20"
            >
              {isExporting ? 'Exporting Files...' : 'Export All Formats (Bundle)'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
