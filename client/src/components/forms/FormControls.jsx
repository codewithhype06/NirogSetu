import { forwardRef } from 'react';
import { Calendar, Clock } from 'lucide-react';
import { cn } from '../../utils/cn';
import { TODAY_ISO } from '../../mocks/mockDb';

export function FormField({ label, error, hint, required, children, className = '' }) {
  return (
    <div className={cn('space-y-1.5', className)}>
      {label && (
        <label className="block text-xs font-semibold text-[#16324F]">
          {label}
          {required && <span className="ml-0.5 text-[#DC2626]">*</span>}
        </label>
      )}
      {children}
      {hint && !error && <p className="text-[11px] text-[#64748B]">{hint}</p>}
      {error && <p className="text-xs font-medium text-[#DC2626]">{error}</p>}
    </div>
  );
}

export const Input = forwardRef(function Input({ className = '', error, ...props }, ref) {
  return (
    <input
      ref={ref}
      className={cn(
        'h-10 w-full rounded-lg border bg-white px-3 text-sm text-[#1E293B] placeholder:text-[#64748B] transition-colors focus:outline-none focus:ring-2',
        error
          ? 'border-[#DC2626] focus:border-[#DC2626] focus:ring-red-500/20'
          : 'border-slate-200 focus:border-[#0D9488] focus:ring-[#0D9488]/20',
        className
      )}
      {...props}
    />
  );
});

export const Select = forwardRef(function Select({ className = '', error, children, ...props }, ref) {
  return (
    <select
      ref={ref}
      className={cn(
        'h-10 w-full rounded-lg border bg-white px-3 text-sm text-[#1E293B] transition-colors focus:outline-none focus:ring-2',
        error
          ? 'border-[#DC2626] focus:border-[#DC2626] focus:ring-red-500/20'
          : 'border-slate-200 focus:border-[#0D9488] focus:ring-[#0D9488]/20',
        className
      )}
      {...props}
    >
      {children}
    </select>
  );
});

export const Textarea = forwardRef(function Textarea({ className = '', error, rows = 3, ...props }, ref) {
  return (
    <textarea
      ref={ref}
      rows={rows}
      className={cn(
        'w-full rounded-lg border bg-white px-3 py-2 text-sm text-[#1E293B] placeholder:text-[#64748B] transition-colors focus:outline-none focus:ring-2',
        error
          ? 'border-[#DC2626] focus:border-[#DC2626] focus:ring-red-500/20'
          : 'border-slate-200 focus:border-[#0D9488] focus:ring-[#0D9488]/20',
        className
      )}
      {...props}
    />
  );
});

export function DateSelector({ value, onChange, min = TODAY_ISO, className = '', ...props }) {
  return (
    <div className={cn('relative', className)}>
      <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
      <input
        type="date"
        value={value}
        min={min}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-[#1E293B] focus:border-[#0D9488] focus:outline-none focus:ring-2 focus:ring-[#0D9488]/20"
        {...props}
      />
    </div>
  );
}

export function TimeSlotSelector({ slots = [], selectedKey, onSelect }) {
  if (!slots.length) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center text-xs text-[#64748B]">
        No consultation slots available on this date. Please choose another working day.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
      {slots.map((slot) => {
        const isSelected = selectedKey === slot.key;
        return (
          <button
            key={slot.key}
            type="button"
            disabled={!slot.available}
            onClick={() => slot.available && onSelect(slot)}
            className={cn(
              'flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-all',
              !slot.available &&
                'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 line-through',
              slot.available &&
                !isSelected &&
                'cursor-pointer border-slate-200 bg-white text-[#1E293B] hover:border-[#0D9488] hover:text-[#0D9488]',
              isSelected &&
                'cursor-pointer border-[#0D9488] bg-[#0D9488] text-white shadow-xs'
            )}
            title={slot.available ? 'Available slot' : slot.reason}
          >
            <Clock className="h-3.5 w-3.5 shrink-0" />
            <span>{slot.label}</span>
          </button>
        );
      })}
    </div>
  );
}
