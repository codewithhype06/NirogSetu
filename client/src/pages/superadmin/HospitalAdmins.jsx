import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Plus, Power, UserCog } from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { useAppData } from '../../context/AppDataContext';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Card } from '../../components/common/Card';
import { SearchInput } from '../../components/common/SearchInput';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Button } from '../../components/common/Button';
import { DataTable } from '../../components/tables/DataTable';
import { Modal } from '../../components/common/Modal';
import { FormField, Input, Select } from '../../components/forms/FormControls';

export function HospitalAdmins() {
  const { hospitals, toggleHospitalStatus, isLiveMode } = useAppData();
  const [query, setQuery] = useState('');
  const [liveAdmins, setLiveAdmins] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', hospitalId: '' });

  const loadLiveAdmins = useCallback(async () => {
    if (!isLiveMode) return;
    setLoading(true);
    try {
      const res = await axiosClient.get('/super-admin/admins');
      setLiveAdmins(
        (res.items || []).map((u) => ({
          id: u._id || u.id,
          hospitalId: u.hospital?._id || u.hospital,
          adminName: u.name,
          adminEmail: u.email,
          name: u.hospital?.name || 'Assigned Hospital',
          city: u.hospital?.code || '—',
          phone: '—',
          status: u.status === 'active' ? 'Active' : 'Inactive',
        }))
      );
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [isLiveMode]);

  useEffect(() => {
    loadLiveAdmins();
  }, [loadLiveAdmins]);

  const handleProvision = async (e) => {
    e.preventDefault();
    try {
      await axiosClient.post('/super-admin/admins', form);
      toast.success('Hospital Admin provisioned successfully');
      setModalOpen(false);
      setForm({ name: '', email: '', password: '', hospitalId: '' });
      loadLiveAdmins();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const sourceRows = isLiveMode ? liveAdmins : hospitals;
  const rows = sourceRows.filter(
    (h) =>
      (h.adminName || '').toLowerCase().includes(query.toLowerCase()) ||
      (h.name || '').toLowerCase().includes(query.toLowerCase()) ||
      (h.adminEmail || '').toLowerCase().includes(query.toLowerCase())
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
    { key: 'city', label: isLiveMode ? 'Code' : 'Location', sortable: true },
    {
      key: 'status',
      label: 'Tenant Access',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'actions',
      label: 'Action',
      render: (row) => (
        <Button
          size="sm"
          variant="outline"
          onClick={() => toggleHospitalStatus(row.hospitalId || row.id)}
        >
          <Power className="h-3.5 w-3.5" />
          {row.status === 'Active' ? 'Suspend Hospital' : 'Restore Hospital'}
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Breadcrumbs
          items={[{ label: 'Super Admin', to: '/super-admin' }, { label: 'Hospital Admins' }]}
        />
        {isLiveMode && (
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" />
            Provision Hospital Admin
          </Button>
        )}
      </div>

      <Card className="space-y-4">
        <div className="max-w-md">
          <SearchInput value={query} onChange={setQuery} placeholder="Search hospital admins..." />
        </div>
        {loading ? (
          <p className="py-6 text-center text-sm text-[#64748B]">Loading hospital administrators...</p>
        ) : (
          <DataTable columns={columns} data={rows} />
        )}
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Provision Hospital Administrator"
        subtitle="Creates a tenant-scoped hospital_admin account with audit logging."
      >
        <form onSubmit={handleProvision} className="space-y-4">
          <FormField label="Full Name" required>
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </FormField>
          <FormField label="Email Address" required>
            <Input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
          </FormField>
          <FormField label="Assign Hospital" required>
            <Select
              value={form.hospitalId}
              onChange={(e) => setForm({ ...form, hospitalId: e.target.value })}
              required
            >
              <option value="">Select a hospital...</option>
              {hospitals.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name} ({h.code})
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label="Initial Password" hint="Minimum 10 characters" required>
            <Input
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
            />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Create Admin</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
