import { cn } from '../../utils/cn';

const STATUS_MAP = {
  Confirmed: 'bg-teal-50 text-[#0D9488] border-teal-200',
  Active: 'bg-green-50 text-[#16A34A] border-green-200',
  Available: 'bg-green-50 text-[#16A34A] border-green-200',
  Completed: 'bg-green-50 text-[#16A34A] border-green-200',
  'Report Uploaded': 'bg-green-50 text-[#16A34A] border-green-200',
  'Verified by Pathologist': 'bg-green-50 text-[#16A34A] border-green-200',
  Normal: 'bg-green-50 text-[#16A34A] border-green-200',
  'In Consultation': 'bg-teal-50 text-[#0D9488] border-teal-300',
  Waiting: 'bg-amber-50 text-amber-700 border-amber-200',
  Pending: 'bg-amber-50 text-amber-700 border-amber-200',
  Scheduled: 'bg-slate-100 text-[#16324F] border-slate-200',
  Upcoming: 'bg-teal-50 text-[#0D9488] border-teal-200',
  Processing: 'bg-amber-50 text-amber-700 border-amber-200',
  'Sample Collection Pending': 'bg-amber-50 text-amber-700 border-amber-200',
  'Sample Collected': 'bg-sky-50 text-sky-700 border-sky-200',
  'Test Requested': 'bg-slate-100 text-[#16324F] border-slate-200',
  Borderline: 'bg-amber-50 text-amber-700 border-amber-200',
  Skipped: 'bg-amber-50 text-amber-700 border-amber-200',
  Cancelled: 'bg-red-50 text-[#DC2626] border-red-200',
  Rejected: 'bg-red-50 text-[#DC2626] border-red-200',
  'No Show': 'bg-red-50 text-[#DC2626] border-red-200',
  Inactive: 'bg-slate-100 text-slate-600 border-slate-200',
  Urgent: 'bg-red-50 text-[#DC2626] border-red-200',
  Routine: 'bg-slate-100 text-slate-700 border-slate-200',
};

export function StatusBadge({ status, className = '' }) {
  const style = STATUS_MAP[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
        style,
        className
      )}
    >
      {status}
    </span>
  );
}
