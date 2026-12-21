import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Clock, Star, Award, IndianRupee } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { TODAY_ISO } from '../../mocks/mockDb';
import { generateDoctorSlots } from '../../services/doctorService';
import { formatCurrency, getInitials } from '../../utils/formatters';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { SearchInput } from '../../components/common/SearchInput';
import { Select } from '../../components/forms/FormControls';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { EmptyState } from '../../components/common/EmptyState';

export function FindDoctors() {
  const { doctors, departments, appointments } = useAppData();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [speciality, setSpeciality] = useState('All');
  const [availabilityFilter, setAvailabilityFilter] = useState('All');
  const [selectedDoctor, setSelectedDoctor] = useState(null);

  const activeDoctors = doctors.filter((d) => d.status === 'Active');

  const filteredDoctors = useMemo(() => {
    return activeDoctors.filter((doc) => {
      const matchesQuery =
        doc.name.toLowerCase().includes(query.toLowerCase()) ||
        doc.speciality.toLowerCase().includes(query.toLowerCase()) ||
        doc.qualification.toLowerCase().includes(query.toLowerCase());
      const matchesSpec = speciality === 'All' || doc.speciality === speciality;
      const matchesAvail =
        availabilityFilter === 'All' ||
        (availabilityFilter === 'Available Today' && doc.availableToday);
      return matchesQuery && matchesSpec && matchesAvail;
    });
  }, [activeDoctors, query, speciality, availabilityFilter]);

  const modalSlots = useMemo(() => {
    if (!selectedDoctor) return [];
    return generateDoctorSlots(selectedDoctor, TODAY_ISO, appointments);
  }, [selectedDoctor, appointments]);

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'Patient Portal', to: '/patient' }, { label: 'Find Doctors' }]} />

      <Card>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <div className="md:col-span-2">
            <SearchInput
              value={query}
              onChange={setQuery}
              placeholder="Search doctors by name, qualification, or speciality..."
            />
          </div>
          <Select value={speciality} onChange={(e) => setSpeciality(e.target.value)}>
            <option value="All">All Specialities</option>
            {departments.map((dep) => (
              <option key={dep.id} value={dep.name}>
                {dep.name}
              </option>
            ))}
          </Select>
          <Select value={availabilityFilter} onChange={(e) => setAvailabilityFilter(e.target.value)}>
            <option value="All">Any Availability</option>
            <option value="Available Today">Available Today</option>
          </Select>
        </div>
      </Card>

      {!filteredDoctors.length ? (
        <EmptyState
          title="No doctors match your filters"
          description="Try clearing your search or switching to All Specialities."
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredDoctors.map((doc) => (
            <Card key={doc.id} className="flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#16324F] text-sm font-bold text-white">
                      {getInitials(doc.name)}
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-[#16324F]">{doc.name}</h3>
                      <p className="text-xs font-semibold text-[#0D9488]">{doc.speciality}</p>
                    </div>
                  </div>
                  <StatusBadge status={doc.availableToday ? 'Available' : 'Scheduled'} />
                </div>

                <p className="mt-3 text-xs text-[#64748B] line-clamp-2">{doc.qualification}</p>

                <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center text-xs">
                  <div>
                    <p className="text-[#64748B]">Experience</p>
                    <p className="font-bold text-[#16324F]">{doc.experience} yrs</p>
                  </div>
                  <div>
                    <p className="text-[#64748B]">Fee</p>
                    <p className="font-bold text-[#16324F]">{formatCurrency(doc.fee)}</p>
                  </div>
                  <div>
                    <p className="text-[#64748B]">Rating</p>
                    <p className="inline-flex items-center gap-1 font-bold text-[#16324F]">
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                      {doc.rating}
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-1">
                  {doc.availability.workingDays.map((day) => (
                    <span
                      key={day}
                      className="rounded-md bg-teal-50 px-2 py-0.5 text-[11px] font-medium text-[#0D9488]"
                    >
                      {day}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2 border-t border-slate-100 pt-3">
                <Button variant="outline" size="sm" className="flex-1" onClick={() => setSelectedDoctor(doc)}>
                  View Profile
                </Button>
                <Button
                  size="sm"
                  className="flex-1"
                  onClick={() => navigate(`/patient/book?doctorId=${doc.id}`)}
                >
                  Book Slot
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Doctor Details Modal */}
      <Modal
        open={Boolean(selectedDoctor)}
        onClose={() => setSelectedDoctor(null)}
        title={selectedDoctor?.name || ''}
        subtitle={selectedDoctor ? `${selectedDoctor.speciality} • ${selectedDoctor.qualification}` : ''}
        size="lg"
        footer={
          selectedDoctor && (
            <>
              <Button variant="outline" onClick={() => setSelectedDoctor(null)}>
                Close
              </Button>
              <Button
                onClick={() => {
                  const id = selectedDoctor.id;
                  setSelectedDoctor(null);
                  navigate(`/patient/book?doctorId=${id}`);
                }}
              >
                Book Appointment
              </Button>
            </>
          )
        }
      >
        {selectedDoctor && (
          <div className="space-y-4">
            <p className="text-sm text-[#1E293B] leading-relaxed">{selectedDoctor.bio}</p>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
              <div className="flex items-center gap-2 rounded-xl bg-slate-50 p-3">
                <Award className="h-4 w-4 text-[#0D9488]" />
                <div>
                  <p className="text-[#64748B]">Experience</p>
                  <p className="font-bold text-[#16324F]">{selectedDoctor.experience} Years</p>
                </div>
              </div>
              <div className="flex items-center gap-2 rounded-xl bg-slate-50 p-3">
                <IndianRupee className="h-4 w-4 text-[#0D9488]" />
                <div>
                  <p className="text-[#64748B]">Consultation Fee</p>
                  <p className="font-bold text-[#16324F]">{formatCurrency(selectedDoctor.fee)}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 rounded-xl bg-slate-50 p-3">
                <Calendar className="h-4 w-4 text-[#0D9488]" />
                <div>
                  <p className="text-[#64748B]">OPD Hours</p>
                  <p className="font-bold text-[#16324F]">
                    {selectedDoctor.availability.startTime} - {selectedDoctor.availability.endTime}
                  </p>
                </div>
              </div>
            </div>

            <div>
              <h4 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                <Clock className="h-3.5 w-3.5 text-[#0D9488]" />
                Today&apos;s Sample Time Slots ({TODAY_ISO})
              </h4>
              <div className="flex flex-wrap gap-2">
                {modalSlots.length ? (
                  modalSlots.slice(0, 12).map((slot) => (
                    <span
                      key={slot.key}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-medium ${
                        slot.available
                          ? 'border-teal-200 bg-teal-50 text-[#0D9488]'
                          : 'border-slate-200 bg-slate-100 text-slate-400 line-through'
                      }`}
                    >
                      {slot.label}
                    </span>
                  ))
                ) : (
                  <p className="text-xs text-[#64748B]">Doctor is unavailable today.</p>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
