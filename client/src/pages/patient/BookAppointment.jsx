import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { CheckCircle2, ArrowLeft, ArrowRight, CalendarCheck2, Stethoscope } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAppData } from '../../context/AppDataContext';
import { TODAY_ISO } from '../../mocks/mockDb';
import { generateDoctorSlots } from '../../services/doctorService';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { StatusBadge } from '../../components/common/StatusBadge';
import { DateSelector, FormField, Textarea, TimeSlotSelector } from '../../components/forms/FormControls';

const STEP_TITLES = [
  '1. Speciality',
  '2. Doctor',
  '3. Date',
  '4. View Slots',
  '5. Choose Slot',
  '6. Review',
  '7. Confirmed',
];

export function BookAppointment() {
  const [searchParams] = useSearchParams();
  const preselectedDoctorId = searchParams.get('doctorId');

  const { user } = useAuth();
  const { departments, doctors, appointments, bookAppointment } = useAppData();

  const activeDoctors = doctors.filter((d) => d.status === 'Active');
  const preselectedDoc = activeDoctors.find((d) => d.id === preselectedDoctorId);

  const [step, setStep] = useState(preselectedDoc ? 3 : 1);
  const [speciality, setSpeciality] = useState(preselectedDoc?.speciality || '');
  const [doctorId, setDoctorId] = useState(preselectedDoc?.id || '');
  const [date, setDate] = useState(TODAY_ISO);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [reason, setReason] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState(null);
  const [validationError, setValidationError] = useState('');

  const selectedDoctor = activeDoctors.find((d) => d.id === doctorId);

  const doctorsForSpeciality = useMemo(
    () => activeDoctors.filter((d) => !speciality || d.speciality === speciality),
    [activeDoctors, speciality]
  );

  const slots = useMemo(
    () => (selectedDoctor ? generateDoctorSlots(selectedDoctor, date, appointments) : []),
    [selectedDoctor, date, appointments]
  );

  const handleNext = () => {
    setValidationError('');
    if (step === 1 && !speciality) {
      setValidationError('Please select a medical speciality to continue.');
      return;
    }
    if (step === 2 && !doctorId) {
      setValidationError('Please choose a doctor.');
      return;
    }
    if (step === 3) {
      if (!date || date < TODAY_ISO) {
        setValidationError('Please select today or a future date.');
        return;
      }
    }
    if (step === 4) {
      if (!slots.some((s) => s.available)) {
        setValidationError('No available slots on this date. Please select a different date.');
        return;
      }
    }
    if (step === 5 && !selectedSlot) {
      setValidationError('Please select an available time slot.');
      return;
    }
    setStep((s) => Math.min(7, s + 1));
  };

  const handleConfirm = async () => {
    setValidationError('');
    if (!selectedDoctor || !selectedSlot) return;
    try {
      const created = await bookAppointment({
        patientId: user?.entityId || 'PAT-1001',
        patientName: user?.name || 'Aarav Sharma',
        doctor: selectedDoctor,
        date,
        slot: selectedSlot,
        reason: reason.trim() || 'OPD Consultation',
      });
      setConfirmedBooking(created);
      setStep(7);
    } catch (err) {
      setValidationError(err.message);
      toast.error(err.message);
    }
  };

  const resetFlow = () => {
    setStep(1);
    setSpeciality('');
    setDoctorId('');
    setDate(TODAY_ISO);
    setSelectedSlot(null);
    setReason('');
    setConfirmedBooking(null);
    setValidationError('');
  };

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'Patient Portal', to: '/patient' }, { label: 'Book Appointment' }]} />

      {/* 7-Step Progress Indicator */}
      <Card padding="p-4">
        <div className="flex flex-wrap gap-2">
          {STEP_TITLES.map((label, idx) => {
            const stepNum = idx + 1;
            const active = step === stepNum;
            const done = step > stepNum;
            return (
              <div
                key={label}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                  active
                    ? 'bg-[#0D9488] text-white'
                    : done
                      ? 'bg-teal-50 text-[#0D9488]'
                      : 'bg-slate-100 text-[#64748B]'
                }`}
              >
                <span>{label}</span>
              </div>
            );
          })}
        </div>
      </Card>

      <Card>
        {validationError && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-[#DC2626]">
            {validationError}
          </div>
        )}

        {/* Step 1: Select Speciality */}
        {step === 1 && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-[#16324F]">Step 1: Select Speciality</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {departments
                .filter((d) => d.status === 'Active')
                .map((dep) => {
                  const selected = speciality === dep.name;
                  return (
                    <button
                      key={dep.id}
                      type="button"
                      onClick={() => {
                        setSpeciality(dep.name);
                        setDoctorId('');
                        setSelectedSlot(null);
                      }}
                      className={`rounded-xl border p-4 text-left transition-all cursor-pointer ${
                        selected
                          ? 'border-[#0D9488] bg-teal-50/70 ring-2 ring-[#0D9488]/20'
                          : 'border-slate-200 hover:border-[#0D9488]'
                      }`}
                    >
                      <p className="font-bold text-[#16324F]">{dep.name}</p>
                      <p className="mt-1 text-xs text-[#64748B]">Lead: {dep.head}</p>
                      <p className="mt-0.5 text-[11px] text-[#0D9488]">{dep.floor}</p>
                    </button>
                  );
                })}
            </div>
          </div>
        )}

        {/* Step 2: Select Doctor */}
        {step === 2 && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-[#16324F]">
              Step 2: Select Doctor ({speciality})
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {doctorsForSpeciality.map((doc) => {
                const selected = doctorId === doc.id;
                return (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => {
                      setDoctorId(doc.id);
                      setSelectedSlot(null);
                    }}
                    className={`flex items-start justify-between rounded-xl border p-4 text-left transition-all cursor-pointer ${
                      selected
                        ? 'border-[#0D9488] bg-teal-50/70 ring-2 ring-[#0D9488]/20'
                        : 'border-slate-200 hover:border-[#0D9488]'
                    }`}
                  >
                    <div>
                      <p className="font-bold text-[#16324F]">{doc.name}</p>
                      <p className="text-xs text-[#64748B]">{doc.qualification}</p>
                      <p className="mt-1.5 text-xs font-medium text-[#0D9488]">
                        {doc.experience} yrs exp • {doc.availability.workingDays.join(', ')}
                      </p>
                    </div>
                    <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-[#16324F]">
                      {formatCurrency(doc.fee)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 3: Select Appointment Date */}
        {step === 3 && (
          <div className="space-y-4 max-w-md">
            <h2 className="text-lg font-bold text-[#16324F]">Step 3: Select Appointment Date</h2>
            <p className="text-xs text-[#64748B]">
              Booking with <strong>{selectedDoctor?.name}</strong> ({selectedDoctor?.speciality}).
              Past dates are disabled.
            </p>
            <FormField
              label="Appointment Date"
              hint={`Working days: ${selectedDoctor?.availability.workingDays.join(', ')}`}
              required
            >
              <DateSelector
                value={date}
                min={TODAY_ISO}
                onChange={(val) => {
                  setDate(val);
                  setSelectedSlot(null);
                }}
              />
            </FormField>
          </div>
        )}

        {/* Step 4: Display Available Time Slots */}
        {step === 4 && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-[#16324F]">
              Step 4: Available Time Slots for {formatDate(date)}
            </h2>
            <p className="text-xs text-[#64748B]">
              Review available and unavailable (strikethrough) slots below. Click Next to choose your slot.
            </p>
            <div className="flex flex-wrap gap-2">
              {slots.length ? (
                slots.map((slot) => (
                  <span
                    key={slot.key}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                      slot.available
                        ? 'border-teal-200 bg-teal-50 text-[#0D9488]'
                        : 'border-slate-200 bg-slate-100 text-slate-400 line-through'
                    }`}
                  >
                    {slot.label}
                  </span>
                ))
              ) : (
                <p className="text-sm text-[#DC2626]">
                  Doctor does not have OPD hours on {formatDate(date)}. Go back and pick another date.
                </p>
              )}
            </div>
          </div>
        )}

        {/* Step 5: Select a Time Slot */}
        {step === 5 && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-[#16324F]">
              Step 5: Choose Your Preferred Time Slot
            </h2>
            <TimeSlotSelector
              slots={slots}
              selectedKey={selectedSlot?.key}
              onSelect={(slot) => {
                setSelectedSlot(slot);
                setValidationError('');
              }}
            />
            <FormField label="Reason for Visit (Optional)">
              <Textarea
                rows={2}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Briefly describe symptoms or follow-up purpose..."
              />
            </FormField>
          </div>
        )}

        {/* Step 6: Review Appointment Details */}
        {step === 6 && selectedDoctor && selectedSlot && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-[#16324F]">Step 6: Review Appointment Details</h2>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 space-y-3 text-sm">
              <div className="flex items-center gap-3 border-b border-slate-200 pb-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0D9488] text-white">
                  <Stethoscope className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-bold text-[#16324F]">{selectedDoctor.name}</p>
                  <p className="text-xs text-[#64748B]">{selectedDoctor.speciality}</p>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-[#64748B]">Patient</p>
                  <p className="font-semibold">{user?.name || 'Aarav Sharma'}</p>
                </div>
                <div>
                  <p className="text-xs text-[#64748B]">Consultation Fee</p>
                  <p className="font-semibold">{formatCurrency(selectedDoctor.fee)}</p>
                </div>
                <div>
                  <p className="text-xs text-[#64748B]">Appointment Date</p>
                  <p className="font-semibold">{formatDate(date)}</p>
                </div>
                <div>
                  <p className="text-xs text-[#64748B]">Time Slot</p>
                  <p className="font-semibold text-[#0D9488]">{selectedSlot.label}</p>
                </div>
                <div className="sm:col-span-2">
                  <p className="text-xs text-[#64748B]">Reason</p>
                  <p className="font-medium">{reason || 'OPD Consultation'}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step 7: Confirmation */}
        {step === 7 && confirmedBooking && (
          <div className="py-4 text-center max-w-lg mx-auto space-y-4">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-50 text-[#16A34A]">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <h2 className="text-2xl font-bold text-[#16324F]">Appointment Confirmed!</h2>
            <p className="text-xs text-[#64748B]">
              Your digital OPD token has been generated in the demo state and synchronized with the Doctor Portal.
            </p>

            <div className="rounded-2xl border border-teal-200 bg-teal-50/60 p-5 text-left space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase text-[#64748B]">Token Number</span>
                <span className="rounded-lg bg-[#0D9488] px-3 py-1 text-base font-extrabold text-white">
                  {confirmedBooking.tokenNumber}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs pt-2 border-t border-teal-200/70">
                <div>
                  <p className="text-[#64748B]">Doctor</p>
                  <p className="font-bold text-[#16324F]">{confirmedBooking.doctorName}</p>
                </div>
                <div>
                  <p className="text-[#64748B]">Status</p>
                  <StatusBadge status={confirmedBooking.status} />
                </div>
                <div>
                  <p className="text-[#64748B]">Date</p>
                  <p className="font-semibold text-[#1E293B]">{formatDate(confirmedBooking.date)}</p>
                </div>
                <div>
                  <p className="text-[#64748B]">Time</p>
                  <p className="font-semibold text-[#1E293B]">{confirmedBooking.time}</p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link to="/patient/queue">
                <Button>Track Live Queue</Button>
              </Link>
              <Link to="/patient/appointments">
                <Button variant="outline">View My Appointments</Button>
              </Link>
              <Button variant="ghost" onClick={resetFlow}>
                Book Another
              </Button>
            </div>
          </div>
        )}

        {/* Navigation Footer */}
        {step < 7 && (
          <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
            <Button
              variant="outline"
              disabled={step === 1}
              onClick={() => {
                setValidationError('');
                setStep((s) => Math.max(1, s - 1));
              }}
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>

            {step < 6 ? (
              <Button onClick={handleNext}>
                Next Step
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button onClick={handleConfirm}>
                <CalendarCheck2 className="h-4 w-4" />
                Confirm Booking
              </Button>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}
