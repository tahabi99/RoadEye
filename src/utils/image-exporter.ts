/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { RoadIncident } from '../data/bangladesh-roads';
import { calculateReportSummary } from './export-helpers';

export interface ImageExportOptions {
  incidents: RoadIncident[];
  filterDivision?: string;
  format: 'png' | 'jpg';
  quality?: number; // for jpg (0.92 default)
}

/**
 * Generates an executive infographic canvas snapshot and triggers a PNG or JPG download.
 */
export async function exportRhdReportImage(options: ImageExportOptions): Promise<void> {
  const { incidents, filterDivision = 'All Divisions', format, quality = 0.92 } = options;

  const width = 1600;
  const height = 1050;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const summary = calculateReportSummary(incidents);
  const dateStr = new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  // Background
  ctx.fillStyle = '#020617'; // slate-950
  ctx.fillRect(0, 0, width, height);

  // Decorative top accent line
  const grad = ctx.createLinearGradient(0, 0, width, 0);
  grad.addColorStop(0, '#10b981'); // emerald
  grad.addColorStop(0.5, '#38bdf8'); // sky
  grad.addColorStop(1, '#f59e0b'); // amber
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, 6);

  // Top Header Area
  ctx.fillStyle = '#0f172a'; // slate-900
  ctx.fillRect(40, 24, width - 80, 110);
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1;
  ctx.strokeRect(40, 24, width - 80, 110);

  // Government Banner
  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 13px system-ui, -apple-system, sans-serif';
  ctx.fillText('GOVERNMENT OF THE PEOPLE\'S REPUBLIC OF BANGLADESH · ROADS AND HIGHWAYS DEPARTMENT', 65, 52);

  // Title
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px system-ui, -apple-system, sans-serif';
  ctx.fillText('RoadEye AI — Pavement Condition & Repair Intelligence Report', 65, 86);

  // Metadata Subtitle
  ctx.fillStyle = '#10b981';
  ctx.font = '600 13px system-ui, -apple-system, sans-serif';
  ctx.fillText(`SCOPE: ${filterDivision.toUpperCase()}`, 65, 112);

  ctx.fillStyle = '#64748b';
  ctx.font = '13px system-ui, -apple-system, sans-serif';
  ctx.fillText(`· Standard: ASTM D6433 & RHD Schedule of Rates · Date: ${dateStr} · Ref: RHD-EXP-${Date.now().toString().slice(-6)}`, 220, 112);

  // 4 KPI Summary Cards
  const cardY = 155;
  const cardW = (width - 80 - 45) / 4;
  const cardH = 95;

  const kpis = [
    { title: 'MONITORED CORRIDORS', value: String(summary.totalCount), subtitle: 'National & Regional Routes', valColor: '#ffffff' },
    { title: 'CRITICAL HAZARDS (P1)', value: String(summary.criticalCount), subtitle: 'PCI < 40 · 24h Response', valColor: '#f43f5e' },
    { title: 'UNDER ACTIVE REPAIR', value: String(summary.inRepairCount), subtitle: 'Tender Dispatched', valColor: '#fbbf24' },
    { title: 'TOTAL ESTIMATED REPAIR', value: `Tk ${summary.totalBudgetLakhBdt.toFixed(1)}L`, subtitle: `BDT ${(summary.totalBudgetBdt / 10000000).toFixed(2)} Crore`, valColor: '#34d399' },
  ];

  kpis.forEach((kpi, idx) => {
    const x = 40 + idx * (cardW + 15);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x, cardY, cardW, cardH);
    ctx.strokeStyle = '#1e293b';
    ctx.strokeRect(x, cardY, cardW, cardH);

    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 11px system-ui, -apple-system, sans-serif';
    ctx.fillText(kpi.title, x + 20, cardY + 28);

    ctx.fillStyle = kpi.valColor;
    ctx.font = 'bold 28px monospace';
    ctx.fillText(kpi.value, x + 20, cardY + 62);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px system-ui, -apple-system, sans-serif';
    ctx.fillText(kpi.subtitle, x + 20, cardY + 82);
  });

  // Table Container
  const tableY = 275;
  const tableW = width - 80;
  const tableH = 680;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(40, tableY, tableW, tableH);
  ctx.strokeStyle = '#1e293b';
  ctx.strokeRect(40, tableY, tableW, tableH);

  // Table Header
  ctx.fillStyle = '#090d16';
  ctx.fillRect(40, tableY, tableW, 40);
  ctx.strokeStyle = '#1e293b';
  ctx.strokeRect(40, tableY, tableW, 40);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 12px system-ui, -apple-system, sans-serif';

  ctx.fillText('TICKET ID', 60, tableY + 25);
  ctx.fillText('HIGHWAY CORRIDOR NAME', 190, tableY + 25);
  ctx.fillText('DIVISION', 600, tableY + 25);
  ctx.fillText('DISTRESS TYPE', 760, tableY + 25);
  ctx.fillText('PCI SCORE', 990, tableY + 25);
  ctx.fillText('STATUS', 1140, tableY + 25);
  ctx.fillText('EST. BUDGET', 1370, tableY + 25);

  // Table Rows (render up to 10 incidents)
  const rows = incidents.slice(0, 10);
  const rowH = 58;

  rows.forEach((item, idx) => {
    const y = tableY + 40 + idx * rowH;

    // Alternating row background
    if (idx % 2 === 1) {
      ctx.fillStyle = '#0b1120';
      ctx.fillRect(40, y, tableW, rowH);
    }

    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(40, y + rowH);
    ctx.lineTo(40 + tableW, y + rowH);
    ctx.stroke();

    // Ticket ID
    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 12px monospace';
    ctx.fillText(item.id, 60, y + 26);
    ctx.fillStyle = '#64748b';
    ctx.font = '11px monospace';
    ctx.fillText(item.highwayCode, 60, y + 44);

    // Road Name
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px system-ui, -apple-system, sans-serif';
    const truncatedRoad = item.roadName.length > 36 ? item.roadName.substring(0, 34) + '...' : item.roadName;
    ctx.fillText(truncatedRoad, 190, y + 26);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px system-ui, -apple-system, sans-serif';
    ctx.fillText(item.district + ' · ' + item.locationDetails.slice(0, 42), 190, y + 44);

    // Division
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '12px system-ui, -apple-system, sans-serif';
    ctx.fillText(item.division, 600, y + 34);

    // Distress
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '12px monospace';
    ctx.fillText(item.primaryDistress.replace('_', ' ').toUpperCase(), 760, y + 26);
    ctx.fillStyle = '#64748b';
    ctx.font = '11px monospace';
    ctx.fillText(`${item.distressAreaSqMeters} m² · ${item.depthCm} cm depth`, 760, y + 44);

    // PCI Badge Box
    const pciColor = item.pci < 40 ? '#f43f5e' : item.pci < 60 ? '#fbbf24' : '#34d399';
    ctx.fillStyle = '#020617';
    ctx.fillRect(990, y + 14, 85, 30);
    ctx.strokeStyle = pciColor;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(990, y + 14, 85, 30);

    ctx.fillStyle = pciColor;
    ctx.font = 'bold 14px monospace';
    ctx.fillText(`PCI ${item.pci}`, 1005, y + 34);

    // Status
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '12px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(item.status, 1140, y + 26);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px "Hind Siliguri", "Noto Sans Bengali", system-ui, sans-serif';
    ctx.fillText(item.statusBengali, 1140, y + 44);

    // Estimated Budget
    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 13px monospace';
    ctx.fillText(`Tk ${(item.estimatedBudgetBdt / 100000).toFixed(1)} Lakh`, 1370, y + 26);
    ctx.fillStyle = '#64748b';
    ctx.font = '11px monospace';
    ctx.fillText(`BDT ${item.estimatedBudgetBdt.toLocaleString('en-IN')}`, 1370, y + 44);
  });

  // Footer bar on image
  ctx.fillStyle = '#090d16';
  ctx.fillRect(40, tableY + tableH - 45, tableW, 45);
  ctx.strokeStyle = '#1e293b';
  ctx.strokeRect(40, tableY + tableH - 45, tableW, 45);

  ctx.fillStyle = '#64748b';
  ctx.font = '11px system-ui, -apple-system, sans-serif';
  ctx.fillText('RoadEye AI Civil Engineering Telemetry · Roads and Highways Department (RHD), Dhaka, Bangladesh', 60, tableY + tableH - 18);

  ctx.fillStyle = '#34d399';
  ctx.font = 'bold 11px monospace';
  ctx.fillText('OFFICIAL DIGITAL WORK ORDER RECORD', width - 360, tableY + tableH - 18);

  // Convert canvas to Blob
  const mimeType = format === 'jpg' ? 'image/jpeg' : 'image/png';
  const extension = format === 'jpg' ? 'jpg' : 'png';

  canvas.toBlob(
    (blob) => {
      if (blob) {
        const filename = `RoadEye_AI_RHD_Telemetry_${dateStr.replace(/ /g, '_')}.${extension}`;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 2000);
      }
    },
    mimeType,
    quality
  );
}
