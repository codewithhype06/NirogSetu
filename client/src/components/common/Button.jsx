import { cn } from '../../utils/cn';

const VARIANTS = {
  primary:
    'bg-[#0D9488] text-white hover:bg-[#0F766E] focus-visible:ring-[#0D9488]/40 shadow-xs',
  secondary:
    'bg-[#16324F] text-white hover:bg-[#1E4368] focus-visible:ring-[#16324F]/40 shadow-xs',
  outline:
    'border border-slate-200 bg-white text-[#1E293B] hover:bg-slate-50 focus-visible:ring-slate-300',
  ghost: 'text-[#64748B] hover:bg-slate-100 hover:text-[#1E293B]',
  danger:
    'bg-[#DC2626] text-white hover:bg-red-700 focus-visible:ring-red-500/40 shadow-xs',
  success:
    'bg-[#16A34A] text-white hover:bg-green-700 focus-visible:ring-green-500/40 shadow-xs',
};

const SIZES = {
  sm: 'h-8 px-3 text-xs rounded-lg gap-1.5',
  md: 'h-10 px-4 text-sm rounded-lg gap-2',
  lg: 'h-11 px-5 text-sm rounded-xl gap-2',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  disabled = false,
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      className={cn(
        'inline-flex items-center justify-center font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap',
        VARIANTS[variant] || VARIANTS.primary,
        SIZES[size] || SIZES.md,
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
