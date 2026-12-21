import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Printer, Save, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { useAppData } from '../../context/AppDataContext';
import { TODAY_ISO } from '../../mocks/mockDb';
import { formatDate } from '../../utils/formatters';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Card, CardHeader } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Logo } from '../../components/common/Logo';
import { FormField, Input, Select, Textarea } from '../../components/forms/FormControls';

const EMPTY_MED = {
  name: '',
  dosage: '1 Tablet',
  frequency: 'Once daily',
  duration: '7 Days',
  instructions: 'After meals',
};

export function PrescriptionBuilder() {
  const [searchParams] = useSearchParams();
  const initialPatientId = searchParams.get('patientId') || 'PAT-1001';

  const { user } = useAuth();
  const { patients, doctors, createPrescription } = useAppData();
  const doctor = doctors.find((d) => d.id === (user?.entityId || 'DOC-201')) || doctors[0];

  const [patientId, setPatientId] = useState(initialPatientId);
  const [diagnosis, setDiagnosis] = useState('Essential Hypertension — Controlled');
  const [nextVisitDate, setNextVisitDate] = useState('');
  const [advice, setAdvice] = useState('Low sodium diet, daily 30-min walk, monitor home BP.');
  const [medicines, setMedicines] = useState([
    {
      name: 'Telmisartan 40 mg',
      dosage: '1 Tablet',
      frequency: 'Once daily (Morning)',
      duration: '30 Days',
      instructions: 'Take after breakfast',
    },
  ]);

  const patient = patients.find((p) => p.id === patientId) || patients[0];
  if (!doctor) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-[#64748B]">
        Loading doctor profile...
      </div>
    );
  }

  const updateMed = (idx, field, value) => {
    setMedicines((prev) => prev.map((m, i) => (i === idx ? { ...m, [field]: value } : m)));
  };

  const handleSave = (e) => {
    e.preventDefault();
    const validMeds = medicines.filter((m) => m.name.trim());
    if (!validMeds.length) {
      toast.error('Please add at least one medicine name.');
      return;
    }
    createPrescription({
      patientId,
      doctorId: doctor.id,
      doctorName: doctor.name,
      doctorQualification: doctor.qualification,
      department: doctor.department,
      diagnosis: diagnosis.trim() || 'OPD Follow-up',
      nextVisitDate: nextVisitDate || TODAY_ISO,
      advice,
      medicines: validMeds,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <Breadcrumbs
          items={[{ label: 'Doctor Portal', to: '/doctor' }, { label: 'Digital Prescription Builder' }]}
        />
        <Button variant="outline" onClick={() => window.print()}>
          <Printer className="h-4 w-4" />
          Print Preview
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Form Builder */}
        <Card className="no-print">
          <CardHeader title="Compose Digital Prescription" subtitle="Add multiple medicines & instructions" />
          <form onSubmit={handleSave} className="space-y-4">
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
              <FormField label="Next Visit Date">
                <Input
                  type="date"
                  min={TODAY_ISO}
                  value={nextVisitDate}
                  onChange={(e) => setNextVisitDate(e.target.value)}
                />
              </FormField>
            </div>

            <FormField label="Clinical Diagnosis" required>
              <Input value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} required />
            </FormField>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wide text-[#16324F]">
                  Medicines ({medicines.length})
                </p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setMedicines((prev) => [...prev, { ...EMPTY_MED }])}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Medicine
                </Button>
              </div>

              {medicines.map((med, idx) => (
                <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#0D9488]">Medicine #{idx + 1}</span>
                    {medicines.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setMedicines((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-xs text-[#DC2626] hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <Input
                      placeholder="Medicine name & strength"
                      value={med.name}
                      onChange={(e) => updateMed(idx, 'name', e.target.value)}
                      required
                    />
                    <Input
                      placeholder="Dosage (e.g. 1 Tablet)"
                      value={med.dosage}
                      onChange={(e) => updateMed(idx, 'dosage', e.target.value)}
                    />
                    <Input
                      placeholder="Frequency (e.g. Twice daily)"
                      value={med.frequency}
                      onChange={(e) => updateMed(idx, 'frequency', e.target.value)}
                    />
                    <Input
                      placeholder="Duration (e.g. 14 Days)"
                      value={med.duration}
                      onChange={(e) => updateMed(idx, 'duration', e.target.value)}
                    />
                  </div>
                  <Input
                    placeholder="Special instructions (e.g. After food)"
                    value={med.instructions}
                    onChange={(e) => updateMed(idx, 'instructions', e.target.value)}
                  />
                </div>
              ))}
            </div>

            <FormField label="Additional Advice">
              <Textarea rows={2} value={advice} onChange={(e) => setAdvice(e.target.value)} />
            </FormField>

            <div className="flex justify-end">
              <Button type="submit">
                <Save className="h-4 w-4" />
                Issue Digital Prescription
              </Button>
            </div>
          </form>
        </Card>

        {/* Live Print-Friendly Preview */}
        <Card className="print-container">
          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
              <Logo showTagline />
              <div className="text-right text-xs">
                <p className="font-bold text-[#16324F]">{doctor.name}</p>
                <p className="text-[#64748B]">{doctor.qualification}</p>
                <p className="font-semibold text-[#0D9488]">{doctor.department}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 text-xs sm:grid-cols-4">
              <div>
                <p className="text-[#64748B]">Patient</p>
                <p className="font-bold text-[#16324F]">{patient?.name}</p>
              </div>
              <div>
                <p className="text-[#64748B]">Age / Gender</p>
                <p className="font-semibold">
                  {patient?.age}y / {patient?.gender}
                </p>
              </div>
              <div>
                <p className="text-[#64748B]">Date</p>
                <p className="font-semibold">{formatDate(TODAY_ISO)}</p>
              </div>
              <div>
                <p className="text-[#64748B]">Next Visit</p>
                <p className="font-semibold text-[#0D9488]">
                  {nextVisitDate ? formatDate(nextVisitDate) : 'As advised'}
                </p>
              </div>
            </div>

            <div>
              <p className="text-[11px] font-bold uppercase text-[#64748B]">Diagnosis</p>
              <p className="text-sm font-semibold text-[#16324F]">{diagnosis || '—'}</p>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="min-w-full divide-y divide-slate-200 text-xs">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-3 py-2 text-left font-semibold text-[#64748B]">Rx Medicine</th>
                    <th className="px-3 py-2 text-left font-semibold text-[#64748B]">Dose</th>
                    <th className="px-3 py-2 text-left font-semibold text-[#64748B]">Frequency</th>
                    <th className="px-3 py-2 text-left font-semibold text-[#64748B]">Duration</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {medicines.map((m, i) => (
                    <tr key={i}>
                      <td className="px-3 py-2 font-semibold text-[#16324F]">
                        {m.name || '—'}
                        {m.instructions && (
                          <p className="text-[11px] font-normal text-[#64748B]">{m.instructions}</p>
                        )}
                      </td>
                      <td className="px-3 py-2">{m.dosage}</td>
                      <td className="px-3 py-2">{m.frequency}</td>
                      <td className="px-3 py-2">{m.duration}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {advice && (
              <div className="rounded-xl bg-teal-50/60 border border-teal-200 p-3 text-xs">
                <p className="font-bold text-[#16324F]">Advice</p>
                <p className="mt-1 text-[#1E293B]">{advice}</p>
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
