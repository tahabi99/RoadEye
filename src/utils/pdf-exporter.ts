/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { jsPDF } from 'jspdf';
import { RoadIncident } from '../data/bangladesh-roads';
import { calculateReportSummary } from './export-helpers';
import { BoqItem } from './budget-estimator';

export interface PdfExportOptions {
  incidents: RoadIncident[];
  filterDivision?: string;
  selectedIncident?: RoadIncident | null;
  boqItems?: BoqItem[];
  boqTotalBdt?: number;
  reportTitle?: string;
}

/**
 * Generates and triggers download of an official RHD PDF Report Dossier.
 */
export function exportRhdPdfReport(options: PdfExportOptions): void {
  const {
    incidents,
    filterDivision = 'All Divisions',
    selectedIncident,
    boqItems,
    boqTotalBdt,
    reportTitle = 'RoadEye AI — RHD Pavement Condition & Repair Intelligence Dossier',
  } = options;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const summary = calculateReportSummary(incidents);
  const dateStr = new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  // Page 1: Executive Dossier & Incident Overview
  // Header Box
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(0, 0, 210, 36, 'F');

  // Title & Government Marks
  doc.setTextColor(248, 250, 252);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('GOVERNMENT OF THE PEOPLE\'S REPUBLIC OF BANGLADESH', 105, 12, { align: 'center' });

  doc.setFontSize(13);
  doc.setTextColor(52, 211, 153); // emerald-400
  doc.text('ROADS AND HIGHWAYS DEPARTMENT (RHD)', 105, 18, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(203, 213, 225);
  doc.text(`Official Pavement Condition Index (PCI) & Repair Budget Intelligence · ${dateStr}`, 105, 24, { align: 'center' });

  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text(`Scope: ${filterDivision} | Standard: ASTM D6433 & RHD Schedule of Rates | Doc Ref: RHD-RE-2026-${Math.floor(1000 + Math.random() * 9000)}`, 105, 30, { align: 'center' });

  // Executive KPI summary cards (4 across)
  const cardY = 42;
  const cardW = 44;
  const cardH = 20;

  const kpis = [
    { label: 'Monitored Corridors', value: String(summary.totalCount), color: [30, 41, 59] },
    { label: 'Critical (PCI < 40)', value: String(summary.criticalCount), color: [225, 29, 72] },
    { label: 'In Repair', value: String(summary.inRepairCount), color: [217, 119, 6] },
    { label: 'Est. Repair Budget', value: `BDT ${summary.totalBudgetLakhBdt.toFixed(1)} Lakh`, color: [16, 185, 129] },
  ];

  kpis.forEach((kpi, idx) => {
    const x = 14 + idx * (cardW + 4);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(x, cardY, cardW, cardH, 2, 2, 'FD');

    // Label
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(kpi.label, x + cardW / 2, cardY + 6, { align: 'center' });

    // Value
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(kpi.color[0], kpi.color[1], kpi.color[2]);
    doc.text(kpi.value, x + cardW / 2, cardY + 14, { align: 'center' });
  });

  // Table of Monitored Incidents
  let startY = 68;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('1. Monitored Highway & Urban Corridor Distress Registry', 14, startY);

  startY += 5;
  // Table Header
  doc.setFillColor(241, 245, 249);
  doc.rect(14, startY, 182, 8, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(51, 65, 85);

  doc.text('ID', 16, startY + 5.5);
  doc.text('Highway / Corridor Name', 38, startY + 5.5);
  doc.text('Division', 95, startY + 5.5);
  doc.text('Distress', 120, startY + 5.5);
  doc.text('PCI', 148, startY + 5.5);
  doc.text('Status', 160, startY + 5.5);
  doc.text('Budget (Lakh)', 180, startY + 5.5);

  startY += 8;

  // Table Rows (render top 10 on page 1)
  const displayItems = incidents.slice(0, 12);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);

  displayItems.forEach((item, index) => {
    const rowY = startY + index * 7.5;
    if (index % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(14, rowY, 182, 7.5, 'F');
    }

    doc.setTextColor(15, 23, 42);
    doc.text(item.id, 16, rowY + 5);
    
    // Truncate road name if too long
    const cleanRoadName = item.roadName.length > 34 ? item.roadName.substring(0, 32) + '...' : item.roadName;
    doc.text(cleanRoadName, 38, rowY + 5);
    doc.text(item.division, 95, rowY + 5);
    doc.text(item.primaryDistress.replace('_', ' '), 120, rowY + 5);

    // PCI color coding
    if (item.pci < 40) {
      doc.setTextColor(225, 29, 72);
    } else if (item.pci < 60) {
      doc.setTextColor(217, 119, 6);
    } else {
      doc.setTextColor(16, 185, 129);
    }
    doc.setFont('helvetica', 'bold');
    doc.text(`${item.pci}/100`, 148, rowY + 5);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text(item.status, 160, rowY + 5);
    doc.text(`BDT ${(item.estimatedBudgetBdt / 100000).toFixed(1)}L`, 180, rowY + 5);
  });

  // Page 1 Footer: Signatures Block
  const footerY = 250;
  doc.setDrawColor(203, 213, 225);
  doc.line(14, footerY, 196, footerY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);

  // Left signature
  doc.text('Prepared By:', 20, footerY + 8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('RoadEye AI Automated Telemetry System', 20, footerY + 13);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text('RHD Pavement Management Division', 20, footerY + 17);

  // Right signature
  doc.text('Approved By:', 140, footerY + 8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('Executive Engineer / Superintending Engineer', 140, footerY + 13);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text('Roads & Highways Department (RHD), Bangladesh', 140, footerY + 17);

  doc.text(`Page 1 of 2 · Confidential Government Work Order`, 105, 285, { align: 'center' });

  // Page 2: Detailed Bill of Quantities (BOQ) & Technical Specifications
  doc.addPage();

  // Page 2 Header
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 24, 'F');
  doc.setTextColor(248, 250, 252);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('RHD BILL OF QUANTITIES (BOQ) & TECHNICAL REPAIR SPECIFICATION', 105, 11, { align: 'center' });
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(148, 163, 184);
  doc.text(`Corridor: ${selectedIncident ? selectedIncident.roadName : 'Bangladesh Highway Network'} | Standard: RHD Schedule of Rates`, 105, 17, { align: 'center' });

  let p2Y = 34;

  // Selected Corridor Snapshot if available
  if (selectedIncident) {
    doc.setFillColor(241, 245, 249);
    doc.roundedRect(14, p2Y, 182, 32, 2, 2, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text(`Selected Target Corridor: ${selectedIncident.roadName} (${selectedIncident.highwayCode})`, 18, p2Y + 7);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(51, 65, 85);
    doc.text(`Location: ${selectedIncident.locationDetails} · District: ${selectedIncident.district}`, 18, p2Y + 13);
    doc.text(`Primary Distress: ${selectedIncident.primaryDistress.replace('_', ' ')} · Area: ${selectedIncident.distressAreaSqMeters} m² · Depth: ${selectedIncident.depthCm} cm`, 18, p2Y + 19);
    doc.text(`PCI: ${selectedIncident.pci}/100 (${selectedIncident.conditionRating}) · Traffic: ${selectedIncident.dailyTrafficPcu.toLocaleString()} PCU/day · Monsoon Risk: ${selectedIncident.monsoonFloodRisk.toUpperCase()}`, 18, p2Y + 25);

    p2Y += 38;
  }

  // BOQ Table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('2. Itemized Bill of Quantities (RHD Bangladesh Schedule of Rates)', 14, p2Y);

  p2Y += 5;
  doc.setFillColor(241, 245, 249);
  doc.rect(14, p2Y, 182, 8, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(51, 65, 85);

  doc.text('Item Code', 16, p2Y + 5.5);
  doc.text('Item Description & Specification', 42, p2Y + 5.5);
  doc.text('Unit', 135, p2Y + 5.5);
  doc.text('Qty', 148, p2Y + 5.5);
  doc.text('Rate (BDT)', 160, p2Y + 5.5);
  doc.text('Total (BDT)', 178, p2Y + 5.5);

  p2Y += 8;

  // If boqItems provided, render them; otherwise fallback to standard RHD sample schedule
  const itemsToRender = (boqItems && boqItems.length > 0)
    ? boqItems
    : [
        { itemCode: 'RHD-EW-02', description: 'Cold Milling & Removal of Damaged Pavement to 50mm Depth', unit: 'm3', quantity: 28.5, unitRateBdt: 480, totalCostBdt: 13680 },
        { itemCode: 'RHD-BASE-04', description: 'Crushed Stone Aggregate Base Course (Grade-1) 98% MDD', unit: 'm3', quantity: 57.0, unitRateBdt: 6200, totalCostBdt: 353400 },
        { itemCode: 'RHD-GEO-07', description: 'Non-woven High Permeability Geotextile Membrane for Sub-base', unit: 'm2', quantity: 418.0, unitRateBdt: 340, totalCostBdt: 142120 },
        { itemCode: 'RHD-BIT-01', description: 'Rapid Setting Cationic Bitumen Emulsion Tack Coat (CRS-1)', unit: 'm2', quantity: 380.0, unitRateBdt: 95, totalCostBdt: 36100 },
        { itemCode: 'RHD-AC-05', description: 'Hot Mix Asphalt Concrete Wearing Course (50mm) with PMB', unit: 'm3', quantity: 19.0, unitRateBdt: 21400, totalCostBdt: 406600 },
      ];

  const totalCost = boqTotalBdt || itemsToRender.reduce((sum, item) => sum + item.totalCostBdt, 0);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);

  itemsToRender.forEach((item, index) => {
    const rowY = p2Y + index * 9;
    if (index % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(14, rowY, 182, 9, 'F');
    }

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.text(item.itemCode, 16, rowY + 5.5);

    doc.setFont('helvetica', 'normal');
    const cleanDesc = item.description.length > 52 ? item.description.substring(0, 50) + '...' : item.description;
    doc.text(cleanDesc, 42, rowY + 5.5);

    doc.text(item.unit, 135, rowY + 5.5);
    doc.text(String(item.quantity), 148, rowY + 5.5);
    doc.text(item.unitRateBdt.toLocaleString('en-IN'), 160, rowY + 5.5);
    doc.text(item.totalCostBdt.toLocaleString('en-IN'), 178, rowY + 5.5);
  });

  const totalY = p2Y + itemsToRender.length * 9 + 4;
  doc.setFillColor(241, 245, 249);
  doc.rect(14, totalY, 182, 9, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text('GRAND TOTAL ESTIMATED REPAIR COST (BDT):', 16, totalY + 6);
  doc.setTextColor(16, 185, 129);
  doc.text(`BDT ${totalCost.toLocaleString('en-IN')} (Tk ${(totalCost / 100000).toFixed(2)} Lakh)`, 130, totalY + 6);

  // Mandatory RHD Material & Drainage Clauses
  const specsY = totalY + 16;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text('3. RHD Quality Assurance & Monsoon Resilience Directives', 14, specsY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);

  const directives = [
    '1. Bitumen Specification: Grade 60/70 conforming to AASHTO M20. For national highways N1 and N8, Polymer Modified Bitumen (PMB) is mandatory.',
    '2. Aggregate Quality: Minimum 100% crushed granite boulders from Sylhet Bholaganj or imported stone. Aggregate Crushing Value (ACV) must be <= 24%.',
    '3. Compaction Control: Pavement layers must achieve minimum 98% Modified Proctor Density (MDD) verified with nuclear density gauge or sand replacement.',
    '4. Monsoon Water-proofing: Roadside drainage camber must be maintained at minimum 3.0% cross-slope to eliminate standing water cavitation.',
  ];

  directives.forEach((d, idx) => {
    doc.text(d, 16, specsY + 6 + idx * 5.5);
  });

  doc.text(`Page 2 of 2 · Roads and Highways Department, Dhaka, Bangladesh`, 105, 285, { align: 'center' });

  // Save PDF
  const filename = `RoadEye_AI_RHD_Report_${dateStr.replace(/ /g, '_')}.pdf`;
  doc.save(filename);
}
