import { AlertTriangle } from 'lucide-react';
import { Button } from './Button';

export function ErrorState({ title = 'Unable to load data', message, onRetry }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-red-200 bg-red-50/60 px-6 py-10 text-center">
      <AlertTriangle className="h-8 w-8 text-[#DC2626]" />
      <h4 className="mt-3 text-sm font-semibold text-[#1E293B]">{title}</h4>
      {message && <p className="mt-1 max-w-md text-xs text-[#64748B]">{message}</p>}
      {onRetry && (
        <Button variant="outline" size="sm" className="mt-4" onClick={onRetry}>
          Try Again
        </Button>
      )}
    </div>
  );
}
