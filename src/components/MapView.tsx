/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { RoadIncident, BANGLADESH_DIVISIONS } from '../data/bangladesh-roads';

interface MapViewProps {
  incidents: RoadIncident[];
  onSelectIncident: (incident: RoadIncident) => void;
  onOpenScannerWithIncident?: (incident: RoadIncident) => void;
  onOpenBoqWithIncident?: (incident: RoadIncident) => void;
  onAddNewPin: (coords: [number, number]) => void;
  onOpenExportModal?: (division: string) => void;
  onUpdateStatus?: (incidentId: string, newStatus: RoadIncident['status']) => void;
}

// Leaflet tooltips/divIcons take raw HTML strings. Incident fields can come
// from user input (the Report Hazard form), so escape them before interpolating.
function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Bounding box for Bangladesh strictly: Lat ~20.4 to 26.8, Lng ~87.9 to 92.9
const BANGLADESH_BOUNDS = L.latLngBounds([20.4, 87.9], [26.8, 92.9]);

// Divisional geographic centers & zoom levels focused on Dhaka and Noakhali
const DIVISION_CENTERS: Record<string, { coords: [number, number]; zoom: number }> = {
  'All (Dhaka & Noakhali)': { coords: [23.45, 90.75], zoom: 7.8 },
  'All Divisions': { coords: [23.45, 90.75], zoom: 7.8 },
  'Dhaka': { coords: [23.8103, 90.4125], zoom: 11.5 },
  'Noakhali': { coords: [22.8800, 91.1000], zoom: 11.5 },
};

// Simplified high-precision polygon tracing the international boundary of Bangladesh
const BANGLADESH_BORDER_COORDS: [number, number][] = [
  // North-West (Panchagarh / Tetulia)
  [26.634, 88.487],
  [26.435, 88.204],
  [26.045, 88.356],
  [25.840, 88.250],
  [25.590, 88.165],
  [25.320, 88.450],
  [25.176, 88.756],
  [24.950, 88.550],
  // West (Chapainawabganj, Rajshahi, Kushtia, Meherpur, Jashore, Satkhira)
  [24.786, 88.196],
  [24.475, 88.182],
  [24.250, 88.350],
  [24.167, 88.625],
  [23.820, 88.683],
  [23.515, 88.650],
  [23.275, 88.825],
  [22.850, 88.940],
  [22.500, 89.020],
  [22.250, 89.050],
  [21.750, 89.200],
  [21.650, 89.500],
  // South (Sundarbans, Patuakhali, Meghna estuary, Noakhali coast, Chittagong, Cox's Bazar, Teknaf)
  [21.800, 89.850],
  [21.850, 90.150],
  [21.900, 90.350],
  [22.050, 90.850],
  [22.350, 91.350],
  [22.150, 91.750],
  [21.750, 91.950],
  [21.450, 91.970],
  [20.900, 92.200],
  [20.650, 92.350],
  [20.750, 92.370],
  // South-East / East (Myanmar border, Bandarban, Rangamati, Khagrachari)
  [21.150, 92.230],
  [21.400, 92.350],
  [21.650, 92.480],
  [22.050, 92.520],
  [22.350, 92.450],
  [22.650, 92.250],
  [23.000, 92.280],
  [23.250, 92.350],
  [23.500, 92.250],
  [23.750, 92.300],
  [23.950, 91.950],
  [24.150, 92.100],
  // North-East (Sylhet, Moulvibazar, Sunamganj, Tamabil)
  [24.450, 92.250],
  [24.750, 92.350],
  [25.050, 92.220],
  [25.180, 91.750],
  [25.180, 91.200],
  // North (Meghalaya / Assam border: Netrokona, Mymensingh, Sherpur, Kurigram, Lalmonirhat)
  [25.200, 90.650],
  [25.150, 90.150],
  [25.280, 89.750],
  [25.750, 89.850],
  [26.050, 89.450],
  [26.250, 89.150],
  [26.500, 88.750],
  [26.634, 88.487],
];

// Inverted world polygon: exterior ring covers outer world, inner ring is Bangladesh hole
const WORLD_EXTERIOR: [number, number][] = [
  [85, -180],
  [85, 180],
  [-85, 180],
  [-85, -180],
  [85, -180],
];

export const MapView: React.FC<MapViewProps> = ({
  incidents,
  onSelectIncident,
  onOpenScannerWithIncident,
  onOpenBoqWithIncident,
  onAddNewPin,
  onOpenExportModal,
  onUpdateStatus,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  const [selectedDivision, setSelectedDivision] = useState<string>('All (Dhaka & Noakhali)');
  const [severityFilter, setSeverityFilter] = useState<'all' | 'critical' | 'poor' | 'satisfactory'>('all');
  const [selectedDistressType, setSelectedDistressType] = useState<string>('all');
  const [activeIncident, setActiveIncident] = useState<RoadIncident | null>(incidents[0] || null);

  // Synchronize activeIncident when incidents prop updates
  useEffect(() => {
    if (activeIncident) {
      const updated = incidents.find((i) => i.id === activeIncident.id);
      if (updated && (updated.status !== activeIncident.status || updated.pci !== activeIncident.pci || updated.estimatedBudgetBdt !== activeIncident.estimatedBudgetBdt)) {
        setActiveIncident(updated);
      }
    } else if (incidents.length > 0) {
      setActiveIncident(incidents[0]);
    }
  }, [incidents]);

  // Initialize Leaflet Map strictly restricted to Bangladesh
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    // Center on central Bangladesh focused between Dhaka and Noakhali
    const map = L.map(mapContainerRef.current, {
      center: [23.45, 90.75],
      zoom: 7.8,
      minZoom: 7, // Strictly restricts zoom-out so outside countries cannot be inspected
      maxZoom: 18,
      maxBounds: BANGLADESH_BOUNDS, // Hard geofence preventing panning outside Bangladesh
      maxBoundsViscosity: 1.0, // 100% hard clamping: cannot drag viewport outside BD
      bounceAtZoomLimits: true,
      zoomControl: true,
    });

    // High-resolution OpenStreetMap tiles restricted to Bangladesh bounding box
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors | RHD Bangladesh',
      maxZoom: 18,
      minZoom: 7,
      bounds: BANGLADESH_BOUNDS,
      noWrap: true,
    }).addTo(map);

    // Add Inverted Polygon Mask to completely blank out all countries outside Bangladesh
    L.polygon([WORLD_EXTERIOR, BANGLADESH_BORDER_COORDS], {
      stroke: true,
      color: '#10b981', // Crisp emerald boundary outlining Bangladesh
      weight: 2.2,
      opacity: 0.95,
      fillColor: '#020617', // Match dark application theme
      fillOpacity: 0.97, // Completely conceals foreign lands (India, Myanmar, etc.)
      interactive: false,
    }).addTo(map);

    // Add visual division highlight zones for Dhaka and Noakhali
    // 1. Dhaka Division Highlight
    L.circle([23.8103, 90.4125], {
      radius: 28000,
      color: '#10b981',
      weight: 1.5,
      dashArray: '5, 8',
      fillColor: '#10b981',
      fillOpacity: 0.05,
      interactive: false,
    }).addTo(map);

    // 2. Noakhali Division Highlight
    L.circle([22.8800, 91.1000], {
      radius: 28000,
      color: '#38bdf8',
      weight: 1.5,
      dashArray: '5, 8',
      fillColor: '#38bdf8',
      fillOpacity: 0.05,
      interactive: false,
    }).addTo(map);

    const markersGroup = L.layerGroup().addTo(map);
    markersLayerRef.current = markersGroup;
    mapInstanceRef.current = map;

    // Fix grey tile rendering: invalidate size on mount after layout stabilizes
    setTimeout(() => {
      map.invalidateSize();
    }, 150);

    // Also invalidate on container resize
    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
    });
    if (mapContainerRef.current) {
      resizeObserver.observe(mapContainerRef.current);
    }

    // Enable clicking on map to report / inspect coordinate
    map.on('click', (e: L.LeafletEvent) => {
      const mouseEvent = e as L.LeafletMouseEvent;
      if (mouseEvent.latlng) {
        onAddNewPin([mouseEvent.latlng.lat, mouseEvent.latlng.lng]);
      }
    });

    return () => {
      resizeObserver.disconnect();
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // When division filter changes, pan and zoom to division
  const handleDivisionChange = (div: string) => {
    setSelectedDivision(div);
    const map = mapInstanceRef.current;
    if (map && DIVISION_CENTERS[div]) {
      const target = DIVISION_CENTERS[div];
      map.setView(target.coords, target.zoom, { animate: true });
    }
  };

  // Filter incidents strictly
  const filteredIncidents = incidents.filter((item) => {
    if (
      selectedDivision !== 'All (Dhaka & Noakhali)' &&
      selectedDivision !== 'All Divisions' &&
      item.division !== selectedDivision
    ) {
      return false;
    }
    if (severityFilter === 'critical' && item.pci >= 40) return false;
    if (severityFilter === 'poor' && (item.pci < 40 || item.pci >= 60)) return false;
    if (severityFilter === 'satisfactory' && item.pci < 60) return false;
    if (selectedDistressType !== 'all' && item.primaryDistress !== selectedDistressType) return false;
    return true;
  });

  // Update Markers on filter or data change
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    filteredIncidents.forEach((item) => {
      // Determine marker color by PCI
      let markerColor = '#ef4444'; // Red < 40
      if (item.pci >= 70) {
        markerColor = '#10b981'; // Green
      } else if (item.pci >= 55) {
        markerColor = '#f59e0b'; // Amber
      } else if (item.pci >= 40) {
        markerColor = '#f97316'; // Orange
      }

      const customIcon = L.divIcon({
        className: 'custom-road-marker',
        html: `
          <div style="
            position: relative;
            display: flex;
            align-items: center;
            justify-content: center;
            width: 32px;
            height: 32px;
            border-radius: 50%;
            background: #090d16;
            border: 2px solid ${markerColor};
            box-shadow: 0 4px 12px rgba(0,0,0,0.6);
            cursor: pointer;
            transition: transform 0.15s ease;
          ">
            <span style="
              font-family: 'JetBrains Mono', monospace;
              font-size: 10px;
              font-weight: 700;
              color: ${markerColor};
            ">${escapeHtml(item.pci)}</span>
          </div>
        `,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });

      const marker = L.marker(item.coordinates, { icon: customIcon });

      marker.bindTooltip(`
        <div style="font-family: sans-serif; font-size: 12px; line-height: 1.4;">
          <strong style="color: #f8fafc;">${escapeHtml(item.roadName)}</strong><br/>
          <span style="color: #94a3b8;">${escapeHtml(item.district)} (${escapeHtml(item.division)}) · PCI: ${escapeHtml(item.pci)}/100</span><br/>
          <span style="color: ${markerColor}; font-weight: 600;">${escapeHtml(item.conditionRating)} (${escapeHtml(item.status)})</span>
        </div>
      `, {
        direction: 'top',
        offset: [0, -14],
        className: 'road-map-tooltip',
      });

      marker.on('click', () => {
        setActiveIncident(item);
        onSelectIncident(item);
        map.setView(item.coordinates, Math.max(map.getZoom(), 11), { animate: true });
      });

      marker.addTo(layer);
    });
  }, [filteredIncidents]);

  const handleFlyTo = (coords: [number, number], incident: RoadIncident) => {
    setActiveIncident(incident);
    onSelectIncident(incident);
    if (mapInstanceRef.current) {
      mapInstanceRef.current.setView(coords, 12.5, { animate: true });
    }
  };

  const dhakaCount = incidents.filter((i) => i.division === 'Dhaka').length;
  const noakhaliCount = incidents.filter((i) => i.division === 'Noakhali').length;

  return (
    <div className="space-y-4">
      {/* Top Filter & Telemetry Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Division Filter Tabs: Dhaka & Noakhali Focused */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
            {BANGLADESH_DIVISIONS.map((div) => {
              const count =
                div === 'Dhaka'
                  ? dhakaCount
                  : div === 'Noakhali'
                  ? noakhaliCount
                  : incidents.length;
              return (
                <button
                  key={div}
                  onClick={() => handleDivisionChange(div)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 cursor-pointer ${
                    selectedDivision === div
                      ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 shadow-sm'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800 border border-transparent'
                  }`}
                >
                  <span>{div}</span>
                  <span className="font-mono text-[10px] bg-slate-950/80 px-1.5 py-0.5 rounded-full border border-slate-800">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Secondary Filter Controls */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Severity segmented buttons */}
            <div className="flex items-center p-1 bg-slate-950 rounded-lg border border-slate-800">
              <button
                onClick={() => setSeverityFilter('all')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  severityFilter === 'all'
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                All PCI
              </button>
              <button
                onClick={() => setSeverityFilter('critical')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  severityFilter === 'critical'
                    ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Critical (&lt;40)
              </button>
              <button
                onClick={() => setSeverityFilter('poor')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  severityFilter === 'poor'
                    ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Poor (40-59)
              </button>
              <button
                onClick={() => setSeverityFilter('satisfactory')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  severityFilter === 'satisfactory'
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Fair/Good (60+)
              </button>
            </div>

            {/* Distress type selector */}
            <select
              value={selectedDistressType}
              onChange={(e) => setSelectedDistressType(e.target.value)}
              className="bg-slate-950 text-slate-300 text-xs rounded-lg border border-slate-800 px-3 py-1.5 focus:outline-none focus:border-emerald-500 cursor-pointer"
            >
              <option value="all">All Distress Types</option>
              <option value="pothole_deep">Deep Potholes (গর্ত)</option>
              <option value="alligator_cracking">Alligator Cracking (ফাটল)</option>
              <option value="rutting">Axle Rutting (খাঁজ)</option>
              <option value="waterlogged_depression">Waterlogged Depression (জলাবদ্ধতা)</option>
              <option value="edge_break">Shoulder / Edge Break (ভাঙা কিনারা)</option>
            </select>

            {/* Export Report Button */}
            <button
              onClick={() => onOpenExportModal && onOpenExportModal(selectedDivision)}
              className="px-3 py-1.5 text-xs font-semibold text-emerald-300 bg-slate-950 hover:bg-slate-800 hover:text-white border border-emerald-500/40 rounded-lg flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 shadow-sm"
              title="Export current view as PDF, CSV, PNG, JPG, or all files"
            >
              <span className="font-mono">↓</span> Export Dossier (PDF/CSV/PNG/JPG)
            </button>
          </div>
        </div>
      </div>

      {/* Main Grid: Map & Active Corridor Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Map Container */}
        <div className="lg:col-span-8 bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl flex flex-col h-[600px] relative">
          <div className="p-3 bg-slate-950/90 border-b border-slate-800 flex items-center justify-between text-xs text-slate-400">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span className="font-medium text-slate-200">
                Bangladesh Road Network · Dhaka & Noakhali Highway Divisions
              </span>
              <span className="text-slate-600">|</span>
              <span className="font-mono tabular-nums text-emerald-400 font-semibold">{filteredIncidents.length} active damaged corridors</span>
            </div>
            
            {/* Quick Map Focus Controls */}
            <div className="flex items-center gap-1.5 font-mono text-[11px]">
              <button
                onClick={() => handleDivisionChange('Dhaka')}
                className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 hover:border-emerald-500/50 cursor-pointer"
                title="Pan directly to Dhaka Urban & Highway Corridors"
              >
                Dhaka
              </button>
              <button
                onClick={() => handleDivisionChange('Noakhali')}
                className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 hover:border-sky-500/50 cursor-pointer"
                title="Pan directly to Noakhali District Corridors"
              >
                Noakhali
              </button>
              <button
                onClick={() => handleDivisionChange('All (Dhaka & Noakhali)')}
                className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 cursor-pointer"
                title="View full Bangladesh territory"
              >
                BD Map
              </button>
            </div>
          </div>

          <div ref={mapContainerRef} className="flex-1 w-full h-full min-h-[500px] z-10" />

          {/* Quick instructions and Bangladesh Geofence indicator */}
          <div className="absolute bottom-3 left-3 z-20 flex items-center gap-2 bg-slate-950/90 backdrop-blur-sm border border-slate-800/80 px-3 py-1.5 rounded-lg text-[11px] text-slate-400 shadow-md">
            <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
            <span>BD Exclusive Map · Strict Geofence Active (Foreign maps removed)</span>
          </div>

          {/* Legend badge on bottom right */}
          <div className="absolute bottom-3 right-3 z-20 hidden sm:flex items-center gap-3 font-mono text-[11px] bg-slate-950/90 backdrop-blur-sm border border-slate-800/80 px-3 py-1.5 rounded-lg text-slate-400 shadow-md">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span> PCI &lt; 40
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span> PCI 40-59
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> PCI 60+
            </span>
          </div>
        </div>

        {/* Selected Incident Inspector Drawer */}
        <div className="lg:col-span-4 bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
          {activeIncident ? (
            <div className="space-y-4">
              {/* Header with PCI gauge */}
              <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
                <div>
                  <div className="text-xs font-mono text-emerald-400 uppercase tracking-wider font-semibold">
                    {activeIncident.highwayCode} · {activeIncident.division} Division
                  </div>
                  <h3 className="text-base font-bold text-white mt-0.5">
                    {activeIncident.roadName}
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5 font-medium">
                    {activeIncident.roadNameBengali}
                  </p>
                </div>

                {/* Circular PCI Meter */}
                <div className="shrink-0 text-center bg-slate-950 border border-slate-800 rounded-xl p-2.5 min-w-[70px]">
                  <div className={`text-xl font-black font-mono tabular-nums ${
                    activeIncident.pci < 40 ? 'text-rose-400' : activeIncident.pci < 60 ? 'text-amber-400' : 'text-emerald-400'
                  }`}>
                    {activeIncident.pci}
                  </div>
                  <div className="text-[10px] uppercase font-medium text-slate-400 mt-0.5">PCI Score</div>
                </div>
              </div>

              {/* Location & Status unboxed metadata */}
              <div className="space-y-1.5 text-xs text-slate-300">
                <div className="flex items-start gap-2">
                  <span className="text-slate-500 shrink-0">District:</span>
                  <span className="font-semibold text-emerald-300">{activeIncident.district}</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="text-slate-500 shrink-0">Chainage:</span>
                  <span className="font-mono text-slate-200">{activeIncident.locationDetails}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-slate-500 shrink-0">Status:</span>
                  <select
                    value={activeIncident.status}
                    onChange={(e) => {
                      const newStatus = e.target.value as RoadIncident['status'];
                      if (onUpdateStatus) {
                        onUpdateStatus(activeIncident.id, newStatus);
                      }
                      setActiveIncident({
                        ...activeIncident,
                        status: newStatus,
                        statusBengali:
                          newStatus === 'Pending Review'
                            ? 'পর্যালোচনাধীন'
                            : newStatus === 'Tender Allocated'
                            ? 'দরপত্র বরাদ্দকৃত'
                            : newStatus === 'In Repair'
                            ? 'মেরামত চলছে'
                            : 'মেরামত সম্পন্ন ও পরীক্ষিত',
                      });
                    }}
                    className="bg-slate-950 text-white font-medium text-xs px-2 py-0.5 rounded border border-slate-800 focus:outline-none focus:border-emerald-500 cursor-pointer"
                  >
                    <option value="Pending Review">Pending Review (পর্যালোচনাধীন)</option>
                    <option value="Tender Allocated">Tender Allocated (দরপত্র বরাদ্দকৃত)</option>
                    <option value="In Repair">In Repair (মেরামত চলছে)</option>
                    <option value="Repaired & Verified">Repaired & Verified (মেরামত সম্পন্ন)</option>
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-slate-500 shrink-0">RHD Division:</span>
                  <span className="text-slate-200">{activeIncident.rhdDivisionInCharge}</span>
                </div>
              </div>

              {/* Distress Breakdown Card */}
              <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 space-y-2">
                <div className="text-xs font-semibold text-slate-300 flex items-center justify-between">
                  <span>Pavement Distress Profile</span>
                  <span className="font-mono uppercase text-[11px] text-amber-400 font-bold">
                    {activeIncident.primaryDistress.replace('_', ' ')}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center text-xs py-1 border-t border-b border-slate-900">
                  <div>
                    <div className="text-slate-400 text-[10px]">Damaged Area</div>
                    <div className="font-mono font-bold text-white tabular-nums">{activeIncident.distressAreaSqMeters} m²</div>
                  </div>
                  <div>
                    <div className="text-slate-400 text-[10px]">Avg Depth</div>
                    <div className="font-mono font-bold text-white tabular-nums">{activeIncident.depthCm} cm</div>
                  </div>
                  <div>
                    <div className="text-slate-400 text-[10px]">Est. Repair</div>
                    <div className="font-mono font-bold text-emerald-400 tabular-nums">৳ {(activeIncident.estimatedBudgetBdt / 100000).toFixed(1)}L</div>
                  </div>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed pt-1">
                  {activeIncident.description}
                </p>
              </div>

              {/* Root Cause Diagnostics */}
              <div className="border border-slate-800 rounded-lg p-3 bg-slate-950/60 text-xs">
                <span className="text-slate-400 font-medium">Root Cause (RHD Engineering Assessment): </span>
                <span className="text-slate-300">{activeIncident.rootCause}</span>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  onClick={() => onOpenScannerWithIncident && onOpenScannerWithIncident(activeIncident)}
                  className="px-3 py-2 text-xs font-semibold text-white bg-slate-800 hover:bg-slate-700 active:bg-slate-900 rounded-lg transition-colors border border-slate-700 cursor-pointer text-center"
                >
                  AI Vision Scan
                </button>
                <button
                  onClick={() => onOpenBoqWithIncident && onOpenBoqWithIncident(activeIncident)}
                  className="px-3 py-2 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 active:bg-emerald-500 rounded-lg transition-colors cursor-pointer text-center"
                >
                  Calculate BOQ
                </button>
              </div>
            </div>
          ) : (
            <div className="text-center py-12 text-slate-500 text-xs">
              Select a road corridor on the map to inspect telemetry and engineering data.
            </div>
          )}

          {/* Quick List of High-Priority Corridors */}
          <div className="border-t border-slate-800 pt-3">
            <div className="text-xs font-semibold text-slate-400 mb-2 flex items-center justify-between">
              <span>Dhaka & Noakhali Hotspots</span>
              <span className="text-[10px] font-mono text-slate-500">Sorted by Priority</span>
            </div>
            <div className="space-y-1.5 max-h-[170px] overflow-y-auto pr-1">
              {incidents.slice(0, 6).map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleFlyTo(item.coordinates, item)}
                  className={`w-full text-left p-2 rounded-lg text-xs transition-colors flex items-center justify-between cursor-pointer ${
                    activeIncident?.id === item.id
                      ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/30'
                      : 'bg-slate-950/60 hover:bg-slate-800 text-slate-300 border border-slate-800/60'
                  }`}
                >
                  <div className="truncate mr-2">
                    <div className="font-medium truncate flex items-center gap-1.5">
                      <span>{item.roadName}</span>
                      <span className={`text-[9px] px-1 py-0.2 rounded font-mono ${
                        item.division === 'Dhaka' ? 'bg-emerald-950 text-emerald-400 border border-emerald-800' : 'bg-sky-950 text-sky-400 border border-sky-800'
                      }`}>
                        {item.division}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-500">{item.district} · {item.primaryDistress.replace('_', ' ')}</div>
                  </div>
                  <div className="font-mono text-[11px] font-bold shrink-0 tabular-nums text-right">
                    PCI {item.pci}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
