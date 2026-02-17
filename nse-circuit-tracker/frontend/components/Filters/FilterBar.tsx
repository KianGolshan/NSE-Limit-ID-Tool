'use client';

import { Download, Filter } from 'lucide-react';
import { cn } from '@/lib/utils';

interface FilterBarProps {
  circuitType: string;
  onCircuitTypeChange: (type: string) => void;
  bandFilters: number[];
  onBandFiltersChange: (bands: number[]) => void;
  minVolume?: number;
  onMinVolumeChange: (vol: number | undefined) => void;
  onExport: () => void;
  hasData: boolean;
}

const BAND_OPTIONS = [2, 5, 10, 20];

export default function FilterBar({
  circuitType,
  onCircuitTypeChange,
  bandFilters,
  onBandFiltersChange,
  minVolume,
  onMinVolumeChange,
  onExport,
  hasData,
}: FilterBarProps) {
  const toggleBand = (band: number) => {
    if (bandFilters.includes(band)) {
      onBandFiltersChange(bandFilters.filter(b => b !== band));
    } else {
      onBandFiltersChange([...bandFilters, band]);
    }
  };

  return (
    <div className="card flex flex-wrap items-center gap-4">
      <div className="flex items-center gap-2 text-sm text-gray-500">
        <Filter className="w-4 h-4" />
        <span className="font-medium">Filters:</span>
      </div>

      {/* Circuit Type Toggle */}
      <div className="flex items-center bg-gray-100 rounded-lg p-0.5">
        {[
          { value: 'all', label: 'All' },
          { value: 'upper', label: 'Upper' },
          { value: 'lower', label: 'Lower' },
        ].map(opt => (
          <button
            key={opt.value}
            onClick={() => onCircuitTypeChange(opt.value)}
            className={cn(
              'px-3 py-1.5 text-sm font-medium rounded-md transition-colors',
              circuitType === opt.value
                ? 'bg-white shadow-sm text-gray-900'
                : 'text-gray-500 hover:text-gray-700'
            )}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Band Percentage Chips */}
      <div className="flex items-center gap-1.5">
        <span className="text-xs text-gray-500">Band:</span>
        {BAND_OPTIONS.map(band => (
          <button
            key={band}
            onClick={() => toggleBand(band)}
            className={cn(
              'px-2.5 py-1 text-xs font-medium rounded-full border transition-colors',
              bandFilters.includes(band)
                ? 'bg-blue-50 border-blue-300 text-blue-700'
                : 'bg-white border-gray-300 text-gray-600 hover:border-gray-400'
            )}
          >
            {band}%
          </button>
        ))}
      </div>

      {/* Volume Filter */}
      <div className="flex items-center gap-1.5">
        <span className="text-xs text-gray-500">Min Vol:</span>
        <select
          value={minVolume || ''}
          onChange={e => onMinVolumeChange(e.target.value ? Number(e.target.value) : undefined)}
          className="border border-gray-300 rounded-lg px-2 py-1 text-sm bg-white"
        >
          <option value="">Any</option>
          <option value="10000">10K</option>
          <option value="100000">1L</option>
          <option value="1000000">10L</option>
          <option value="10000000">1Cr</option>
        </select>
      </div>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Export */}
      <button
        onClick={onExport}
        disabled={!hasData}
        className="btn-secondary flex items-center gap-2"
      >
        <Download className="w-4 h-4" />
        Export CSV
      </button>
    </div>
  );
}
