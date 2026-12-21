import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useSearchParams } from 'react-router-dom';
import { Save } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAppData } from '../../context/AppDataContext';
import { consultationSchema } from '../../validations/schemas';
import { TODAY_ISO } from '../../mocks/mockDb';
import { formatDate } from '../../utils/formatters';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Card, CardHeader } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { FormField, Input, Select, Textarea } from '../../components/forms/FormControls';

export function DigitalConsultation() {
  const [searchParams] = useSearchParams();
  const initialPatientId = searchParams.get('patientId') || 'PAT-1001';

  const { user } = useAuth();
  const { patients, doctors, consultations, saveConsultation } = useAppData();
  const doctor = doctors.find((d) => d.id === (user?.entityId || 'DOC-201')) || doctors[0];

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(consultationSchema),
    defaultValues: {
      patientId: initialPatientId,
      chiefComplaint: '',
      symptoms: '',
      observations: '',
      diagnosis: '',
      instructions: '',
      remarks: '',
      followUpDate: '',
    },
  });

  const onSubmit = (values) => {
    saveConsultation({
      ...values,
      doctorId: doctor.id,
      doctorName: doctor.name,
      department: doctor.department,
    });
    reset({
      patientId: values.patientId,
      chiefComplaint: '',
      symptoms: '',
      observations: '',
      diagnosis: '',
      instructions: '',
      remarks: '',
      followUpDate: '',
    });
  };

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[{ label: 'Doctor Portal', to: '/doctor' }, { label: 'Digital Consultation' }]}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Digital Clinical Consultation Note"
            subtitle="Structured paperless encounter record"
          />
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Select Patient" error={errors.patientId?.message} required>
                <Select {...register('patientId')}>
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.id})
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField label="Recommended Follow-up Date" error={errors.followUpDate?.message}>
                <Input type="date" min={TODAY_ISO} {...register('followUpDate')} />
              </FormField>
            </div>

            <FormField label="Chief Complaint" error={errors.chiefComplaint?.message} required>
              <Input
                placeholder="e.g. Intermittent chest tightness on exertion for 2 days"
                {...register('chiefComplaint')}
              />
            </FormField>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Symptoms" error={errors.symptoms?.message} required>
                <Textarea rows={3} placeholder="Presenting symptoms & duration..." {...register('symptoms')} />
              </FormField>
              <FormField label="Clinical Observations & Vitals" error={errors.observations?.message} required>
                <Textarea
                  rows={3}
                  placeholder="BP, Pulse, SpO2, physical exam findings..."
                  {...register('observations')}
                />
              </FormField>
            </div>

            <FormField label="Diagnosis Notes" error={errors.diagnosis?.message} required>
              <Input placeholder="Primary & differential clinical impression" {...register('diagnosis')} />
            </FormField>

            <FormField label="Treatment Instructions" error={errors.instructions?.message} required>
              <Textarea
                rows={2}
                placeholder="Lifestyle, diet, medication adherence guidance..."
                {...register('instructions')}
              />
            </FormField>

            <FormField label="Doctor Remarks (Optional)" error={errors.remarks?.message}>
              <Input placeholder="Internal clinical remarks or lab review note" {...register('remarks')} />
            </FormField>

            <div className="flex justify-end">
              <Button type="submit">
                <Save className="h-4 w-4" />
                Save Consultation Note
              </Button>
            </div>
          </form>
        </Card>

        <Card>
          <CardHeader title="Recent Consultations" subtitle="Saved in session state" />
          <div className="space-y-3">
            {consultations.slice(0, 5).map((c) => (
              <div key={c.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs space-y-1">
                <div className="flex justify-between font-bold text-[#16324F]">
                  <span>{c.patientName}</span>
                  <span className="text-[#0D9488]">{formatDate(c.date)}</span>
                </div>
                <p className="font-semibold text-[#1E293B]">{c.diagnosis}</p>
                <p className="text-[#64748B] line-clamp-2">{c.chiefComplaint}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
