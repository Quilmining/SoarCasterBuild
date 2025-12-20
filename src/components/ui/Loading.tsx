'use client';

import { cn } from '@/lib/utils';

// ===========================================
// LOADING SPINNER
// ===========================================

interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function Spinner({ size = 'md', className }: SpinnerProps) {
  const sizeClasses = {
    sm: 'h-4 w-4 border-2',
    md: 'h-8 w-8 border-[3px]',
    lg: 'h-12 w-12 border-4',
  };

  return (
    <div
      className={cn(
        'animate-spin rounded-full border-sky-200 border-t-sky-500',
        sizeClasses[size],
        className
      )}
      role="status"
      aria-label="Loading"
    >
      <span className="sr-only">Loading...</span>
    </div>
  );
}

// ===========================================
// LOADING OVERLAY
// ===========================================

interface LoadingOverlayProps {
  message?: string;
  className?: string;
}

export function LoadingOverlay({ message = 'Loading...', className }: LoadingOverlayProps) {
  return (
    <div
      className={cn(
        'absolute inset-0 z-50 flex items-center justify-center bg-white/80 backdrop-blur-sm',
        className
      )}
      role="status"
      aria-live="polite"
    >
      <div className="flex flex-col items-center gap-3">
        <Spinner size="lg" />
        <span className="text-sm text-gray-600 animate-pulse">{message}</span>
      </div>
    </div>
  );
}

// ===========================================
// PAGE LOADING
// ===========================================

interface PageLoadingProps {
  message?: string;
}

export function PageLoading({ message = 'Loading...' }: PageLoadingProps) {
  return (
    <div className="flex min-h-[400px] items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <Spinner size="lg" />
        <p className="text-sm text-gray-500">{message}</p>
      </div>
    </div>
  );
}

// ===========================================
// SKELETON COMPONENTS
// ===========================================

interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className }: SkeletonProps) {
  return (
    <div
      className={cn('animate-pulse rounded-md bg-gray-200', className)}
      aria-hidden="true"
    />
  );
}

export function SkeletonCard() {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-4 w-48" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-16 w-14 rounded-xl" />
          <Skeleton className="h-16 w-12 rounded-xl" />
        </div>
      </div>
      <div className="mt-4 flex gap-3">
        <Skeleton className="h-5 w-20" />
        <Skeleton className="h-5 w-16" />
        <Skeleton className="h-5 w-24" />
      </div>
      <div className="mt-4">
        <Skeleton className="h-9 w-full rounded-lg" />
      </div>
    </div>
  );
}

export function SkeletonSiteCard() {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-start gap-4">
        <div className="flex-1 space-y-2">
          <Skeleton className="h-5 w-28" />
          <Skeleton className="h-4 w-40" />
        </div>
        <Skeleton className="h-14 w-14 rounded-xl" />
      </div>
      <div className="mt-3">
        <Skeleton className="h-7 w-full rounded-md" />
      </div>
    </div>
  );
}

export function SkeletonDashboard() {
  return (
    <div className="space-y-6">
      {/* Time planning bar skeleton */}
      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between mb-5">
          <Skeleton className="h-6 w-36" />
          <Skeleton className="h-10 w-28 rounded-xl" />
        </div>
        <div className="grid md:grid-cols-2 gap-6">
          <div>
            <Skeleton className="h-4 w-12 mb-2" />
            <div className="flex gap-2">
              {[...Array(7)].map((_, i) => (
                <Skeleton key={i} className="h-16 w-14 rounded-xl" />
              ))}
            </div>
          </div>
          <div>
            <Skeleton className="h-4 w-12 mb-2" />
            <div className="flex gap-1">
              {[...Array(15)].map((_, i) => (
                <Skeleton key={i} className="h-9 w-9 rounded-lg" />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Filter bar skeleton */}
      <div className="flex gap-4 flex-wrap">
        <Skeleton className="h-10 w-32 rounded-lg" />
        <Skeleton className="h-10 w-28 rounded-lg" />
        <Skeleton className="h-10 w-36 rounded-lg" />
        <div className="flex gap-2">
          {[...Array(5)].map((_, i) => (
            <Skeleton key={i} className="h-10 w-24 rounded-full" />
          ))}
        </div>
      </div>

      {/* Cards skeleton */}
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {[...Array(3)].map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    </div>
  );
}

export function SkeletonMap() {
  return (
    <div className="h-full w-full bg-gray-100 animate-pulse flex items-center justify-center">
      <div className="text-center">
        <Spinner size="lg" />
        <p className="mt-4 text-sm text-gray-500">Loading map...</p>
      </div>
    </div>
  );
}

// ===========================================
// INLINE LOADING
// ===========================================

interface InlineLoadingProps {
  text?: string;
}

export function InlineLoading({ text = 'Updating' }: InlineLoadingProps) {
  return (
    <span className="inline-flex items-center gap-2 text-sm text-gray-500">
      <Spinner size="sm" />
      <span>{text}...</span>
    </span>
  );
}

// ===========================================
// DATA REFRESH INDICATOR
// ===========================================

interface RefreshIndicatorProps {
  isRefreshing: boolean;
  lastUpdated?: Date;
}

export function RefreshIndicator({ isRefreshing, lastUpdated }: RefreshIndicatorProps) {
  return (
    <div className="flex items-center gap-2 text-xs text-gray-400">
      {isRefreshing ? (
        <>
          <Spinner size="sm" />
          <span>Updating...</span>
        </>
      ) : lastUpdated ? (
        <>
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
          <span>
            Updated {lastUpdated.toLocaleTimeString('en-AU', { 
              hour: '2-digit', 
              minute: '2-digit' 
            })}
          </span>
        </>
      ) : null}
    </div>
  );
}
