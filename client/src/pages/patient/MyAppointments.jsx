import { useMemo, useState } from 'react';
import { Calendar, Eye, RefreshCw, XCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAppData } from '../../context/AppDataContext';
import { TODAY_ISO } from '../../mocks/mockDb';
import { generateDoctorSlots } from '../../services/doctorService';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Card } from '../../components/common/Card';
import { Tabs } from '../../components/common/Tabs';
import { SearchInput } from '../../components/common/SearchInput';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Button } from '../../components/common/Button';
import { DataTable } from '../../components/tables/DataTable';
import { ConfirmDialog, Modal } from '../../components/common/Modal';
import { DateSelector, FormField, TimeSlotSelector } from '../../components/forms/FormControls';

export function MyAppointments() {
  const { user } = useAuth();
  const { appointments, doctors, updateAppointmentStatus, rescheduleAppointment } = useAppData();
  const patientId = user?.entityId || 'PAT-1001';

  const [tab, setTab] = useState('upcoming');
  const [query, setQuery] = useState('');
  const [detailApt, setDetailApt] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [newDate, setNewDate] = useState(TODAY_ISO);
  const [newSlot, setNewSlot] = useState(null);

  const myAppointments = useMemo(
    () => appointments.filter((a) => a.patientId === patientId),
    [appointments, patientId]
  );

  const counts = useMemo(
    () => ({
      upcoming: myAppointments.filter((a) => a.status === 'Confirmed' || a.status === 'Pending').length,
      completed: myAppointments.filter((a) => a.status === 'Completed').length,
      cancelled: myAppointments.filter((a) => a.status === 'Cancelled' || a.status === 'Rejected').length,
    }),
    [myAppointments]
  );

  const filtered = useMemo(() => {
    return myAppointments.filter((apt) => {
      const inTab =
        (tab === 'upcoming' && (apt.status === 'Confirmed' || apt.status === 'Pending')) ||
        (tab === 'completed' && apt.status === 'Completed') ||
        (tab === 'cancelled' && (apt.status === 'Cancelled' || apt.status === 'Rejected'));
      const matchesQuery =
        apt.doctorName.toLowerCase().includes(query.toLowerCase()) ||
        apt.department.toLowerCase().includes(query.toLowerCase()) ||
        apt.tokenNumber.toLowerCase().includes(query.toLowerCase());
      return inTab && matchesQuery;
    });
  }, [myAppointments, tab, query]);

  const rescheduleDoctor = rescheduleTarget
    ? doctors.find((d) => d.id === rescheduleTarget.doctorId)
    : null;

  const rescheduleSlots = useMemo(() => {
    if (!rescheduleDoctor) return [];
    return generateDoctorSlots(rescheduleDoctor, newDate, appointments);
  }, [rescheduleDoctor, newDate, appointments]);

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
      key: 'doctorName',
      label: 'Doctor & Dept',
      sortable: true,
      render: (row) => (
        <div>
          <p className="font-semibold text-[#16324F]">{row.doctorName}</p>
          <p className="text-xs text-[#64748B]">{row.department}</p>
        </div>
      ),
    },
    {
      key: 'date',
      label: 'Date & Time',
      sortable: true,
      render: (row) => (
        <div>
          <p className="font-medium text-[#1E293B]">{formatDate(row.date)}</p>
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
        <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
          <Button variant="ghost" size="sm" onClick={() => setDetailApt(row)}>
            <Eye className="h-3.5 w-3.5" />
            Details
          </Button>
          {(row.status === 'Confirmed' || row.status === 'Pending') && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setRescheduleTarget(row);
                  setNewDate(row.date >= TODAY_ISO ? row.date : TODAY_ISO);
                  setNewSlot(null);
                }}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Reschedule
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="text-[#DC2626] hover:bg-red-50"
                onClick={() => setCancelTarget(row)}
              >
                <XCircle className="h-3.5 w-3.5" />
                Cancel
              </Button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'Patient Portal', to: '/patient' }, { label: 'My Appointments' }]} />

      <Card className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Tabs
            activeTab={tab}
            onChange={setTab}
            tabs={[
              { id: 'upcoming', label: 'Upcoming', count: counts.upcoming },
              { id: 'completed', label: 'Completed', count: counts.completed },
              { id: 'cancelled', label: 'Cancelled', count: counts.cancelled },
            ]}
          />
          <div className="w-full sm:w-72">
            <SearchInput
              value={query}
              onChange={setQuery}
              placeholder="Search doctor, dept, token..."
            />
          </div>
        </div>

        <DataTable
          columns={columns}
          data={filtered}
          emptyTitle={`No ${tab} appointments`}
          emptyDescription="Book an appointment or switch tabs to view other visits."
        />
      </Card>

      {/* Appointment Details Modal */}
      <Modal
        open={Boolean(detailApt)}
        onClose={() => setDetailApt(null)}
        title={`Appointment ${detailApt?.id || ''}`}
        subtitle={`Token ${detailApt?.tokenNumber || ''}`}
      >
        {detailApt && (
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3">
              <div>
                <p className="font-bold text-[#16324F]">{detailApt.doctorName}</p>
                <p className="text-xs text-[#64748B]">{detailApt.department}</p>
              </div>
              <StatusBadge status={detailApt.status} />
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <p className="text-[#64748B]">Date</p>
                <p className="font-semibold">{formatDate(detailApt.date)}</p>
              </div>
              <div>
                <p className="text-[#64748B]">Time Slot</p>
                <p className="font-semibold">{detailApt.time}</p>
              </div>
              <div>
                <p className="text-[#64748B]">Queue State</p>
                <p className="font-semibold">{detailApt.queueStatus}</p>
              </div>
              <div>
                <p className="text-[#64748B]">Consultation Fee</p>
                <p className="font-semibold">{formatCurrency(detailApt.fee)}</p>
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 p-3 text-xs">
              <p className="text-[#64748B]">Visit Reason</p>
              <p className="mt-0.5 font-medium text-[#1E293B]">{detailApt.reason}</p>
            </div>
          </div>
        )}
      </Modal>

      {/* Reschedule Modal */}
      <Modal
        open={Boolean(rescheduleTarget)}
        onClose={() => setRescheduleTarget(null)}
        title="Reschedule Appointment"
        subtitle={rescheduleTarget ? `${rescheduleTarget.doctorName} (${rescheduleTarget.tokenNumber})` : ''}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setRescheduleTarget(null)}>
              Close
            </Button>
            <Button
              disabled={!newSlot}
              onClick={() => {
                rescheduleAppointment(rescheduleTarget.id, newDate, newSlot);
                setRescheduleTarget(null);
              }}
            >
              <Calendar className="h-4 w-4" />
              Save New Slot
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <FormField label="Select New Date" required>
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
            <TimeSlotSelector
              slots={rescheduleSlots}
              selectedKey={newSlot?.key}
              onSelect={setNewSlot}
            />
          </FormField>
        </div>
      </Modal>

      {/* Cancel Confirm */}
      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={() => updateAppointmentStatus(cancelTarget.id, 'Cancelled')}
        title="Cancel Appointment"
        message={`Are you sure you want to cancel token ${cancelTarget?.tokenNumber} with ${cancelTarget?.doctorName}?`}
        confirmLabel="Yes, Cancel Appointment"
      />
    </div>
  );
}
