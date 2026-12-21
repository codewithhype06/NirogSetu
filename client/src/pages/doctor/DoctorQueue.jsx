import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Play, SkipForward, Stethoscope, UserX, ClipboardList } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAppData } from '../../context/AppDataContext';
import { TODAY_ISO } from '../../mocks/mockDb';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Card, CardHeader } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { FormField, Input } from '../../components/forms/FormControls';
import { EmptyState } from '../../components/common/EmptyState';

export function DoctorQueue() {
  const { user } = useAuth();
  const { appointments, callNextPatient, updateQueueStatus } = useAppData();
  const navigate = useNavigate();

  const doctorId = user?.entityId || 'DOC-201';
  const [skipTarget, setSkipTarget] = useState(null);
  const [skipReason, setSkipReason] = useState('');

  const todaysQueue = appointments
    .filter(
      (a) =>
        (a.doctorId === doctorId || a.doctorUserId === user?.id) &&
        a.date === TODAY_ISO &&
        a.status !== 'Cancelled'
    )
    .sort((a, b) => a.tokenNumber.localeCompare(b.tokenNumber));

  const currentPatient = todaysQueue.find((a) => a.queueStatus === 'In Consultation');

  const handleSkipConfirm = (e) => {
    e.preventDefault();
    if (!skipTarget) return;
    updateQueueStatus(skipTarget.id, 'Skipped', skipReason.trim() || 'Patient stepped out');
    setSkipTarget(null);
    setSkipReason('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Breadcrumbs items={[{ label: 'Doctor Portal', to: '/doctor' }, { label: 'Patient Queue' }]} />
        <Button onClick={() => callNextPatient(doctorId, TODAY_ISO)}>
          <Play className="h-4 w-4" />
          Call Next Patient
        </Button>
      </div>

      {/* Currently In Consultation Banner */}
      <Card className="bg-[#16324F] text-white border-none">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-300">
              Currently In Consultation
            </p>
            {currentPatient ? (
              <>
                <h2 className="mt-1 text-2xl font-bold">
                  {currentPatient.tokenNumber} — {currentPatient.patientName}
                </h2>
                <p className="text-xs text-slate-300">
                  Slot {currentPatient.time} • {currentPatient.reason}
                </p>
              </>
            ) : (
              <h2 className="mt-1 text-lg font-bold text-slate-200">
                No patient currently in consultation room
              </h2>
            )}
          </div>

          {currentPatient && (
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                onClick={() => navigate(`/doctor/consultation?patientId=${currentPatient.patientId}`)}
              >
                <ClipboardList className="h-4 w-4" />
                Open Consultation
              </Button>
              <Button
                size="sm"
                variant="success"
                onClick={() => updateQueueStatus(currentPatient.id, 'Completed')}
              >
                <CheckCircle2 className="h-4 w-4" />
                Mark Completed
              </Button>
            </div>
          )}
        </div>
      </Card>

      {/* Queue List */}
      <Card>
        <CardHeader
          title={`Today's Queue (${TODAY_ISO})`}
          subtitle="Manage live patient flow and token transitions"
        />
        {!todaysQueue.length ? (
          <EmptyState title="Queue is empty" description="No active OPD appointments for today." />
        ) : (
          <div className="space-y-3">
            {todaysQueue.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-16 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-sm font-extrabold text-[#0D9488] border border-teal-200">
                    {item.tokenNumber}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-sm font-bold text-[#16324F]">{item.patientName}</h4>
                      <StatusBadge status={item.queueStatus} />
                    </div>
                    <p className="text-xs text-[#64748B]">
                      {item.patientId} • Slot {item.time} • {item.reason}
                    </p>
                    {item.skipReason && (
                      <p className="mt-1 text-xs font-medium text-amber-700">
                        Skip reason: {item.skipReason}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {item.queueStatus !== 'In Consultation' && item.queueStatus !== 'Completed' && (
                    <Button
                      size="sm"
                      onClick={() => updateQueueStatus(item.id, 'In Consultation')}
                    >
                      <Stethoscope className="h-3.5 w-3.5" />
                      In Consultation
                    </Button>
                  )}
                  {item.queueStatus !== 'Completed' && (
                    <Button
                      size="sm"
                      variant="success"
                      onClick={() => updateQueueStatus(item.id, 'Completed')}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Completed
                    </Button>
                  )}
                  {item.queueStatus !== 'Completed' && item.queueStatus !== 'No Show' && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => updateQueueStatus(item.id, 'No Show')}
                    >
                      <UserX className="h-3.5 w-3.5" />
                      No Show
                    </Button>
                  )}
                  {item.queueStatus !== 'Completed' && item.queueStatus !== 'Skipped' && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setSkipTarget(item);
                        setSkipReason('');
                      }}
                    >
                      <SkipForward className="h-3.5 w-3.5" />
                      Skip
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Skip Reason Modal */}
      <Modal
        open={Boolean(skipTarget)}
        onClose={() => setSkipTarget(null)}
        title={`Skip Token ${skipTarget?.tokenNumber || ''}`}
        subtitle={`Provide a brief reason for skipping ${skipTarget?.patientName || ''}`}
      >
        <form onSubmit={handleSkipConfirm} className="space-y-4">
          <FormField label="Reason for Skipping" required>
            <Input
              value={skipReason}
              onChange={(e) => setSkipReason(e.target.value)}
              placeholder="e.g. Patient went for ECG / lab sample"
              required
            />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setSkipTarget(null)}>
              Cancel
            </Button>
            <Button type="submit">Confirm Skip</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
