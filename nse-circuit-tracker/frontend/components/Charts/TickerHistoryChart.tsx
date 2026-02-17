'use client';

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import type { CircuitHit } from '@/lib/api';

interface Props {
  data: CircuitHit[];
}

export default function TickerHistoryChart({ data }: Props) {
  const chartData = data.map(d => ({
    date: d.date,
    changePercent: d.changePercent,
    circuitType: d.circuitType,
    closePrice: d.closePrice,
  })).reverse();

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
        <XAxis dataKey="date" tick={{ fontSize: 11 }} angle={-45} textAnchor="end" height={60} />
        <YAxis tick={{ fontSize: 12 }} tickFormatter={v => `${v}%`} />
        <Tooltip
          formatter={(value: number) => [`${value.toFixed(2)}%`, 'Change']}
          labelFormatter={(label) => `Date: ${label}`}
        />
        <Bar dataKey="changePercent" radius={[4, 4, 0, 0]}>
          {chartData.map((entry, index) => (
            <Cell
              key={index}
              fill={entry.circuitType === 'UPPER' ? '#22c55e' : '#ef4444'}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
