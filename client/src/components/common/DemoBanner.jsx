import { Database, Info } from 'lucide-react';
import { USE_MOCK_API } from '../../api/axiosClient';

export function DemoBanner({ message }) {
  if (!USE_MOCK_API) {
    return (
      <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-4 py-2.5 text-xs text-[#16324F]">
        <Database className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
        <p>
          <strong className="font-semibold">Live Backend Mode:</strong>{' '}
          {message ||
            'Connected to the NirogSetu Node.js + Express + MongoDB API (/api/v1). All actions persist with role-based access control.'}
        </p>
      </div>
    );
  }
  return (
    <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-teal-200/80 bg-teal-50/70 px-4 py-2.5 text-xs text-[#16324F]">
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" />
      <p>
        <strong className="font-semibold">Frontend Demo Mode:</strong>{' '}
        {message ||
          'Changes update in-memory session state across all five portals. Set VITE_USE_MOCK=false to connect to the live backend API.'}
      </p>
    </div>
  );
}
