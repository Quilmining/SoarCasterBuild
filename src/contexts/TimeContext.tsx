'use client';

import { createContext, useContext, useState, useCallback, useEffect, ReactNode } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';

interface TimeContextType {
  selectedDate: Date;
  selectedHour: number;
  isLive: boolean;
  setSelectedDate: (date: Date) => void;
  setSelectedHour: (hour: number) => void;
  setDateTime: (date: Date, hour: number) => void;
  goToNow: () => void;
  // Formatted helpers
  dateKey: string;  // YYYY-MM-DD
  hourKey: string;  // HH:00
  displayDate: string;
  displayHour: string;
}

const TimeContext = createContext<TimeContextType | undefined>(undefined);

export function TimeProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  
  // Initialize from URL params or current time
  const [selectedDate, setSelectedDateState] = useState<Date>(() => {
    const dateParam = searchParams.get('date');
    if (dateParam) {
      const parsed = new Date(dateParam);
      if (!isNaN(parsed.getTime())) return parsed;
    }
    return new Date();
  });
  
  const [selectedHour, setSelectedHourState] = useState<number>(() => {
    const hourParam = searchParams.get('hour');
    if (hourParam) {
      const parsed = parseInt(hourParam, 10);
      if (!isNaN(parsed) && parsed >= 0 && parsed <= 23) return parsed;
    }
    return new Date().getHours();
  });

  // Check if we're showing "live" time
  const now = new Date();
  const isLive = selectedDate.toDateString() === now.toDateString() && 
                 selectedHour === now.getHours();

  // Update URL when time changes
  const updateURL = useCallback((date: Date, hour: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('date', date.toISOString().split('T')[0]);
    params.set('hour', hour.toString());
    router.push(`${pathname}?${params.toString()}`, { scroll: false });
  }, [pathname, router, searchParams]);

  // Setters that also update URL
  const setSelectedDate = useCallback((date: Date) => {
    setSelectedDateState(date);
    updateURL(date, selectedHour);
  }, [selectedHour, updateURL]);

  const setSelectedHour = useCallback((hour: number) => {
    setSelectedHourState(hour);
    updateURL(selectedDate, hour);
  }, [selectedDate, updateURL]);

  const setDateTime = useCallback((date: Date, hour: number) => {
    setSelectedDateState(date);
    setSelectedHourState(hour);
    updateURL(date, hour);
  }, [updateURL]);

  const goToNow = useCallback(() => {
    const now = new Date();
    setSelectedDateState(now);
    setSelectedHourState(now.getHours());
    // Remove params to show live
    router.push(pathname, { scroll: false });
  }, [pathname, router]);

  // Sync from URL on navigation
  useEffect(() => {
    const dateParam = searchParams.get('date');
    const hourParam = searchParams.get('hour');
    
    if (dateParam) {
      const parsed = new Date(dateParam);
      if (!isNaN(parsed.getTime())) {
        setSelectedDateState(parsed);
      }
    }
    
    if (hourParam) {
      const parsed = parseInt(hourParam, 10);
      if (!isNaN(parsed) && parsed >= 0 && parsed <= 23) {
        setSelectedHourState(parsed);
      }
    }
  }, [searchParams]);

  // Formatted values
  const dateKey = selectedDate.toISOString().split('T')[0];
  const hourKey = `${selectedHour.toString().padStart(2, '0')}:00`;
  
  const displayDate = selectedDate.toLocaleDateString('en-AU', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
  
  const displayHour = `${selectedHour.toString().padStart(2, '0')}:00`;

  return (
    <TimeContext.Provider value={{
      selectedDate,
      selectedHour,
      isLive,
      setSelectedDate,
      setSelectedHour,
      setDateTime,
      goToNow,
      dateKey,
      hourKey,
      displayDate,
      displayHour,
    }}>
      {children}
    </TimeContext.Provider>
  );
}

export function useTime() {
  const context = useContext(TimeContext);
  if (context === undefined) {
    throw new Error('useTime must be used within a TimeProvider');
  }
  return context;
}

// Hook for generating date options (7 days)
export function useDateOptions() {
  const options = [];
  const today = new Date();
  
  for (let i = 0; i < 7; i++) {
    const date = new Date(today);
    date.setDate(today.getDate() + i);
    
    let label: string;
    if (i === 0) label = 'Today';
    else if (i === 1) label = 'Tomorrow';
    else label = date.toLocaleDateString('en-AU', { weekday: 'short' });
    
    options.push({
      date,
      label,
      dayNumber: date.getDate(),
      isToday: i === 0,
      isTomorrow: i === 1,
    });
  }
  
  return options;
}

// Hook for generating hour options (5am-8pm)
export function useHourOptions() {
  const options = [];
  for (let hour = 5; hour <= 20; hour++) {
    options.push({
      hour,
      label: `${hour.toString().padStart(2, '0')}:00`,
      isPeak: hour >= 10 && hour <= 15,
    });
  }
  return options;
}
