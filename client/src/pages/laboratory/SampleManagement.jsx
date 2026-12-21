import { ArrowRight, TestTube2 } from 'lucide-react';
import { toast } from 'sonner';
import { LAB_STATUS_STEPS } from '../../mocks/mockDb';
import { useAppData } from '../../context/AppDataContext';
import { formatDate } from '../../utils/formatters';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Card, CardHeader } from '../../components/common/Card';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Button } from '../../components/common/Button';
import { Select } from '../../components/forms/FormControls';

const LIVE_LAB_STEPS = [
  'Test Requested',
  'Sample Collected',
  'Processing',
  'Verified',
  'Report Uploaded',
];

export function SampleManagement() {
  const { labRequests, updateLabRequestStatus, isLiveMode } = useAppData();
  const steps = isLiveMode ? LIVE_LAB_STEPS : LAB_STATUS_STEPS;

  const handleStatusChange = async (id, nextStatus) => {
    try {
      await updateLabRequestStatus(id, nextStatus);
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[{ label: 'Laboratory Portal', to: '/lab' }, { label: 'Sample Management' }]}
      />

      <Card>
        <CardHeader
          title="Sample Lifecycle Management"
          subtitle="Advance diagnostic orders from collection through processing and report readiness"
        />
        <div className="space-y-3">
          {labRequests.map((req) => {
            const currentIdx = steps.indexOf(req.status);
            const nextStep =
              currentIdx >= 0 && currentIdx < steps.length - 1
                ? steps[currentIdx + 1]
                : null;

            return (
              <div
                key={req.id}
                className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <TestTube2 className="h-4 w-4 text-[#0D9488]" />
                    <span className="font-bold text-[#16324F]">{req.testName}</span>
                    <StatusBadge status={req.status} />
                    {req.sampleId && (
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-[#16324F]">
                        {req.sampleId}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#64748B]">
                    {req.patientName} ({req.patientId}) • Referred by {req.doctorName} •{' '}
                    {formatDate(req.requestDate)}
                  </p>
                  {req.instructions && (
                    <p className="text-xs text-[#0D9488]">Note: {req.instructions}</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Select
                    value={req.status}
                    onChange={(e) => handleStatusChange(req.id, e.target.value)}
                    className="w-56"
                  >
                    {steps.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </Select>

                  {nextStep && (
                    <Button size="sm" onClick={() => handleStatusChange(req.id, nextStep)}>
                      Next: {nextStep}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
