import { Info } from 'lucide-react';

export function DemoBanner({ message }) {
  return (
    <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-teal-200/80 bg-teal-50/70 px-4 py-2.5 text-xs text-[#16324F]">
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" />
      <p>
        <strong className="font-semibold">Frontend Demo Mode:</strong>{' '}
        {message ||
          'Changes update in-memory session state across all five portals. Backend persistence and Socket.IO are mocked until Phase 2 (Node.js + Express + MongoDB).'}
      </p>
    </div>
  );
}
