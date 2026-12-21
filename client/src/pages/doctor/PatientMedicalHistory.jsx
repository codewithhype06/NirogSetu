import { useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { ClipboardList, FilePlus2, FlaskConical } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { formatDate, getInitials } from '../../utils/formatters';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Select } from '../../components/forms/FormControls';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Tabs } from '../../components/common/Tabs';

export function PatientMedicalHistory() {
  const [searchParams] = useSearchParams();
  const initialId = searchParams.get('patientId');
  const { patients, consultations, prescriptions, labReports, appointments } = useAppData();

  const [manualId, setManualId] = useState(null);
  const selectedId = manualId || initialId || patients[0]?.id || 'PAT-1001';
  const [activeTab, setActiveTab] = useState('consultations');

  const patient = patients.find((p) => p.id === selectedId) || patients[0];
  const patConsultations = consultations.filter((c) => c.patientId === patient.id);
  const patPrescriptions = prescriptions.filter((rx) => rx.patientId === patient.id);
  const patReports = labReports.filter((r) => r.patientId === patient.id);
  const patAppointments = appointments.filter((a) => a.patientId === patient.id);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Breadcrumbs
          items={[{ label: 'Doctor Portal', to: '/doctor' }, { label: 'Patient Medical History' }]}
        />
        <div className="w-full sm:w-72">
          <Select value={selectedId} onChange={(e) => setManualId(e.target.value)}>
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.id})
              </option>
            ))}
          </Select>
        </div>
      </div>

      {/* Patient Basic Profile & Vitals */}
      <Card>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#16324F] text-lg font-bold text-white">
              {getInitials(patient.name)}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-[#16324F]">{patient.name}</h2>
                <span className="rounded-md bg-teal-50 px-2 py-0.5 text-xs font-semibold text-[#0D9488]">
                  {patient.id}
                </span>
              </div>
              <p className="text-xs text-[#64748B]">
                {patient.age} yrs • {patient.gender} • Blood Group{' '}
                <strong className="text-[#DC2626]">{patient.bloodGroup}</strong> • {patient.phone}
              </p>
              <p className="mt-1 text-xs text-[#64748B]">
                Allergies: <strong>{patient.allergies.join(', ')}</strong> • Conditions:{' '}
                <strong>{patient.chronicConditions.join(', ')}</strong>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link to={`/doctor/consultation?patientId=${patient.id}`}>
              <Button size="sm">
                <ClipboardList className="h-3.5 w-3.5" />
                New Consultation
              </Button>
            </Link>
            <Link to={`/doctor/prescriptions?patientId=${patient.id}`}>
              <Button size="sm" variant="outline">
                <FilePlus2 className="h-3.5 w-3.5" />
                New Rx
              </Button>
            </Link>
            <Link to={`/doctor/lab-requests?patientId=${patient.id}`}>
              <Button size="sm" variant="outline">
                <FlaskConical className="h-3.5 w-3.5" />
                Order Lab Test
              </Button>
            </Link>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 border-t border-slate-100 pt-4 text-xs">
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-[#64748B]">Blood Pressure</p>
            <p className="font-bold text-[#16324F]">{patient.vitals.bp}</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-[#64748B]">Pulse</p>
            <p className="font-bold text-[#16324F]">{patient.vitals.pulse}</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-[#64748B]">SpO2</p>
            <p className="font-bold text-[#16A34A]">{patient.vitals.spo2}</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-[#64748B]">Weight</p>
            <p className="font-bold text-[#16324F]">{patient.vitals.weight}</p>
          </div>
        </div>
      </Card>

      {/* Clinical History Tabs */}
      <Card className="space-y-4">
        <Tabs
          activeTab={activeTab}
          onChange={setActiveTab}
          tabs={[
            { id: 'consultations', label: 'Previous Consultations', count: patConsultations.length },
            { id: 'prescriptions', label: 'Previous Prescriptions', count: patPrescriptions.length },
            { id: 'reports', label: 'Lab Reports', count: patReports.length },
            { id: 'appointments', label: 'Previous Appointments', count: patAppointments.length },
          ]}
        />

        {activeTab === 'consultations' && (
          <div className="space-y-3">
            {patConsultations.length ? (
              patConsultations.map((c) => (
                <div key={c.id} className="rounded-xl border border-slate-200 p-4 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#16324F] text-sm">{c.diagnosis}</span>
                    <span className="text-[#64748B]">{formatDate(c.date)} • {c.doctorName}</span>
                  </div>
                  <p><strong>Complaint:</strong> {c.chiefComplaint}</p>
                  <p><strong>Observations:</strong> {c.observations}</p>
                  <p className="text-[#0D9488]"><strong>Instructions:</strong> {c.instructions}</p>
                </div>
              ))
            ) : (
              <p className="text-xs text-[#64748B]">No prior consultation notes recorded.</p>
            )}
          </div>
        )}

        {activeTab === 'prescriptions' && (
          <div className="space-y-3">
            {patPrescriptions.length ? (
              patPrescriptions.map((rx) => (
                <div key={rx.id} className="rounded-xl border border-slate-200 p-4 text-xs space-y-2">
                  <div className="flex justify-between">
                    <span className="font-bold text-[#0D9488]">{rx.id} — {rx.diagnosis}</span>
                    <span className="text-[#64748B]">{formatDate(rx.date)}</span>
                  </div>
                  {rx.medicines.map((m, idx) => (
                    <p key={idx} className="text-[#1E293B]">
                      • <strong>{m.name}</strong> — {m.dosage}, {m.frequency} ({m.duration})
                    </p>
                  ))}
                </div>
              ))
            ) : (
              <p className="text-xs text-[#64748B]">No previous prescriptions found.</p>
            )}
          </div>
        )}

        {activeTab === 'reports' && (
          <div className="space-y-3">
            {patReports.length ? (
              patReports.map((rpt) => (
                <div key={rpt.id} className="rounded-xl border border-slate-200 p-4 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#16324F]">{rpt.testName}</span>
                    <StatusBadge status={rpt.verificationStatus} />
                  </div>
                  <p className="text-[#64748B]">Date: {formatDate(rpt.testDate)}</p>
                  <p className="text-[#1E293B]">{rpt.summaryNotes}</p>
                </div>
              ))
            ) : (
              <p className="text-xs text-[#64748B]">No verified lab reports for this patient yet.</p>
            )}
          </div>
        )}

        {activeTab === 'appointments' && (
          <div className="space-y-2.5">
            {patAppointments.map((apt) => (
              <div
                key={apt.id}
                className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-xs"
              >
                <div>
                  <p className="font-bold text-[#16324F]">
                    {apt.tokenNumber} • {apt.doctorName}
                  </p>
                  <p className="text-[#64748B]">
                    {formatDate(apt.date)} at {apt.time} — {apt.reason}
                  </p>
                </div>
                <StatusBadge status={apt.status} />
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
