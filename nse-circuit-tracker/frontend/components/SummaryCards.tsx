'use client';

import { TrendingUp, TrendingDown, BarChart3, Activity } from 'lucide-react';
import { formatNumber } from '@/lib/utils';

interface SummaryCardsProps {
  totalStocks: number;
  upperCircuits: number;
  lowerCircuits: number;
  date: string;
  loading: boolean;
}

export default function SummaryCards({ totalStocks, upperCircuits, lowerCircuits, date, loading }: SummaryCardsProps) {
  const cards = [
    {
      label: 'Total Stocks Analyzed',
      value: totalStocks,
      icon: BarChart3,
      color: 'text-blue-600',
      bg: 'bg-blue-50',
    },
    {
      label: 'Upper Circuits',
      value: upperCircuits,
      icon: TrendingUp,
      color: 'text-green-600',
      bg: 'bg-green-50',
    },
    {
      label: 'Lower Circuits',
      value: lowerCircuits,
      icon: TrendingDown,
      color: 'text-red-600',
      bg: 'bg-red-50',
    },
    {
      label: 'Total Circuits',
      value: upperCircuits + lowerCircuits,
      icon: Activity,
      color: 'text-purple-600',
      bg: 'bg-purple-50',
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map(card => {
        const Icon = card.icon;
        return (
          <div key={card.label} className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">{card.label}</p>
                {loading ? (
                  <div className="h-8 w-16 bg-gray-200 rounded animate-pulse mt-2" />
                ) : (
                  <p className="text-2xl font-bold text-gray-900 mt-1">{formatNumber(card.value)}</p>
                )}
              </div>
              <div className={`${card.bg} p-3 rounded-xl`}>
                <Icon className={`w-5 h-5 ${card.color}`} />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
