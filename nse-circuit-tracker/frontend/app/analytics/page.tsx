'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchStats, fetchCollectionLogs, triggerCollection, fetchJobStatus } from '@/lib/api';
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import { formatNumber, cn } from '@/lib/utils';
import { Play, Loader2, CheckCircle2, XCircle, Clock } from 'lucide-react';
import { format } from 'date-fns';

const COLORS = ['#22c55e', '#ef4444'];

export default function AnalyticsPage() {
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [collectDate, setCollectDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [jobId, setJobId] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['stats', dateFrom, dateTo],
    queryFn: () => fetchStats(dateFrom || undefined, dateTo || undefined),
  });

  const { data: logs } = useQuery({
    queryKey: ['collection-logs'],
    queryFn: fetchCollectionLogs,
  });

  const { data: jobStatus } = useQuery({
    queryKey: ['job-status', jobId],
    queryFn: () => fetchJobStatus(jobId!),
    enabled: !!jobId,
    refetchInterval: (query) => {
      const data = query.state.data;
      return data && (data.status === 'completed' || data.status === 'failed') ? false : 2000;
    },
  });

  const collectMutation = useMutation({
    mutationFn: (date: string) => triggerCollection(date),
    onSuccess: (data) => {
      setJobId(data.jobId);
    },
  });

  // Prepare chart data
  const dailyData = (stats?.byDate || []).slice().reverse().map(d => ({
    date: d.date,
    upper: d.upperCircuits,
    lower: d.lowerCircuits,
    total: d.upperCircuits + d.lowerCircuits,
  }));

  const pieData = [
    { name: 'Upper', value: stats?.totalUpperCircuits || 0 },
    { name: 'Lower', value: stats?.totalLowerCircuits || 0 },
  ];

  const bandDistribution = (stats?.byDate || []).reduce<Record<string, number>>((acc, _) => acc, {});

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Analytics</h1>
        <p className="text-sm text-gray-500 mt-1">Circuit hit trends and data collection monitor</p>
      </div>

      {/* Date Range Filter */}
      <div className="card flex flex-wrap items-center gap-4">
        <span className="text-sm font-medium text-gray-700">Date Range:</span>
        <input
          type="date"
          value={dateFrom}
          onChange={e => setDateFrom(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm"
        />
        <span className="text-gray-400">to</span>
        <input
          type="date"
          value={dateTo}
          onChange={e => setDateTo(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm"
        />
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card">
          <p className="text-xs text-gray-500 uppercase font-medium">Total Days</p>
          <p className="text-2xl font-bold mt-1">{stats?.totalCircuitDays || 0}</p>
        </div>
        <div className="card">
          <p className="text-xs text-green-600 uppercase font-medium">Total Upper</p>
          <p className="text-2xl font-bold mt-1 text-green-600">{formatNumber(stats?.totalUpperCircuits || 0)}</p>
        </div>
        <div className="card">
          <p className="text-xs text-red-600 uppercase font-medium">Total Lower</p>
          <p className="text-2xl font-bold mt-1 text-red-600">{formatNumber(stats?.totalLowerCircuits || 0)}</p>
        </div>
        <div className="card">
          <p className="text-xs text-gray-500 uppercase font-medium">Total Circuits</p>
          <p className="text-2xl font-bold mt-1">{formatNumber((stats?.totalUpperCircuits || 0) + (stats?.totalLowerCircuits || 0))}</p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Daily Circuit Counts */}
        <div className="card lg:col-span-2">
          <h2 className="text-lg font-semibold mb-4">Daily Circuit Counts</h2>
          {dailyData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={dailyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tick={{ fontSize: 10 }} angle={-45} textAnchor="end" height={60} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="upper" stroke="#22c55e" name="Upper" strokeWidth={2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="lower" stroke="#ef4444" name="Lower" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-64 flex items-center justify-center text-gray-400">No data available</div>
          )}
        </div>

        {/* Pie Chart */}
        <div className="card">
          <h2 className="text-lg font-semibold mb-4">Upper vs Lower</h2>
          {(pieData[0].value + pieData[1].value) > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {pieData.map((_, index) => (
                    <Cell key={index} fill={COLORS[index]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-64 flex items-center justify-center text-gray-400">No data available</div>
          )}
        </div>
      </div>

      {/* Top Frequent Circuits */}
      {stats?.mostFrequentCircuits && stats.mostFrequentCircuits.length > 0 && (
        <div className="card">
          <h2 className="text-lg font-semibold mb-4">Most Frequent Circuit Hitters</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={stats.mostFrequentCircuits.slice(0, 10)} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis type="number" />
              <YAxis dataKey="symbol" type="category" tick={{ fontSize: 12 }} width={100} />
              <Tooltip />
              <Bar dataKey="count" fill="#3b82f6" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Data Collection Section */}
      <div id="collection" className="space-y-6">
        <h2 className="text-xl font-bold text-gray-900 pt-4 border-t border-gray-200">Data Collection</h2>

        {/* Manual Trigger */}
        <div className="card">
          <h3 className="font-semibold mb-3">Manual Collection</h3>
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="date"
              value={collectDate}
              onChange={e => setCollectDate(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
            />
            <button
              onClick={() => collectMutation.mutate(collectDate)}
              disabled={collectMutation.isPending || (jobStatus?.status === 'running' as any)}
              className="btn-primary flex items-center gap-2"
            >
              {collectMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Play className="w-4 h-4" />
              )}
              Collect Data
            </button>
          </div>

          {/* Job Progress */}
          {jobStatus && (
            <div className="mt-4 p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                {jobStatus.status === 'running' && <Loader2 className="w-4 h-4 animate-spin text-blue-600" />}
                {jobStatus.status === 'completed' && <CheckCircle2 className="w-4 h-4 text-green-600" />}
                {jobStatus.status === 'failed' && <XCircle className="w-4 h-4 text-red-600" />}
                <span className="font-medium capitalize">{jobStatus.status}</span>
                {jobStatus.currentSymbol && (
                  <span className="text-sm text-gray-500">- Processing {jobStatus.currentSymbol}</span>
                )}
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className={cn(
                    'h-2 rounded-full transition-all',
                    jobStatus.status === 'failed' ? 'bg-red-500' : 'bg-blue-600'
                  )}
                  style={{ width: `${jobStatus.progress}%` }}
                />
              </div>
              <p className="text-xs text-gray-500 mt-1">
                {jobStatus.processedStocks || 0} / {jobStatus.totalStocks || 0} stocks processed
              </p>
              {jobStatus.results && (
                <div className="mt-2 text-sm">
                  <span className="text-green-600">Upper: {jobStatus.results.upperCircuits}</span>
                  <span className="mx-2 text-gray-300">|</span>
                  <span className="text-red-600">Lower: {jobStatus.results.lowerCircuits}</span>
                  <span className="mx-2 text-gray-300">|</span>
                  <span className="text-gray-600">Total: {jobStatus.results.totalProcessed}</span>
                </div>
              )}
              {jobStatus.error && (
                <p className="text-sm text-red-600 mt-2">{jobStatus.error}</p>
              )}
            </div>
          )}
        </div>

        {/* Collection Log */}
        <div className="card overflow-hidden p-0">
          <div className="px-4 py-3 border-b border-gray-200 bg-gray-50">
            <h3 className="text-sm font-semibold text-gray-700">Collection History</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Date</th>
                  <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Status</th>
                  <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Stocks</th>
                  <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Upper</th>
                  <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Lower</th>
                  <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Completed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {logs?.logs?.map(log => (
                  <tr key={log.id} className="hover:bg-gray-50">
                    <td className="px-4 py-2 font-medium">{log.date}</td>
                    <td className="px-4 py-2">
                      <span className={cn(
                        'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium',
                        log.status === 'SUCCESS' ? 'bg-green-100 text-green-700' :
                        log.status === 'FAILED' ? 'bg-red-100 text-red-700' :
                        'bg-yellow-100 text-yellow-700'
                      )}>
                        {log.status === 'SUCCESS' && <CheckCircle2 className="w-3 h-3" />}
                        {log.status === 'FAILED' && <XCircle className="w-3 h-3" />}
                        {log.status === 'RUNNING' && <Clock className="w-3 h-3" />}
                        {log.status}
                      </span>
                    </td>
                    <td className="px-4 py-2">{formatNumber(log.totalStocks)}</td>
                    <td className="px-4 py-2 text-green-600">{log.upperCircuits}</td>
                    <td className="px-4 py-2 text-red-600">{log.lowerCircuits}</td>
                    <td className="px-4 py-2 text-gray-500 text-xs">{log.completedAt || '—'}</td>
                  </tr>
                ))}
                {(!logs?.logs || logs.logs.length === 0) && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                      No collection history yet
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
