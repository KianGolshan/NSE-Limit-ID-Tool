'use client';

import { useState, useRef, useEffect } from 'react';
import { format, parseISO } from 'date-fns';
import { Calendar, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

interface DateSelectorProps {
  availableDates: string[];
  selectedDate: string | null;
  onDateChange: (date: string) => void;
  loading: boolean;
}

export default function DateSelector({ availableDates, selectedDate, onDateChange, loading }: DateSelectorProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const formatDateDisplay = (dateStr: string) => {
    try {
      return format(parseISO(dateStr), 'EEE, dd MMM yyyy');
    } catch {
      return dateStr;
    }
  };

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        disabled={loading || availableDates.length === 0}
        className="flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-300 rounded-lg shadow-sm hover:border-gray-400 transition-colors text-sm font-medium text-gray-700 disabled:opacity-50"
      >
        <Calendar className="w-4 h-4 text-gray-500" />
        {loading ? (
          'Loading dates...'
        ) : selectedDate ? (
          formatDateDisplay(selectedDate)
        ) : (
          'Select a date'
        )}
        <ChevronDown className={cn('w-4 h-4 text-gray-400 transition-transform', open && 'rotate-180')} />
      </button>

      {open && availableDates.length > 0 && (
        <div className="absolute right-0 mt-2 w-64 bg-white border border-gray-200 rounded-xl shadow-lg z-50 max-h-80 overflow-y-auto">
          <div className="p-2">
            <p className="text-xs text-gray-500 px-2 py-1 font-medium">
              {availableDates.length} day{availableDates.length !== 1 ? 's' : ''} with data
            </p>
            {availableDates.map(date => (
              <button
                key={date}
                onClick={() => {
                  onDateChange(date);
                  setOpen(false);
                }}
                className={cn(
                  'w-full text-left px-3 py-2 rounded-lg text-sm transition-colors',
                  date === selectedDate
                    ? 'bg-blue-50 text-blue-700 font-medium'
                    : 'text-gray-700 hover:bg-gray-50'
                )}
              >
                {formatDateDisplay(date)}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
