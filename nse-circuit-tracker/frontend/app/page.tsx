'use client';

import { useState, useEffect, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchAvailableDates, fetchCircuits, type CircuitHit } from '@/lib/api';
import DateSelector from '@/components/DateSelector';
import CircuitTable from '@/components/CircuitTable';
import FilterBar from '@/components/Filters/FilterBar';
import SummaryCards from '@/components/SummaryCards';
import { format } from 'date-fns';

export default function Dashboard() {
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [circuitType, setCircuitType] = useState<string>('all');
  const [bandFilters, setBandFilters] = useState<number[]>([]);
  const [minVolume, setMinVolume] = useState<number | undefined>();

  const { data: datesData, isLoading: datesLoading } = useQuery({
    queryKey: ['dates'],
    queryFn: fetchAvailableDates,
  });

  // Auto-select latest date
  useEffect(() => {
    if (datesData?.latest && !selectedDate) {
      setSelectedDate(datesData.latest);
    }
  }, [datesData, selectedDate]);

  const { data: circuitsData, isLoading: circuitsLoading } = useQuery({
    queryKey: ['circuits', selectedDate, circuitType, bandFilters, minVolume],
    queryFn: () => fetchCircuits(selectedDate!, circuitType, bandFilters, minVolume),
    enabled: !!selectedDate,
  });

  const exportCSV = useCallback(() => {
    if (!circuitsData?.circuits.length) return;
    const headers = ['Symbol', 'Company', 'Circuit Type', 'Close Price', 'Prev Close', 'Change %', 'Band %', 'Volume', 'Upper Limit', 'Lower Limit'];
    const rows = circuitsData.circuits.map((c: CircuitHit) =>
      [c.symbol, `"${c.companyName}"`, c.circuitType, c.closePrice, c.prevClose, c.changePercent, c.bandPercent, c.volume, c.upperCircuitLimit, c.lowerCircuitLimit].join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `circuits_${selectedDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }, [circuitsData, selectedDate]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Circuit Dashboard</h1>
          <p className="text-sm text-gray-500 mt-1">
            Stocks closing at upper/lower circuit limits on NSE
          </p>
        </div>
        <DateSelector
          availableDates={datesData?.dates || []}
          selectedDate={selectedDate}
          onDateChange={setSelectedDate}
          loading={datesLoading}
        />
      </div>

      <SummaryCards
        totalStocks={circuitsData?.summary?.totalStocks || 0}
        upperCircuits={circuitsData?.summary?.upperCircuits || 0}
        lowerCircuits={circuitsData?.summary?.lowerCircuits || 0}
        date={selectedDate || ''}
        loading={circuitsLoading}
      />

      <FilterBar
        circuitType={circuitType}
        onCircuitTypeChange={setCircuitType}
        bandFilters={bandFilters}
        onBandFiltersChange={setBandFilters}
        minVolume={minVolume}
        onMinVolumeChange={setMinVolume}
        onExport={exportCSV}
        hasData={(circuitsData?.circuits?.length || 0) > 0}
      />

      <CircuitTable
        circuits={circuitsData?.circuits || []}
        loading={circuitsLoading}
      />

      {!selectedDate && !datesLoading && (
        <div className="card text-center py-12">
          <p className="text-gray-500 text-lg">No data available yet.</p>
          <p className="text-gray-400 text-sm mt-2">
            Run a data collection to get started. Go to the Collection tab to trigger a manual run.
          </p>
        </div>
      )}
    </div>
  );
}
