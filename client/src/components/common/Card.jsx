import { cn } from '../../utils/cn';

export function Card({ children, className = '', padding = 'p-5', ...props }) {
  return (
    <div
      className={cn(
        'rounded-xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)]',
        padding,
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, action, className = '' }) {
  return (
    <div className={cn('mb-4 flex flex-wrap items-start justify-between gap-3', className)}>
      <div>
        <h3 className="text-base font-semibold text-[#16324F]">{title}</h3>
        {subtitle && <p className="mt-0.5 text-xs text-[#64748B]">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  tone = 'teal',
  className = '',
}) {
  const tones = {
    teal: 'bg-teal-50 text-[#0D9488]',
    navy: 'bg-slate-100 text-[#16324F]',
    green: 'bg-green-50 text-[#16A34A]',
    amber: 'bg-amber-50 text-[#F59E0B]',
    red: 'bg-red-50 text-[#DC2626]',
  };

  return (
    <Card className={cn('flex items-start justify-between gap-4', className)}>
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wide text-[#64748B]">{title}</p>
        <p className="mt-1.5 text-2xl font-bold text-[#1E293B]">{value}</p>
        {subtitle && <p className="mt-1 text-xs text-[#64748B]">{subtitle}</p>}
        {trend && (
          <p className="mt-1.5 inline-flex items-center rounded-md bg-teal-50 px-1.5 py-0.5 text-[11px] font-medium text-[#0D9488]">
            {trend}
          </p>
        )}
      </div>
      {Icon && (
        <div
          className={cn(
            'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl',
            tones[tone] || tones.teal
          )}
        >
          <Icon className="h-5 w-5" />
        </div>
      )}
    </Card>
  );
}
