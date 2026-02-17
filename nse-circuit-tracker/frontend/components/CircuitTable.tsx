'use client';

import { useState, useMemo } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  getFilteredRowModel,
  flexRender,
  type SortingState,
  type ColumnDef,
} from '@tanstack/react-table';
import Link from 'next/link';
import { ArrowUpDown, ArrowUp, ArrowDown, ChevronLeft, ChevronRight } from 'lucide-react';
import type { CircuitHit } from '@/lib/api';
import { formatCurrency, formatPercent, formatVolume, cn } from '@/lib/utils';

interface CircuitTableProps {
  circuits: CircuitHit[];
  loading: boolean;
}

export default function CircuitTable({ circuits, loading }: CircuitTableProps) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState('');

  const columns = useMemo<ColumnDef<CircuitHit, any>[]>(() => [
    {
      accessorKey: 'symbol',
      header: 'Symbol',
      cell: ({ row }) => (
        <Link
          href={`/ticker/${row.original.symbol}`}
          className="font-semibold text-blue-600 hover:text-blue-800 hover:underline"
        >
          {row.original.symbol}
        </Link>
      ),
    },
    {
      accessorKey: 'companyName',
      header: 'Company',
      cell: ({ getValue }) => (
        <span className="text-gray-600 text-sm truncate max-w-[200px] block">
          {getValue() as string}
        </span>
      ),
    },
    {
      accessorKey: 'circuitType',
      header: 'Type',
      cell: ({ getValue }) => {
        const type = getValue() as string;
        return (
          <span className={type === 'UPPER' ? 'badge-upper' : 'badge-lower'}>
            {type}
          </span>
        );
      },
    },
    {
      accessorKey: 'closePrice',
      header: 'Close',
      cell: ({ getValue }) => formatCurrency(getValue() as number),
    },
    {
      accessorKey: 'prevClose',
      header: 'Prev Close',
      cell: ({ getValue }) => formatCurrency(getValue() as number),
    },
    {
      accessorKey: 'changePercent',
      header: 'Change %',
      cell: ({ row }) => {
        const val = row.original.changePercent;
        return (
          <span className={cn('font-medium', val > 0 ? 'text-green-600' : 'text-red-600')}>
            {formatPercent(val)}
          </span>
        );
      },
    },
    {
      accessorKey: 'bandPercent',
      header: 'Band %',
      cell: ({ getValue }) => `${getValue()}%`,
    },
    {
      accessorKey: 'volume',
      header: 'Volume',
      cell: ({ getValue }) => formatVolume(getValue() as number),
    },
  ], []);

  const table = useReactTable({
    data: circuits,
    columns,
    state: { sorting, globalFilter },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    initialState: {
      pagination: { pageSize: 25 },
    },
  });

  if (loading) {
    return (
      <div className="card">
        <div className="animate-pulse space-y-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-10 bg-gray-100 rounded" />
          ))}
        </div>
      </div>
    );
  }

  if (circuits.length === 0) {
    return null;
  }

  return (
    <div className="card overflow-hidden p-0">
      {/* Quick search */}
      <div className="p-4 border-b border-gray-100">
        <input
          type="text"
          placeholder="Quick filter by symbol or company..."
          value={globalFilter}
          onChange={e => setGlobalFilter(e.target.value)}
          className="w-full sm:w-80 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
        <span className="ml-3 text-sm text-gray-500">
          {table.getFilteredRowModel().rows.length} results
        </span>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            {table.getHeaderGroups().map(hg => (
              <tr key={hg.id} className="bg-gray-50 border-b border-gray-200">
                {hg.headers.map(header => (
                  <th
                    key={header.id}
                    onClick={header.column.getToggleSortingHandler()}
                    className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 select-none"
                  >
                    <div className="flex items-center gap-1">
                      {flexRender(header.column.columnDef.header, header.getContext())}
                      {header.column.getIsSorted() === 'asc' ? (
                        <ArrowUp className="w-3.5 h-3.5" />
                      ) : header.column.getIsSorted() === 'desc' ? (
                        <ArrowDown className="w-3.5 h-3.5" />
                      ) : (
                        <ArrowUpDown className="w-3.5 h-3.5 text-gray-300" />
                      )}
                    </div>
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-gray-100">
            {table.getRowModel().rows.map(row => (
              <tr key={row.id} className="hover:bg-gray-50 transition-colors">
                {row.getVisibleCells().map(cell => (
                  <td key={cell.id} className="px-4 py-3 whitespace-nowrap">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="px-4 py-3 border-t border-gray-200 flex items-center justify-between bg-gray-50">
        <div className="text-sm text-gray-500">
          Page {table.getState().pagination.pageIndex + 1} of {table.getPageCount()}
        </div>
        <div className="flex items-center gap-2">
          <select
            value={table.getState().pagination.pageSize}
            onChange={e => table.setPageSize(Number(e.target.value))}
            className="border border-gray-300 rounded-lg px-2 py-1 text-sm bg-white"
          >
            {[10, 25, 50, 100].map(size => (
              <option key={size} value={size}>Show {size}</option>
            ))}
          </select>
          <button
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
            className="p-1.5 rounded-lg hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
            className="p-1.5 rounded-lg hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
