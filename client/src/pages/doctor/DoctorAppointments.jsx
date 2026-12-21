import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Eye, RefreshCw, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAppData } from '../../context/AppDataContext';
import { TODAY_ISO } from '../../mocks/mockDb';
import { generateDoctorSlots } from '../../services/doctorService';
import { formatDate } from '../../utils/formatters';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Card } from '../../components/common/Card';
import { SearchInput } from '../../components/common/SearchInput';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Button } from '../../components/common/Button';
import { DataTable } from '../../components/tables/DataTable';
import { Modal } from '../../components/common/Modal';
import { DateSelector, FormField, Select, TimeSlotSelector } from '../../components/forms/FormControls';

export function DoctorAppointments() {
  const { user } = useAuth();
  const {
    appointments,
    doctors,
    updateAppointmentStatus,
    rescheduleAppointment,
  } = useAppData();
  const navigate = useNavigate();

  const doctorId = user?.entityId || 'DOC-201';
  const doctor = doctors.find((d) => d.id === doctorId) || doctors[0];

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [newDate, setNewDate] = useState(TODAY_ISO);
  const [newSlot, setNewSlot] = useState(null);

  const myAppointments = useMemo(() => {
    return appointments
      .filter((a) => a.doctorId === doctorId)
      .filter((a) => {
        const matchesQ =
          a.patientName.toLowerCase().includes(query.toLowerCase()) ||
          a.patientId.toLowerCase().includes(query.toLowerCase()) ||
          a.tokenNumber.toLowerCase().includes(query.toLowerCase());
        const matchesStatus = statusFilter === 'All' || a.status === statusFilter;
        return matchesQ && matchesStatus;
      });
  }, [appointments, doctorId, query, statusFilter]);

  const slots = useMemo(
    () => generateDoctorSlots(doctor, newDate, appointments),
    [doctor, newDate, appointments]
  );

  const columns = [
    {
      key: 'tokenNumber',
      label: 'Token',
      sortable: true,
      render: (row) => (
        <span className="rounded-md bg-teal-50 px-2 py-1 text-xs font-bold text-[#0D9488]">
          {row.tokenNumber}
        </span>
      ),
    },
    {
      key: 'patientName',
      label: 'Patient',
      sortable: true,
      render: (row) => (
        <div>
          <p className="font-semibold text-[#16324F]">{row.patientName}</p>
          <p className="text-xs text-[#64748B]">{row.patientId}</p>
        </div>
      ),
    },
    {
      key: 'date',
      label: 'Date & Time',
      sortable: true,
      render: (row) => (
        <div>
          <p className="font-medium">{formatDate(row.date)}</p>
          <p className="text-xs text-[#64748B]">{row.time}</p>
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="flex flex-wrap items-center gap-1.5">
          {row.status === 'Pending' && (
            <>
              <Button
                size="sm"
                variant="success"
                onClick={() => updateAppointmentStatus(row.id, 'Confirmed')}
              >
                <Check className="h-3.5 w-3.5" />
                Accept
              </Button>
              <Button
                size="sm"
                variant="danger"
                onClick={() => updateAppointmentStatus(row.id, 'Rejected')}
              >
                <X className="h-3.5 w-3.5" />
                Reject
              </Button>
            </>
          )}
          {row.status !== 'Cancelled' && row.status !== 'Completed' && row.status !== 'Rejected' && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setRescheduleTarget(row);
                setNewDate(row.date >= TODAY_ISO ? row.date : TODAY_ISO);
                setNewSlot(null);
              }}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Reschedule
            </Button>
          )}
          <Button
            size="sm"
            variant="ghost"
            onClick={() => navigate(`/doctor/patients?patientId=${row.patientId}`)}
          >
            <Eye className="h-3.5 w-3.5" />
            Patient Details
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[{ label: 'Doctor Portal', to: '/doctor' }, { label: 'Appointment Management' }]}
      />

      <Card className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex-1 max-w-md">
            <SearchInput
              value={query}
              onChange={setQuery}
              placeholder="Search by patient name, ID, or token..."
            />
          </div>
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full sm:w-48"
          >
            <option value="All">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Confirmed">Confirmed</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
            <option value="Rejected">Rejected</option>
          </Select>
        </div>

        <DataTable columns={columns} data={myAppointments} />
      </Card>

      <Modal
        open={Boolean(rescheduleTarget)}
        onClose={() => setRescheduleTarget(null)}
        title="Reschedule Patient Appointment"
        subtitle={rescheduleTarget ? `${rescheduleTarget.patientName} (${rescheduleTarget.tokenNumber})` : ''}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setRescheduleTarget(null)}>
              Cancel
            </Button>
            <Button
              disabled={!newSlot}
              onClick={() => {
                rescheduleAppointment(rescheduleTarget.id, newDate, newSlot);
                setRescheduleTarget(null);
              }}
            >
              Confirm Reschedule
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <FormField label="New Date" required>
            <DateSelector
              value={newDate}
              min={TODAY_ISO}
              onChange={(d) => {
                setNewDate(d);
                setNewSlot(null);
              }}
            />
          </FormField>
          <FormField label="Available Slots" required>
            <TimeSlotSelector slots={slots} selectedKey={newSlot?.key} onSelect={setNewSlot} />
          </FormField>
        </div>
      </Modal>
    </div>
  );
}
