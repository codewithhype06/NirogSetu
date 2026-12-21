import { cn } from '../../utils/cn';

export function Tabs({ tabs = [], activeTab, onChange, className = '' }) {
  return (
    <div className={cn('inline-flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1', className)}>
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer',
              isActive
                ? 'bg-white text-[#16324F] shadow-xs'
                : 'text-[#64748B] hover:text-[#1E293B]'
            )}
          >
            <span>{tab.label}</span>
            {tab.count !== undefined && (
              <span
                className={cn(
                  'rounded-full px-1.5 py-0.5 text-[10px]',
                  isActive ? 'bg-teal-50 text-[#0D9488]' : 'bg-slate-200/70 text-slate-600'
                )}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
