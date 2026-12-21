import { useMemo, useState } from 'react';
import { CalendarOff, Clock, Plus, Save, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAppData } from '../../context/AppDataContext';
import { TODAY_ISO } from '../../mocks/mockDb';
import { generateDoctorSlots } from '../../services/doctorService';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Card, CardHeader } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { FormField, Input, Select } from '../../components/forms/FormControls';

const ALL_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function AvailabilityManagement() {
  const { user } = useAuth();
  const { doctors, appointments, updateDoctorAvailability } = useAppData();
  const doctor = doctors.find((d) => d.id === (user?.entityId || 'DOC-201')) || doctors[0];

  const [workingDays, setWorkingDays] = useState(doctor.availability.workingDays || []);
  const [startTime, setStartTime] = useState(doctor.availability.startTime || '09:30');
  const [endTime, setEndTime] = useState(doctor.availability.endTime || '17:00');
  const [slotDuration, setSlotDuration] = useState(doctor.availability.slotDuration || 15);
  const [breakStart, setBreakStart] = useState(doctor.availability.breakStart || '13:00');
  const [breakEnd, setBreakEnd] = useState(doctor.availability.breakEnd || '14:00');
  const [unavailableDates, setUnavailableDates] = useState(
    doctor.availability.unavailableDates?.filter(Boolean) || []
  );
  const [blockedSlots, setBlockedSlots] = useState(doctor.availability.blockedSlots || []);

  const [newOffDate, setNewOffDate] = useState('');
  const [slotDate, setSlotDate] = useState(TODAY_ISO);

  const toggleDay = (day) => {
    setWorkingDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const addUnavailableDate = () => {
    if (!newOffDate || unavailableDates.includes(newOffDate)) return;
    setUnavailableDates((prev) => [...prev, newOffDate]);
    setNewOffDate('');
  };

  const previewDoctor = useMemo(
    () => ({
      ...doctor,
      availability: {
        workingDays,
        startTime,
        endTime,
        slotDuration: Number(slotDuration),
        breakStart,
        breakEnd,
        unavailableDates,
        blockedSlots,
      },
    }),
    [doctor, workingDays, startTime, endTime, slotDuration, breakStart, breakEnd, unavailableDates, blockedSlots]
  );

  const daySlots = useMemo(
    () => generateDoctorSlots(previewDoctor, slotDate, appointments),
    [previewDoctor, slotDate, appointments]
  );

  const toggleBlockSlot = (slotKey) => {
    setBlockedSlots((prev) =>
      prev.includes(slotKey) ? prev.filter((s) => s !== slotKey) : [...prev, slotKey]
    );
  };

  const handleSave = () => {
    updateDoctorAvailability(doctor.id, {
      workingDays,
      startTime,
      endTime,
      slotDuration: Number(slotDuration),
      breakStart,
      breakEnd,
      unavailableDates,
      blockedSlots,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Breadcrumbs
          items={[{ label: 'Doctor Portal', to: '/doctor' }, { label: 'Availability Management' }]}
        />
        <Button onClick={handleSave}>
          <Save className="h-4 w-4" />
          Save Schedule Changes
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="space-y-5">
          <CardHeader title="Weekly OPD Schedule" subtitle="Configure active consultation hours" />

          <div>
            <p className="mb-2 text-xs font-semibold text-[#16324F]">Working Days</p>
            <div className="flex flex-wrap gap-2">
              {ALL_DAYS.map((day) => {
                const active = workingDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(day)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'border-[#0D9488] bg-[#0D9488] text-white'
                        : 'border-slate-200 bg-white text-[#64748B] hover:border-[#0D9488]'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <FormField label="Start Time">
              <Input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
            </FormField>
            <FormField label="End Time">
              <Input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
            </FormField>
            <FormField label="Slot Duration">
              <Select value={slotDuration} onChange={(e) => setSlotDuration(Number(e.target.value))}>
                <option value={10}>10 mins</option>
                <option value={15}>15 mins</option>
                <option value={20}>20 mins</option>
                <option value={30}>30 mins</option>
              </Select>
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Break Start">
              <Input type="time" value={breakStart} onChange={(e) => setBreakStart(e.target.value)} />
            </FormField>
            <FormField label="Break End">
              <Input type="time" value={breakEnd} onChange={(e) => setBreakEnd(e.target.value)} />
            </FormField>
          </div>
        </Card>

        <Card className="space-y-4">
          <CardHeader
            title="Mark Unavailable Dates"
            subtitle="Leave days or conference absences"
            action={<CalendarOff className="h-5 w-5 text-[#F59E0B]" />}
          />
          <div className="flex gap-2">
            <Input
              type="date"
              value={newOffDate}
              min={TODAY_ISO}
              onChange={(e) => setNewOffDate(e.target.value)}
            />
            <Button variant="outline" onClick={addUnavailableDate}>
              <Plus className="h-4 w-4" />
              Add Date
            </Button>
          </div>

          <div className="space-y-2">
            {unavailableDates.length ? (
              unavailableDates.map((d) => (
                <div
                  key={d}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                >
                  <span className="font-semibold text-[#16324F]">{d}</span>
                  <button
                    type="button"
                    onClick={() => setUnavailableDates((prev) => prev.filter((item) => item !== d))}
                    className="text-[#DC2626] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                </div>
              ))
            ) : (
              <p className="text-xs text-[#64748B]">No unavailable dates marked.</p>
            )}
          </div>
        </Card>
      </div>

      {/* Block Particular Slots */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-[#16324F]">Block Particular Slots</h3>
            <p className="text-xs text-[#64748B]">
              Click any available slot below to block/unblock it for patient booking.
            </p>
          </div>
          <Input
            type="date"
            value={slotDate}
            min={TODAY_ISO}
            onChange={(e) => setSlotDate(e.target.value)}
            className="w-44"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {daySlots.length ? (
            daySlots.map((slot) => {
              const isBlocked = blockedSlots.includes(slot.key);
              return (
                <button
                  key={slot.key}
                  type="button"
                  disabled={slot.reason === 'Booked'}
                  onClick={() => toggleBlockSlot(slot.key)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    slot.reason === 'Booked'
                      ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400'
                      : isBlocked
                        ? 'cursor-pointer border-red-200 bg-red-50 text-[#DC2626]'
                        : 'cursor-pointer border-teal-200 bg-teal-50 text-[#0D9488]'
                  }`}
                >
                  <Clock className="h-3.5 w-3.5" />
                  {slot.label} {isBlocked ? '(Blocked)' : slot.reason === 'Booked' ? '(Booked)' : ''}
                </button>
              );
            })
          ) : (
            <p className="text-xs text-[#64748B]">No working slots on selected date.</p>
          )}
        </div>
      </Card>
    </div>
  );
}
