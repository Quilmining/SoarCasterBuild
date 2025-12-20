'use client';

import { cn } from '@/lib/utils';

interface TimeSelectorProps {
  selectedDate: Date;
  selectedHour: number;
  onDateChange: (date: Date) => void;
  onHourChange: (hour: number) => void;
  onNowClick?: () => void;
  compact?: boolean;
  showNowButton?: boolean;
  className?: string;
}

// Generate date options (7 days)
function getDateOptions() {
  const options = [];
  const today = new Date();
  
  for (let i = 0; i < 7; i++) {
    const date = new Date(today);
    date.setDate(today.getDate() + i);
    
    let label: string;
    if (i === 0) label = 'TODAY';
    else if (i === 1) label = 'TOMORROW';
    else label = date.toLocaleDateString('en-AU', { weekday: 'short' }).toUpperCase();
    
    options.push({
      date,
      label,
      dayNumber: date.getDate(),
      isToday: i === 0,
    });
  }
  
  return options;
}

export function TimeSelector({
  selectedDate,
  selectedHour,
  onDateChange,
  onHourChange,
  onNowClick,
  compact = false,
  showNowButton = true,
  className,
}: TimeSelectorProps) {
  const dateOptions = getDateOptions();
  const now = new Date();
  const isLive = selectedDate.toDateString() === now.toDateString() && 
                 selectedHour === now.getHours();

  const selectedDateIndex = dateOptions.findIndex(
    opt => opt.date.toDateString() === selectedDate.toDateString()
  );

  if (compact) {
    return (
      <div className={cn('flex items-center gap-2', className)}>
        {/* Calendar icon + Date dropdown */}
        <div className="flex items-center gap-1 h-9 px-3 rounded-lg border border-gray-200 bg-white">
          <span>📅</span>
          <select
            value={selectedDateIndex >= 0 ? selectedDateIndex : 0}
            onChange={(e) => onDateChange(dateOptions[parseInt(e.target.value)].date)}
            className="bg-transparent text-sm font-medium focus:outline-none cursor-pointer"
          >
            {dateOptions.map((opt, i) => (
              <option key={i} value={i}>
                {opt.label.charAt(0) + opt.label.slice(1).toLowerCase()} {opt.dayNumber}
              </option>
            ))}
          </select>
        </div>

        {/* Hour navigation */}
        <div className="flex items-center">
          <button
            onClick={() => onHourChange(Math.max(5, selectedHour - 1))}
            disabled={selectedHour <= 5}
            className="h-9 w-8 flex items-center justify-center rounded-l-lg border border-r-0 border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-40"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          
          <div className="h-9 px-3 flex items-center justify-center border-y border-gray-200 bg-white font-semibold text-sm min-w-[60px]">
            {selectedHour.toString().padStart(2, '0')}:00
          </div>
          
          <button
            onClick={() => onHourChange(Math.min(20, selectedHour + 1))}
            disabled={selectedHour >= 20}
            className="h-9 w-8 flex items-center justify-center rounded-r-lg border border-l-0 border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-40"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>

        {/* Now button */}
        {showNowButton && (
          <button
            onClick={onNowClick}
            className={cn(
              'h-9 px-4 rounded-lg text-sm font-semibold transition-all',
              isLive
                ? 'bg-emerald-500 text-white'
                : 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
            )}
          >
            Now
          </button>
        )}
      </div>
    );
  }

  // Full selector (for dashboard)
  return (
    <div className={cn('rounded-2xl border border-gray-200 bg-white p-6 shadow-sm', className)}>
      <div className="flex items-center justify-between mb-4">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-gray-900">
          <span>📅</span> Plan Your Flight
        </h2>
        {showNowButton && (
          <button
            onClick={onNowClick}
            className={cn(
              'px-4 py-2 rounded-lg text-sm font-semibold transition-all',
              isLive
                ? 'bg-emerald-500 text-white'
                : 'bg-sky-500 text-white hover:bg-sky-600'
            )}
          >
            {isLive ? '● Live Now' : '← Back to Now'}
          </button>
        )}
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Date selector */}
        <div>
          <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Date</span>
          <div className="flex gap-1.5 mt-2 overflow-x-auto pb-1">
            {dateOptions.map((opt, i) => (
              <button
                key={i}
                onClick={() => onDateChange(opt.date)}
                className={cn(
                  'flex flex-col items-center min-w-[58px] px-2 py-2 rounded-xl text-sm font-medium transition-all',
                  selectedDateIndex === i
                    ? opt.isToday
                      ? 'bg-sky-500 text-white shadow-md'
                      : 'bg-sky-100 text-sky-700 ring-2 ring-sky-500'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                )}
              >
                <span className="text-[9px] uppercase tracking-wider opacity-80">{opt.label}</span>
                <span className="text-lg font-bold">{opt.dayNumber}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Time selector */}
        <div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Time</span>
            <span className="text-sm font-bold text-sky-600">
              {selectedHour.toString().padStart(2, '0')}:00
            </span>
          </div>
          <div className="flex items-center gap-2 mt-2">
            <span className="text-[10px] text-gray-400 whitespace-nowrap">🌅 6am</span>
            <div className="flex-1 flex gap-0.5">
              {Array.from({ length: 11 }, (_, i) => i + 6).map((hour) => (
                <button
                  key={hour}
                  onClick={() => onHourChange(hour)}
                  className={cn(
                    'flex-1 h-8 rounded text-xs font-semibold transition-all',
                    selectedHour === hour
                      ? 'bg-sky-500 text-white shadow-md scale-110 z-10'
                      : hour >= 10 && hour <= 15
                      ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
                      : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                  )}
                >
                  {hour}
                </button>
              ))}
            </div>
            <span className="text-[10px] text-gray-400 whitespace-nowrap">🌅 8pm</span>
          </div>
          <div className="flex justify-center mt-1.5">
            <span className="text-[10px] text-emerald-600 font-medium">● Peak 10-15</span>
          </div>
        </div>
      </div>

      {/* Forecast indicator */}
      {!isLive && (
        <div className="mt-4 flex items-center justify-center gap-2 py-2 rounded-lg bg-amber-50 text-amber-700">
          <span>●</span>
          <span className="text-sm font-medium">
            Showing forecast for{' '}
            <strong>
              {selectedDateIndex === 1 ? 'Tomorrow' : dateOptions[selectedDateIndex]?.label || 'selected date'}
            </strong>{' '}
            at <strong>{selectedHour.toString().padStart(2, '0')}:00</strong>
          </span>
        </div>
      )}
    </div>
  );
}

export default TimeSelector;
