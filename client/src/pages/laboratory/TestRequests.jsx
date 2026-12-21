import { useMemo, useState } from 'react';
import { LAB_STATUS_STEPS } from '../../mocks/mockDb';
import { useAppData } from '../../context/AppDataContext';
import { formatDate } from '../../utils/formatters';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Card } from '../../components/common/Card';
import { SearchInput } from '../../components/common/SearchInput';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Select } from '../../components/forms/FormControls';
import { DataTable } from '../../components/tables/DataTable';

export function TestRequests() {
  const { labRequests } = useAppData();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const filtered = useMemo(() => {
    return labRequests.filter((req) => {
      const matchesQ =
        req.patientName.toLowerCase().includes(query.toLowerCase()) ||
        req.patientId.toLowerCase().includes(query.toLowerCase()) ||
        req.testName.toLowerCase().includes(query.toLowerCase()) ||
        req.doctorName.toLowerCase().includes(query.toLowerCase());
      const matchesStatus = statusFilter === 'All' || req.status === statusFilter;
      return matchesQ && matchesStatus;
    });
  }, [labRequests, query, statusFilter]);

  const columns = [
    { key: 'id', label: 'Request ID', sortable: true },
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
    { key: 'testName', label: 'Test Name', sortable: true },
    { key: 'doctorName', label: 'Referring Doctor', sortable: true },
    {
      key: 'requestDate',
      label: 'Request Date',
      sortable: true,
      render: (row) => formatDate(row.requestDate),
    },
    {
      key: 'priority',
      label: 'Priority',
      render: (row) => <StatusBadge status={row.priority} />,
    },
    {
      key: 'status',
      label: 'Current Status',
      sortable: true,
      render: (row) => <StatusBadge status={row.status} />,
    },
  ];

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'Laboratory Portal', to: '/lab' }, { label: 'Test Requests' }]} />

      <Card className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex-1 max-w-md">
            <SearchInput
              value={query}
              onChange={setQuery}
              placeholder="Search patient, test name, doctor..."
            />
          </div>
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full sm:w-60"
          >
            <option value="All">All Workflow Stages</option>
            {LAB_STATUS_STEPS.map((step) => (
              <option key={step} value={step}>
                {step}
              </option>
            ))}
          </Select>
        </div>

        <DataTable columns={columns} data={filtered} />
      </Card>
    </div>
  );
}
