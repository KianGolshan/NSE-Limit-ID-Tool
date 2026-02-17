'use client';

import { useState, useEffect, useRef } from 'react';
import { Search, X } from 'lucide-react';
import Link from 'next/link';
import { searchTickers } from '@/lib/api';
import { useQuery } from '@tanstack/react-query';

interface SearchBarProps {
  placeholder?: string;
  fullPage?: boolean;
}

export default function SearchBar({ placeholder = 'Search ticker or company name...', fullPage }: SearchBarProps) {
  const [query, setQuery] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['search', query],
    queryFn: () => searchTickers(query),
    enabled: query.length >= 1,
  });

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div ref={ref} className="relative w-full">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
        <input
          type="text"
          value={query}
          onChange={e => {
            setQuery(e.target.value);
            setShowSuggestions(true);
          }}
          onFocus={() => setShowSuggestions(true)}
          placeholder={placeholder}
          className={`w-full pl-10 pr-10 border border-gray-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
            fullPage ? 'py-4 text-lg' : 'py-2.5 text-sm'
          }`}
        />
        {query && (
          <button
            onClick={() => { setQuery(''); setShowSuggestions(false); }}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-gray-100"
          >
            <X className="w-4 h-4 text-gray-400" />
          </button>
        )}
      </div>

      {/* Suggestions dropdown */}
      {showSuggestions && query.length >= 1 && (
        <div className="absolute w-full mt-2 bg-white border border-gray-200 rounded-xl shadow-lg z-50 max-h-96 overflow-y-auto">
          {isLoading ? (
            <div className="p-4 text-sm text-gray-500">Searching...</div>
          ) : data?.results && data.results.length > 0 ? (
            <div className="p-2">
              {data.results.slice(0, 10).map(result => (
                <Link
                  key={result.symbol}
                  href={`/ticker/${result.symbol}`}
                  onClick={() => setShowSuggestions(false)}
                  className="flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div>
                    <span className="font-semibold text-gray-900">{result.symbol}</span>
                    <span className="text-sm text-gray-500 ml-2">{result.companyName}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-gray-400">
                      {result.totalHits} circuit hit{result.totalHits !== 1 ? 's' : ''}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="p-4 text-sm text-gray-500">No results found for &ldquo;{query}&rdquo;</div>
          )}
        </div>
      )}
    </div>
  );
}
