import { BellRing, CheckCircle2, Circle, HeartPulse, CalendarClock } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { useAppData } from '../../context/AppDataContext';
import { formatDate } from '../../utils/formatters';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Card, CardHeader } from '../../components/common/Card';
import { StatusBadge } from '../../components/common/StatusBadge';

export function MedicationFollowUp() {
  const { user } = useAuth();
  const { carePlans, prescriptions, toggleMedicationReminder } = useAppData();
  const patientId = user?.entityId || 'PAT-1001';

  const myPlans = carePlans.filter((c) => c.patientId === patientId);
  const upcomingPlans = myPlans.filter((c) => c.status === 'Upcoming');
  const pastPlans = myPlans.filter((c) => c.status !== 'Upcoming');
  const myRx = prescriptions.filter((rx) => rx.patientId === patientId);

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[{ label: 'Patient Portal', to: '/patient' }, { label: 'Medication & Follow-up' }]}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Daily Medicine Reminders */}
        <Card>
          <CardHeader
            title="Today's Medicine Reminders"
            subtitle="Interactive demo adherence tracker"
            action={<BellRing className="h-5 w-5 text-[#0D9488]" />}
          />
          <div className="space-y-3">
            {myPlans.flatMap((plan) =>
              (plan.reminders || []).map((rem) => (
                <button
                  key={rem.id}
                  type="button"
                  onClick={() => {
                    toggleMedicationReminder(plan.id, rem.id);
                    toast.success(
                      rem.takenToday
                        ? `Unmarked ${rem.medicine}`
                        : `Marked ${rem.medicine} as taken today`
                    );
                  }}
                  className={`flex w-full items-center justify-between rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                    rem.takenToday
                      ? 'border-green-200 bg-green-50/60'
                      : 'border-slate-200 bg-white hover:border-[#0D9488]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {rem.takenToday ? (
                      <CheckCircle2 className="h-5 w-5 text-[#16A34A]" />
                    ) : (
                      <Circle className="h-5 w-5 text-slate-300" />
                    )}
                    <div>
                      <p className="text-sm font-bold text-[#16324F]">{rem.medicine}</p>
                      <p className="text-xs text-[#64748B]">Scheduled: {rem.time}</p>
                    </div>
                  </div>
                  <StatusBadge status={rem.takenToday ? 'Completed' : 'Pending'} />
                </button>
              ))
            )}
          </div>
        </Card>

        {/* Active Medication Schedule */}
        <Card>
          <CardHeader
            title="Medication Schedule"
            subtitle="Compiled from active digital prescriptions"
          />
          <div className="space-y-2.5">
            {myRx.flatMap((rx) =>
              rx.medicines.map((med, i) => (
                <div
                  key={`${rx.id}-${i}`}
                  className="flex items-start justify-between gap-3 rounded-xl bg-slate-50 p-3 text-xs"
                >
                  <div>
                    <p className="font-bold text-[#16324F]">{med.name}</p>
                    <p className="mt-0.5 text-[#64748B]">
                      {med.dosage} • {med.frequency}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#0D9488]">{med.instructions}</p>
                  </div>
                  <span className="shrink-0 rounded-md bg-white px-2 py-1 font-semibold text-[#16324F] border border-slate-200">
                    {med.duration}
                  </span>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      {/* Care Plan & Recovery Tracker */}
      <Card>
        <CardHeader
          title="Upcoming Follow-ups & Recovery Progress"
          subtitle="Structured care milestones assigned by your specialists"
          action={<HeartPulse className="h-5 w-5 text-[#0D9488]" />}
        />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {upcomingPlans.map((plan) => (
            <div key={plan.id} className="rounded-xl border border-teal-200 bg-teal-50/40 p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="font-bold text-[#16324F]">{plan.title}</h4>
                  <p className="text-xs text-[#64748B]">{plan.doctorName}</p>
                </div>
                <StatusBadge status={plan.status} />
              </div>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#0D9488]">
                <CalendarClock className="h-4 w-4" />
                Follow-up Date: {formatDate(plan.followUpDate)}
              </div>
              <p className="text-xs text-[#1E293B]">{plan.careInstructions}</p>
              <p className="text-xs text-[#64748B]">
                <strong>Recovery Note:</strong> {plan.recoveryNotes}
              </p>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-[#64748B]">Recovery Progress</span>
                  <span className="font-bold text-[#16324F]">{plan.progress}%</span>
                </div>
                <div className="h-2.5 rounded-full bg-white overflow-hidden border border-teal-200">
                  <div
                    className="h-full rounded-full bg-[#0D9488]"
                    style={{ width: `${plan.progress}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Past Follow-ups */}
      <Card>
        <CardHeader title="Past Follow-ups" subtitle="Completed care episodes" />
        <div className="space-y-3">
          {pastPlans.map((plan) => (
            <div
              key={plan.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4"
            >
              <div>
                <h4 className="text-sm font-bold text-[#16324F]">{plan.title}</h4>
                <p className="text-xs text-[#64748B]">
                  {plan.doctorName} • Closed {formatDate(plan.followUpDate)}
                </p>
                <p className="mt-1 text-xs text-[#1E293B]">{plan.recoveryNotes}</p>
              </div>
              <StatusBadge status={plan.status} />
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
