import { useMemo, useState } from 'react';
import { useAppData } from '../../context/AppDataContext';
import { formatDate } from '../../utils/formatters';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Card } from '../../components/common/Card';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Button } from '../../components/common/Button';
import { DataTable } from '../../components/tables/DataTable';
import { Input, Select } from '../../components/forms/FormControls';

export function AppointmentMonitoring() {
  const { appointments, doctors } = useAppData();
  const [dateFilter, setDateFilter] = useState('');
  const [doctorFilter, setDoctorFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const filtered = useMemo(() => {
    return appointments.filter((a) => {
      const matchDate = !dateFilter || a.date === dateFilter;
      const matchDoc = doctorFilter === 'All' || a.doctorId === doctorFilter;
      const matchStatus = statusFilter === 'All' || a.status === statusFilter;
      return matchDate && matchDoc && matchStatus;
    });
  }, [appointments, dateFilter, doctorFilter, statusFilter]);

  const columns = [
    {
      key: 'tokenNumber',
      label: 'Token',
      sortable: true,
      render: (row) => (
        <span className="rounded bg-teal-50 px-2 py-0.5 text-xs font-bold text-[#0D9488]">
          {row.tokenNumber}
        </span>
      ),
    },
    { key: 'patientName', label: 'Patient', sortable: true },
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
      label: 'Schedule',
      sortable: true,
      render: (row) => `${formatDate(row.date)} • ${row.time}`,
    },
    {
      key: 'status',
      label: 'Booking Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'queueStatus',
      label: 'Queue Status',
      render: (row) => <StatusBadge status={row.queueStatus} />,
    },
  ];

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[{ label: 'Hospital Admin', to: '/admin' }, { label: 'Appointment Monitoring' }]}
      />

      <Card className="space-y-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <Input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            aria-label="Filter by date"
          />
          <Select value={doctorFilter} onChange={(e) => setDoctorFilter(e.target.value)}>
            <option value="All">All Doctors</option>
            {doctors.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </Select>
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="All">All Statuses</option>
            <option value="Confirmed">Confirmed</option>
            <option value="Pending">Pending</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
            <option value="Rejected">Rejected</option>
          </Select>
          <Button
            variant="outline"
            onClick={() => {
              setDateFilter('');
              setDoctorFilter('All');
              setStatusFilter('All');
            }}
          >
            Reset Filters
          </Button>
        </div>

        <DataTable columns={columns} data={filtered} />
      </Card>
    </div>
  );
}
