'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import SearchBar from '@/components/SearchBar';
import { searchTickers } from '@/lib/api';
import Link from 'next/link';
import { formatCurrency, formatPercent, formatVolume } from '@/lib/utils';

export default function SearchPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Search Tickers</h1>
        <p className="text-sm text-gray-500 mt-1">
          Search for specific stocks by ticker symbol or company name
        </p>
      </div>

      <SearchBar fullPage placeholder="Type a ticker symbol (e.g., RELIANCE) or company name..." />

      <div className="card">
        <p className="text-sm text-gray-500">
          Search results will include all circuit hits for matching tickers. Click on a result to view detailed history.
        </p>
      </div>
    </div>
  );
}
