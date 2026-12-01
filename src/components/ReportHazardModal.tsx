/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { RoadIncident } from '../data/bangladesh-roads';
import { calculatePCI } from '../utils/pci-calculator';

const DIVISION_DISTRICTS: Record<string, string[]> = {
  Dhaka: ['Dhaka Metropolitan', 'Gazipur', 'Narayanganj', 'Munshiganj', 'Manikganj', 'Narsingdi', 'Tangail'],
  Noakhali: ['Maijdee Sadar', 'Begumganj / Chaumuhani', 'Sonaimuri', 'Chatkhil', 'Companiganj / Basurhat', 'Senbagh', 'Subarnachar', 'Hatiya', 'Kabirhat'],
};

interface ReportHazardModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmitIncident: (newIncident: RoadIncident) => void;
  initialCoords?: [number, number];
}

// The open/closed check lives in this wrapper so the form component below
// always calls the same hooks on every render (Rules of Hooks). Returning
// early before the hooks crashed the app when the modal was closed.
export const ReportHazardModal: React.FC<ReportHazardModalProps> = (props) => {
  if (!props.isOpen) return null;
  return <ReportHazardForm {...props} />;
};

const ReportHazardForm: React.FC<ReportHazardModalProps> = ({
  onClose,
  onSubmitIncident,
  initialCoords,
}) => {
  const [roadName, setRoadName] = useState<string>('');
  const [roadNameBn, setRoadNameBn] = useState<string>('');
  const [division, setDivision] = useState<RoadIncident['division']>('Dhaka');
  const [district, setDistrict] = useState<string>('Dhaka Metropolitan');
  const [locationDetails, setLocationDetails] = useState<string>('');
  const [highwayCode, setHighwayCode] = useState<string>('N1');
  const [distressType, setDistressType] = useState<RoadIncident['primaryDistress']>('pothole_deep');
  const [areaSqM, setAreaSqM] = useState<number>(35);
  const [depthCm, setDepthCm] = useState<number>(12);
  const [notes, setNotes] = useState<string>('');
  const [lat, setLat] = useState<number>(initialCoords ? Number(initialCoords[0].toFixed(5)) : 23.8103);
  const [lng, setLng] = useState<number>(initialCoords ? Number(initialCoords[1].toFixed(5)) : 90.4125);

  // Synchronize coordinates when user clicks a new location on the map
  useEffect(() => {
    if (initialCoords && initialCoords.length === 2) {
      setLat(Number(initialCoords[0].toFixed(5)));
      setLng(Number(initialCoords[1].toFixed(5)));
    }
  }, [initialCoords]);

  const handleDivisionChange = (newDivision: RoadIncident['division']) => {
    setDivision(newDivision);
    const districtsForDiv = DIVISION_DISTRICTS[newDivision];
    if (districtsForDiv && districtsForDiv.length > 0) {
      setDistrict(districtsForDiv[0]);
    }
    // If coords are still defaults, snap to the division center
    if (!initialCoords) {
      if (newDivision === 'Noakhali') {
        setLat(22.8710);
        setLng(91.0975);
      } else {
        setLat(23.8103);
        setLng(90.4125);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roadName.trim()) return;

    // Calculate initial PCI for reported incident
    const pciCalc = calculatePCI({
      sampleAreaSqMeters: 100,
      distresses: [
        {
          type: distressType,
          severity: depthCm > 10 || areaSqM > 50 ? 'critical' : 'high',
          affectedAreaSqMeters: areaSqM,
          depthCm: depthCm,
        },
      ],
    });

    const ticketId = `RHD-${division.substring(0, 2).toUpperCase()}-2026-${Math.floor(1000 + Math.random() * 9000)}`;

    const newIncident: RoadIncident = {
      id: ticketId,
      roadName: roadName.trim(),
      roadNameBengali: roadNameBn.trim() || roadName.trim(),
      highwayCode: highwayCode || 'LGD',
      division,
      district: district.trim(),
      locationDetails: locationDetails.trim() || 'Chainage 00+500',
      coordinates: [lat, lng],
      roadClass: 'national_highway',
      pci: pciCalc.pci,
      conditionRating: pciCalc.conditionRating,
      primaryDistress: distressType,
      distressAreaSqMeters: areaSqM,
      depthCm: depthCm,
      dailyTrafficPcu: 25000,
      monsoonFloodRisk: depthCm > 8 ? 'high' : 'moderate',
      status: 'Pending Review',
      statusBengali: 'পর্যালোচনাধীন',
      estimatedBudgetBdt: Math.round(areaSqM * 6500),
      rhdDivisionInCharge: `${division} Road Division, RHD`,
      reportedDate: new Date().toISOString().split('T')[0],
      verifiedInspector: 'Citizen Field Telemetry (Pending Field Engr)',
      description: notes.trim() || 'Road distress reported via citizen dispatch portal.',
      rootCause: 'Dynamic traffic impact and unsealed bitumen pavement failure.',
    };

    onSubmitIncident(newIncident);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-xl w-full p-6 space-y-4 shadow-2xl overflow-y-auto max-h-[90vh]">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <h3 className="text-base font-bold text-white">Report Road Hazard & Pavement Distress</h3>
            <p className="text-xs text-slate-400">Roads and Highways Department (RHD) Dispatch System</p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-md text-xs font-mono cursor-pointer"
          >
            ✕ CLOSE
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-slate-300 block mb-1 font-medium">Road / Corridor Name</label>
              <input
                type="text"
                required
                value={roadName}
                onChange={(e) => setRoadName(e.target.value)}
                placeholder="e.g. Mirpur-10 Circle to Kazipara"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="text-slate-300 block mb-1 font-medium">Road Name (Bengali)</label>
              <input
                type="text"
                value={roadNameBn}
                onChange={(e) => setRoadNameBn(e.target.value)}
                placeholder="e.g. মিরপুর-১০ গোলচত্বর"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-slate-300 block mb-1 font-medium">Division</label>
              <select
                value={division}
                onChange={(e) => handleDivisionChange(e.target.value as any)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-emerald-500 cursor-pointer"
              >
                <option value="Dhaka">Dhaka Division (ঢাকা)</option>
                <option value="Noakhali">Noakhali District / Division (নোয়াখালী)</option>
              </select>
            </div>
            <div>
              <label className="text-slate-300 block mb-1 font-medium">District / Upazila</label>
              <input
                type="text"
                required
                list="district-suggestions"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="e.g. Dhaka Metropolitan"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
              />
              <datalist id="district-suggestions">
                {(DIVISION_DISTRICTS[division] || []).map((d) => (
                  <option key={d} value={d} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="text-slate-300 block mb-1 font-medium">Highway Code</label>
              <input
                type="text"
                value={highwayCode}
                onChange={(e) => setHighwayCode(e.target.value)}
                placeholder="e.g. N1, N8, DNCC-5"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-slate-300 block mb-1 font-medium">Distress Classification</label>
              <select
                value={distressType}
                onChange={(e) => setDistressType(e.target.value as any)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-emerald-500 cursor-pointer"
              >
                <option value="pothole_deep">Deep Pothole (গর্ত)</option>
                <option value="alligator_cracking">Alligator Fatigue Crack (ফাটল)</option>
                <option value="rutting">Axle Rutting (খাঁজ)</option>
                <option value="waterlogged_depression">Waterlogged Depression (জলাবদ্ধতা)</option>
                <option value="edge_break">Edge / Shoulder Break (কিনারা ভাঙা)</option>
              </select>
            </div>
            <div>
              <label className="text-slate-300 block mb-1 font-medium">Estimated Area (m²)</label>
              <input
                type="number"
                min="1"
                max="2000"
                value={areaSqM}
                onChange={(e) => setAreaSqM(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-emerald-500 font-mono"
              />
            </div>
            <div>
              <label className="text-slate-300 block mb-1 font-medium">Avg Depth (cm)</label>
              <input
                type="number"
                min="1"
                max="50"
                value={depthCm}
                onChange={(e) => setDepthCm(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-emerald-500 font-mono"
              />
            </div>
          </div>

          {/* GPS Coordinates & Landmark Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-slate-300 block mb-1 font-medium">
                GPS Latitude (°N) {initialCoords ? '· (Pinned from Map)' : ''}
              </label>
              <input
                type="number"
                step="0.00001"
                value={lat}
                onChange={(e) => setLat(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-emerald-500 font-mono"
              />
            </div>
            <div>
              <label className="text-slate-300 block mb-1 font-medium">
                GPS Longitude (°E) {initialCoords ? '· (Pinned from Map)' : ''}
              </label>
              <input
                type="number"
                step="0.00001"
                value={lng}
                onChange={(e) => setLng(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-emerald-500 font-mono"
              />
            </div>
          </div>

          <div>
            <label className="text-slate-300 block mb-1 font-medium">Location Landmark / Chainage</label>
            <input
              type="text"
              value={locationDetails}
              onChange={(e) => setLocationDetails(e.target.value)}
              placeholder="e.g. Near Bus Stand / Pillar 240 / Bridge Approach"
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="text-slate-300 block mb-1 font-medium">Inspector / Reporter Observations</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Describe vehicle swerving, waterlogging depth, or immediate road safety risks..."
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-emerald-500 resize-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 active:bg-emerald-500 rounded-lg transition-colors cursor-pointer"
            >
              Submit Official Hazard Report
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
