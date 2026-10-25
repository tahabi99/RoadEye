/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

interface TopBarProps {
  activeTab: 'map' | 'scanner' | 'boq' | 'monsoon' | 'consult';
  onSelectTab: (tab: 'map' | 'scanner' | 'boq' | 'monsoon' | 'consult') => void;
  onOpenReportModal: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onSelectTab,
  onOpenReportModal,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-slate-950/90 backdrop-blur-md border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark (Single text element, no subtitle in header) */}
        <button
          onClick={() => onSelectTab('map')}
          className="text-lg font-bold tracking-tight text-white hover:text-emerald-400 transition-colors whitespace-nowrap shrink-0 text-left cursor-pointer"
          aria-label="RoadEye AI Home"
        >
          RoadEye AI
        </button>

        {/* Zone 2: Navigation Links (4-5 single-line clean text links with hover underline) */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
          <button
            onClick={() => onSelectTab('map')}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer py-1 ${
              activeTab === 'map'
                ? 'text-emerald-400 border-b-2 border-emerald-400 font-semibold'
                : 'hover:text-white'
            }`}
          >
            Road Network Map
          </button>
          <button
            onClick={() => onSelectTab('scanner')}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer py-1 ${
              activeTab === 'scanner'
                ? 'text-emerald-400 border-b-2 border-emerald-400 font-semibold'
                : 'hover:text-white'
            }`}
          >
            AI Vision Scanner
          </button>
          <button
            onClick={() => onSelectTab('boq')}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer py-1 ${
              activeTab === 'boq'
                ? 'text-emerald-400 border-b-2 border-emerald-400 font-semibold'
                : 'hover:text-white'
            }`}
          >
            RHD Repair BOQ
          </button>
          <button
            onClick={() => onSelectTab('monsoon')}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer py-1 ${
              activeTab === 'monsoon'
                ? 'text-emerald-400 border-b-2 border-emerald-400 font-semibold'
                : 'hover:text-white'
            }`}
          >
            Monsoon Vulnerability
          </button>
          <button
            onClick={() => onSelectTab('consult')}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer py-1 ${
              activeTab === 'consult'
                ? 'text-emerald-400 border-b-2 border-emerald-400 font-semibold'
                : 'hover:text-white'
            }`}
          >
            Engineering Advisor
          </button>
        </nav>

        {/* Zone 3: 1 Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={onOpenReportModal}
            className="px-3.5 py-1.5 sm:px-4 sm:py-2 text-xs font-semibold text-slate-950 bg-emerald-400 rounded-lg hover:bg-emerald-300 active:bg-emerald-500 transition-colors whitespace-nowrap shrink-0 shadow-sm shadow-emerald-500/20 cursor-pointer"
          >
            Report Road Hazard
          </button>
        </div>
      </div>

      {/* Mobile Navigation Strip (visible only on screens < md) */}
      <div className="md:hidden border-t border-slate-900 bg-slate-950/95 px-4 py-2 flex items-center gap-2 overflow-x-auto scrollbar-none">
        <button
          onClick={() => onSelectTab('map')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
            activeTab === 'map'
              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 font-semibold'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          Road Map
        </button>
        <button
          onClick={() => onSelectTab('scanner')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
            activeTab === 'scanner'
              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 font-semibold'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          AI Scanner
        </button>
        <button
          onClick={() => onSelectTab('boq')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
            activeTab === 'boq'
              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 font-semibold'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          Repair BOQ
        </button>
        <button
          onClick={() => onSelectTab('monsoon')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
            activeTab === 'monsoon'
              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 font-semibold'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          Monsoon
        </button>
        <button
          onClick={() => onSelectTab('consult')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
            activeTab === 'consult'
              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 font-semibold'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          AI Advisor
        </button>
      </div>
    </header>
  );
};
