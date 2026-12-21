import { useState } from 'react';
import { CalendarPlus, HeartHandshake } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAppData } from '../../context/AppDataContext';
import { TODAY_ISO } from '../../mocks/mockDb';
import { formatDate } from '../../utils/formatters';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Card, CardHeader } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { StatusBadge } from '../../components/common/StatusBadge';
import { FormField, Input, Select, Textarea } from '../../components/forms/FormControls';

export function FollowUpCarePlans() {
  const { user } = useAuth();
  const { patients, carePlans, consultations, createCarePlan } = useAppData();

  const [patientId, setPatientId] = useState(patients[0]?.id || 'PAT-1001');
  const [title, setTitle] = useState('');
  const [followUpDate, setFollowUpDate] = useState(TODAY_ISO);
  const [progress, setProgress] = useState(30);
  const [careInstructions, setCareInstructions] = useState('');
  const [recoveryNotes, setRecoveryNotes] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    createCarePlan({
      patientId,
      doctorId: user?.entityId || 'DOC-201',
      doctorName: user?.name || 'Dr. Ananya Rao',
      title: title.trim(),
      followUpDate,
      progress: Number(progress),
      careInstructions,
      recoveryNotes,
    });
    setTitle('');
    setCareInstructions('');
    setRecoveryNotes('');
  };

  const selectedPatientConsultations = consultations.filter((c) => c.patientId === patientId);

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[{ label: 'Doctor Portal', to: '/doctor' }, { label: 'Follow-up & Care Plans' }]}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Schedule Follow-up & Care Plan"
            subtitle="Track recovery milestones with patient"
          />
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Patient" required>
                <Select value={patientId} onChange={(e) => setPatientId(e.target.value)}>
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.id})
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField label="Follow-up Date" required>
                <Input
                  type="date"
                  min={TODAY_ISO}
                  value={followUpDate}
                  onChange={(e) => setFollowUpDate(e.target.value)}
                  required
                />
              </FormField>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FormField label="Care Plan Title" className="sm:col-span-2" required>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Post-Discharge Cardiac Rehab"
                  required
                />
              </FormField>
              <FormField label="Recovery %">
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={progress}
                  onChange={(e) => setProgress(e.target.value)}
                />
              </FormField>
            </div>

            <FormField label="Care Instructions" required>
              <Textarea
                rows={2}
                value={careInstructions}
                onChange={(e) => setCareInstructions(e.target.value)}
                placeholder="Medication adherence, activity limits, home vitals..."
                required
              />
            </FormField>

            <FormField label="Recovery Notes">
              <Textarea
                rows={2}
                value={recoveryNotes}
                onChange={(e) => setRecoveryNotes(e.target.value)}
                placeholder="Clinical recovery observations..."
              />
            </FormField>

            <div className="flex justify-end">
              <Button type="submit">
                <CalendarPlus className="h-4 w-4" />
                Save Care Plan
              </Button>
            </div>
          </form>
        </Card>

        <Card>
          <CardHeader
            title="Previous Consultations for Selected Patient"
            subtitle="Clinical reference before scheduling follow-up"
          />
          <div className="space-y-3">
            {selectedPatientConsultations.length ? (
              selectedPatientConsultations.map((c) => (
                <div key={c.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs space-y-1">
                  <div className="flex justify-between font-bold text-[#16324F]">
                    <span>{c.diagnosis}</span>
                    <span className="text-[#0D9488]">{formatDate(c.date)}</span>
                  </div>
                  <p className="text-[#64748B]">{c.chiefComplaint}</p>
                  <p className="text-[#1E293B]">{c.instructions}</p>
                </div>
              ))
            ) : (
              <p className="text-xs text-[#64748B]">No prior consultations found for this patient.</p>
            )}
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader title="Active & Past Care Plans" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {carePlans.map((plan) => (
            <div key={plan.id} className="rounded-xl border border-slate-200 p-4 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="text-sm font-bold text-[#16324F] flex items-center gap-1.5">
                    <HeartHandshake className="h-4 w-4 text-[#0D9488]" />
                    {plan.title}
                  </h4>
                  <p className="text-xs text-[#64748B]">
                    {plan.patientName} • Follow-up {formatDate(plan.followUpDate)}
                  </p>
                </div>
                <StatusBadge status={plan.status} />
              </div>
              <p className="text-xs text-[#1E293B]">{plan.careInstructions}</p>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-[#64748B]">Patient Progress</span>
                  <span className="font-bold">{plan.progress}%</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div className="h-full rounded-full bg-[#0D9488]" style={{ width: `${plan.progress}%` }} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
