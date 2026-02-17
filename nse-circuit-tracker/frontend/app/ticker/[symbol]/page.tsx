'use client';

import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { fetchTickerHistory, type CircuitHit } from '@/lib/api';
import { formatCurrency, formatPercent, formatVolume, cn } from '@/lib/utils';
import Link from 'next/link';
import { ArrowLeft, TrendingUp, TrendingDown, Calendar, BarChart3 } from 'lucide-react';
import TickerHistoryChart from '@/components/Charts/TickerHistoryChart';

export default function TickerPage() {
  const params = useParams();
  const symbol = (params.symbol as string).toUpperCase();

  const { data, isLoading, error } = useQuery({
    queryKey: ['ticker', symbol],
    queryFn: () => fetchTickerHistory(symbol),
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-gray-200 rounded animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="card"><div className="h-16 bg-gray-100 rounded animate-pulse" /></div>
          ))}
        </div>
        <div className="card"><div className="h-64 bg-gray-100 rounded animate-pulse" /></div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="card text-center py-12">
        <p className="text-gray-500">Failed to load data for {symbol}</p>
        <Link href="/search" className="text-blue-600 hover:underline text-sm mt-2 block">
          Back to Search
        </Link>
      </div>
    );
  }

  const { companyName, history, totalHits, upperCircuits, lowerCircuits, firstDate, lastDate } = data;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <Link href="/search" className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-2">
          <ArrowLeft className="w-4 h-4" /> Back to Search
        </Link>
        <h1 className="text-2xl font-bold text-gray-900">{symbol}</h1>
        <p className="text-gray-500">{companyName}</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card">
          <div className="flex items-center gap-2 text-xs text-gray-500 font-medium uppercase">
            <BarChart3 className="w-4 h-4" /> Total Hits
          </div>
          <p className="text-2xl font-bold mt-1">{totalHits}</p>
        </div>
        <div className="card">
          <div className="flex items-center gap-2 text-xs text-green-600 font-medium uppercase">
            <TrendingUp className="w-4 h-4" /> Upper Circuits
          </div>
          <p className="text-2xl font-bold mt-1 text-green-600">{upperCircuits}</p>
        </div>
        <div className="card">
          <div className="flex items-center gap-2 text-xs text-red-600 font-medium uppercase">
            <TrendingDown className="w-4 h-4" /> Lower Circuits
          </div>
          <p className="text-2xl font-bold mt-1 text-red-600">{lowerCircuits}</p>
        </div>
        <div className="card">
          <div className="flex items-center gap-2 text-xs text-gray-500 font-medium uppercase">
            <Calendar className="w-4 h-4" /> Date Range
          </div>
          <p className="text-sm font-medium mt-2">{firstDate || '—'}</p>
          <p className="text-xs text-gray-400">to {lastDate || '—'}</p>
        </div>
      </div>

      {/* Chart */}
      {history.length > 0 && (
        <div className="card">
          <h2 className="text-lg font-semibold mb-4">Circuit Hit Timeline</h2>
          <TickerHistoryChart data={history} />
        </div>
      )}

      {/* History Table */}
      <div className="card overflow-hidden p-0">
        <div className="px-4 py-3 border-b border-gray-200 bg-gray-50">
          <h2 className="text-sm font-semibold text-gray-700">Circuit Hit History</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Date</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Type</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Close</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Prev Close</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Change</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Band</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Volume</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {history.map((hit, i) => (
                <tr key={i} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">{hit.date}</td>
                  <td className="px-4 py-3">
                    <span className={hit.circuitType === 'UPPER' ? 'badge-upper' : 'badge-lower'}>
                      {hit.circuitType}
                    </span>
                  </td>
                  <td className="px-4 py-3">{formatCurrency(hit.closePrice)}</td>
                  <td className="px-4 py-3 text-gray-500">{formatCurrency(hit.prevClose)}</td>
                  <td className={cn('px-4 py-3 font-medium', hit.changePercent > 0 ? 'text-green-600' : 'text-red-600')}>
                    {formatPercent(hit.changePercent)}
                  </td>
                  <td className="px-4 py-3">{hit.bandPercent}%</td>
                  <td className="px-4 py-3">{formatVolume(hit.volume)}</td>
                </tr>
              ))}
              {history.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-gray-500">
                    No circuit hits found for {symbol}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
