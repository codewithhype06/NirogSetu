import { cn } from '../../utils/cn';

/**
 * NirogSetu brand logo combining a medical bridge ("Setu") arch and health cross.
 */
export function Logo({ className = '', showTagline = false, light = false }) {
  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0D9488] text-white shadow-sm">
        <svg
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-5 w-5"
          aria-hidden="true"
        >
          <path
            d="M4 21C7.5 14 11.5 11 16 11C20.5 11 24.5 14 28 21"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M4 24H28"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            opacity="0.7"
          />
          <path
            d="M16 5.5V11M13.25 8.25H18.75"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
      </div>
      <div className="leading-tight">
        <div
          className={cn(
            'text-lg font-bold tracking-tight',
            light ? 'text-white' : 'text-[#16324F]'
          )}
        >
          Nirog<span className="text-[#0D9488]">Setu</span>
        </div>
        {showTagline && (
          <p
            className={cn(
              'text-[11px] font-medium',
              light ? 'text-slate-300' : 'text-[#64748B]'
            )}
          >
            Healthcare, Connected at Every Step.
          </p>
        )}
      </div>
    </div>
  );
}
