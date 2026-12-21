import { useState } from 'react';
import { UserCog, Power } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Card } from '../../components/common/Card';
import { SearchInput } from '../../components/common/SearchInput';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Button } from '../../components/common/Button';
import { DataTable } from '../../components/tables/DataTable';

export function HospitalAdmins() {
  const { hospitals, toggleHospitalStatus } = useAppData();
  const [query, setQuery] = useState('');

  const rows = hospitals.filter(
    (h) =>
      h.adminName.toLowerCase().includes(query.toLowerCase()) ||
      h.name.toLowerCase().includes(query.toLowerCase()) ||
      h.adminEmail.toLowerCase().includes(query.toLowerCase())
  );

  const columns = [
    {
      key: 'adminName',
      label: 'Hospital Administrator',
      sortable: true,
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-[#0D9488]">
            <UserCog className="h-4 w-4" />
          </div>
          <div>
            <p className="font-semibold text-[#16324F]">{row.adminName}</p>
            <p className="text-xs text-[#64748B]">{row.adminEmail}</p>
          </div>
        </div>
      ),
    },
    { key: 'name', label: 'Assigned Hospital', sortable: true },
    { key: 'city', label: 'Location', sortable: true },
    { key: 'phone', label: 'Phone' },
    {
      key: 'status',
      label: 'Tenant Access',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'actions',
      label: 'Action',
      render: (row) => (
        <Button size="sm" variant="outline" onClick={() => toggleHospitalStatus(row.id)}>
          <Power className="h-3.5 w-3.5" />
          {row.status === 'Active' ? 'Suspend Access' : 'Restore Access'}
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[{ label: 'Super Admin', to: '/super-admin' }, { label: 'Hospital Admins' }]}
      />
      <Card className="space-y-4">
        <div className="max-w-md">
          <SearchInput value={query} onChange={setQuery} placeholder="Search hospital admins..." />
        </div>
        <DataTable columns={columns} data={rows} />
      </Card>
    </div>
  );
}
