import { useMemo, useState } from 'react';
import { Eye, Power } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { formatDate } from '../../utils/formatters';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { SearchInput } from '../../components/common/SearchInput';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Select } from '../../components/forms/FormControls';
import { DataTable } from '../../components/tables/DataTable';
import { Modal } from '../../components/common/Modal';

export function PatientManagement() {
  const { patients, appointments, togglePatientStatus } = useAppData();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedPatient, setSelectedPatient] = useState(null);

  const filtered = useMemo(() => {
    return patients.filter((p) => {
      const matchesQ =
        p.name.toLowerCase().includes(query.toLowerCase()) ||
        p.id.toLowerCase().includes(query.toLowerCase()) ||
        p.phone.includes(query);
      const matchesStatus = statusFilter === 'All' || p.status === statusFilter;
      return matchesQ && matchesStatus;
    });
  }, [patients, query, statusFilter]);

  const patientHistory = selectedPatient
    ? appointments.filter((a) => a.patientId === selectedPatient.id)
    : [];

  const columns = [
    { key: 'id', label: 'Patient ID', sortable: true },
    {
      key: 'name',
      label: 'Patient',
      sortable: true,
      render: (row) => (
        <div>
          <p className="font-semibold text-[#16324F]">{row.name}</p>
          <p className="text-xs text-[#64748B]">
            {row.age} yrs • {row.gender} • {row.bloodGroup}
          </p>
        </div>
      ),
    },
    { key: 'phone', label: 'Contact' },
    {
      key: 'registeredAt',
      label: 'Registered',
      sortable: true,
      render: (row) => formatDate(row.registeredAt),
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
        <div className="flex items-center gap-1.5">
          <Button size="sm" variant="outline" onClick={() => setSelectedPatient(row)}>
            <Eye className="h-3.5 w-3.5" />
            Profile & History
          </Button>
          <Button size="sm" variant="ghost" onClick={() => togglePatientStatus(row.id)}>
            <Power className="h-3.5 w-3.5" />
            {row.status === 'Active' ? 'Deactivate' : 'Activate'}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[{ label: 'Hospital Admin', to: '/admin' }, { label: 'Patient Management' }]}
      />

      <Card className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex-1 max-w-md">
            <SearchInput value={query} onChange={setQuery} placeholder="Search patient name, ID, phone..." />
          </div>
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full sm:w-44"
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </Select>
        </div>

        <DataTable columns={columns} data={filtered} />
      </Card>

      <Modal
        open={Boolean(selectedPatient)}
        onClose={() => setSelectedPatient(null)}
        title={selectedPatient?.name || ''}
        subtitle={
          selectedPatient
            ? `${selectedPatient.id} • Blood Group ${selectedPatient.bloodGroup} • ${selectedPatient.phone}`
            : ''
        }
        size="lg"
      >
        {selectedPatient && (
          <div className="space-y-4 text-xs">
            <div className="rounded-xl bg-slate-50 p-3.5 space-y-1">
              <p><strong>Address:</strong> {selectedPatient.address}</p>
              <p><strong>Emergency Contact:</strong> {selectedPatient.emergencyContactName} ({selectedPatient.emergencyContactPhone})</p>
              <p><strong>Chronic Conditions:</strong> {selectedPatient.chronicConditions.join(', ')}</p>
            </div>
            <div>
              <h4 className="mb-2 text-xs font-bold uppercase text-[#64748B]">
                Appointment History ({patientHistory.length})
              </h4>
              <div className="space-y-2">
                {patientHistory.length ? (
                  patientHistory.map((apt) => (
                    <div
                      key={apt.id}
                      className="flex items-center justify-between rounded-xl border border-slate-200 p-3"
                    >
                      <div>
                        <p className="font-bold text-[#16324F]">
                          {apt.tokenNumber} • {apt.doctorName}
                        </p>
                        <p className="text-[#64748B]">
                          {formatDate(apt.date)} at {apt.time}
                        </p>
                      </div>
                      <StatusBadge status={apt.status} />
                    </div>
                  ))
                ) : (
                  <p className="text-[#64748B]">No appointments recorded.</p>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
