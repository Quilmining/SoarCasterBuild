'use client';

import { cn } from '@/lib/utils';

// ===========================================
// ERROR DISPLAY
// ===========================================

interface ErrorDisplayProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  className?: string;
}

export function ErrorDisplay({ 
  title = 'Something went wrong',
  message = 'We couldn\'t load the data. Please try again.',
  onRetry,
  className 
}: ErrorDisplayProps) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-red-200 bg-red-50 p-6 text-center',
        className
      )}
      role="alert"
    >
      <div className="text-4xl mb-3">⚠️</div>
      <h3 className="text-lg font-semibold text-red-800 mb-2">{title}</h3>
      <p className="text-sm text-red-600 mb-4 max-w-md mx-auto">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 transition-colors"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Try again
        </button>
      )}
    </div>
  );
}

// ===========================================
// INLINE ERROR
// ===========================================

interface InlineErrorProps {
  message: string;
  onDismiss?: () => void;
  className?: string;
}

export function InlineError({ message, onDismiss, className }: InlineErrorProps) {
  return (
    <div
      className={cn(
        'flex items-center gap-2 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700',
        className
      )}
      role="alert"
    >
      <svg className="w-4 h-4 text-red-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
      <span className="flex-1">{message}</span>
      {onDismiss && (
        <button
          onClick={onDismiss}
          className="text-red-500 hover:text-red-700"
          aria-label="Dismiss"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      )}
    </div>
  );
}

// ===========================================
// WARNING BANNER
// ===========================================

interface WarningBannerProps {
  title?: string;
  message: string;
  onDismiss?: () => void;
  className?: string;
}

export function WarningBanner({ title, message, onDismiss, className }: WarningBannerProps) {
  return (
    <div
      className={cn(
        'rounded-xl bg-amber-50 border border-amber-200 p-4',
        className
      )}
      role="alert"
    >
      <div className="flex items-start gap-3">
        <span className="text-xl">⚠️</span>
        <div className="flex-1">
          {title && (
            <h4 className="font-semibold text-amber-800 mb-1">{title}</h4>
          )}
          <p className="text-sm text-amber-700">{message}</p>
        </div>
        {onDismiss && (
          <button
            onClick={onDismiss}
            className="text-amber-600 hover:text-amber-800"
            aria-label="Dismiss"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}

// ===========================================
// NO DATA STATE
// ===========================================

interface NoDataProps {
  icon?: string;
  title?: string;
  message?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
}

export function NoData({ 
  icon = '🔍',
  title = 'No results found',
  message = 'Try adjusting your filters or search criteria.',
  action,
  className 
}: NoDataProps) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-gray-200 bg-white p-10 text-center shadow-sm',
        className
      )}
    >
      <div className="text-5xl mb-4">{icon}</div>
      <h3 className="text-lg font-semibold text-gray-900 mb-2">{title}</h3>
      <p className="text-gray-500 mb-6 max-w-md mx-auto">{message}</p>
      {action && (
        <button
          onClick={action.onClick}
          className="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-5 py-2.5 text-sm font-medium text-white hover:bg-sky-600 transition-colors"
        >
          {action.label}
        </button>
      )}
    </div>
  );
}

// ===========================================
// OFFLINE INDICATOR
// ===========================================

interface OfflineIndicatorProps {
  className?: string;
}

export function OfflineIndicator({ className }: OfflineIndicatorProps) {
  return (
    <div
      className={cn(
        'fixed bottom-4 left-1/2 -translate-x-1/2 z-50',
        'rounded-full bg-gray-900 px-4 py-2 shadow-lg',
        'flex items-center gap-2 text-sm text-white',
        className
      )}
      role="alert"
    >
      <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
      <span>You&apos;re offline</span>
    </div>
  );
}

// ===========================================
// API RATE LIMIT WARNING
// ===========================================

interface RateLimitWarningProps {
  remaining: number;
  resetIn?: number; // seconds
  className?: string;
}

export function RateLimitWarning({ remaining, resetIn, className }: RateLimitWarningProps) {
  if (remaining > 10) return null;

  return (
    <div
      className={cn(
        'rounded-lg bg-amber-50 border border-amber-200 px-4 py-3 text-sm',
        className
      )}
      role="alert"
    >
      <div className="flex items-center gap-2">
        <span className="text-amber-600">⚡</span>
        <span className="text-amber-800">
          {remaining === 0 ? (
            <>Weather updates temporarily limited. {resetIn ? `Resets in ${Math.ceil(resetIn / 60)} min.` : ''}</>
          ) : (
            <>Only {remaining} weather updates remaining this hour.</>
          )}
        </span>
      </div>
    </div>
  );
}

// ===========================================
// CONNECTION STATUS
// ===========================================

type ConnectionStatus = 'connected' | 'connecting' | 'disconnected' | 'error';

interface ConnectionStatusProps {
  status: ConnectionStatus;
  className?: string;
}

export function ConnectionStatusBadge({ status, className }: ConnectionStatusProps) {
  const config = {
    connected: { color: 'bg-emerald-500', label: 'Live' },
    connecting: { color: 'bg-amber-500 animate-pulse', label: 'Connecting' },
    disconnected: { color: 'bg-gray-400', label: 'Offline' },
    error: { color: 'bg-red-500', label: 'Error' },
  };

  const { color, label } = config[status];

  return (
    <div className={cn('flex items-center gap-1.5 text-xs text-gray-600', className)}>
      <span className={cn('w-2 h-2 rounded-full', color)} />
      <span>{label}</span>
    </div>
  );
}
