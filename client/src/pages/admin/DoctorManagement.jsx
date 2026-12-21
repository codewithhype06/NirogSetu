import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Edit3, Plus, Power } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { formatCurrency } from '../../utils/formatters';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { SearchInput } from '../../components/common/SearchInput';
import { StatusBadge } from '../../components/common/StatusBadge';
import { DataTable } from '../../components/tables/DataTable';
import { Modal } from '../../components/common/Modal';
import { FormField, Input, Select } from '../../components/forms/FormControls';

export function DoctorManagement() {
  const { doctors, departments, addOrUpdateDoctor, toggleDoctorStatus, isLiveMode } = useAppData();
  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const [form, setForm] = useState({
    name: '',
    speciality: 'General Medicine',
    qualification: '',
    experience: 5,
    fee: 600,
    phone: '',
    email: '',
    password: '',
    licenseNumber: '',
    availableToday: true,
  });

  const filtered = useMemo(() => {
    return doctors.filter(
      (d) =>
        d.name.toLowerCase().includes(query.toLowerCase()) ||
        d.department.toLowerCase().includes(query.toLowerCase())
    );
  }, [doctors, query]);

  const openAdd = () => {
    setEditing(null);
    setForm({
      name: '',
      speciality: departments[0]?.name || 'General Medicine',
      qualification: 'MBBS, MD',
      experience: 5,
      fee: 600,
      phone: '+91 98450 ',
      email: '',
      password: '',
      licenseNumber: '',
      availableToday: true,
    });
    setModalOpen(true);
  };

  const openEdit = (doc) => {
    setEditing(doc);
    setForm({
      name: doc.name,
      speciality: doc.department,
      qualification: doc.qualification,
      experience: doc.experience,
      fee: doc.fee,
      phone: doc.phone,
      email: doc.email,
      availableToday: doc.availableToday,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await addOrUpdateDoctor({
        ...(editing ? { id: editing.id } : {}),
        ...form,
        department: form.speciality,
        experience: Number(form.experience),
        fee: Number(form.fee),
      });
      setModalOpen(false);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Doctor',
      sortable: true,
      render: (row) => (
        <div>
          <p className="font-semibold text-[#16324F]">{row.name}</p>
          <p className="text-xs text-[#64748B]">{row.qualification}</p>
        </div>
      ),
    },
    { key: 'department', label: 'Department', sortable: true },
    {
      key: 'experience',
      label: 'Exp / Fee',
      render: (row) => `${row.experience} yrs • ${formatCurrency(row.fee)}`,
    },
    {
      key: 'availableToday',
      label: 'Today',
      render: (row) => <StatusBadge status={row.availableToday ? 'Available' : 'Scheduled'} />,
    },
    {
      key: 'status',
      label: 'Account',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-1.5">
          <Button size="sm" variant="outline" onClick={() => openEdit(row)}>
            <Edit3 className="h-3.5 w-3.5" />
            Edit
          </Button>
          <Button size="sm" variant="ghost" onClick={() => toggleDoctorStatus(row.id)}>
            <Power className="h-3.5 w-3.5" />
            {row.status === 'Active' ? 'Deactivate' : 'Activate'}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Breadcrumbs
          items={[{ label: 'Hospital Admin', to: '/admin' }, { label: 'Doctor Management' }]}
        />
        <Button onClick={openAdd}>
          <Plus className="h-4 w-4" />
          Add Doctor
        </Button>
      </div>

      <Card className="space-y-4">
        <div className="max-w-md">
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder="Search doctor name or department..."
          />
        </div>
        <DataTable columns={columns} data={filtered} />
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.name}` : 'Onboard New Doctor'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Doctor Name" required>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Dr. Aarohi Sen"
                required
              />
            </FormField>
            <FormField label="Assign Department" required>
              <Select
                value={form.speciality}
                onChange={(e) => setForm({ ...form, speciality: e.target.value })}
              >
                {departments.map((d) => (
                  <option key={d.id} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField label="Qualification" required>
              <Input
                value={form.qualification}
                onChange={(e) => setForm({ ...form, qualification: e.target.value })}
                required
              />
            </FormField>
            <FormField label="Experience (Years)" required>
              <Input
                type="number"
                value={form.experience}
                onChange={(e) => setForm({ ...form, experience: e.target.value })}
                required
              />
            </FormField>
            <FormField label="Consultation Fee (INR)" required>
              <Input
                type="number"
                value={form.fee}
                onChange={(e) => setForm({ ...form, fee: e.target.value })}
                required
              />
            </FormField>
            <FormField label="Available Today">
              <Select
                value={form.availableToday ? 'yes' : 'no'}
                onChange={(e) => setForm({ ...form, availableToday: e.target.value === 'yes' })}
              >
                <option value="yes">Available Today</option>
                <option value="no">Not Available Today</option>
              </Select>
            </FormField>
            <FormField label="Phone" required>
              <Input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                required
              />
            </FormField>
            <FormField label="Email" required>
              <Input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                disabled={Boolean(editing && isLiveMode)}
                required
              />
            </FormField>
            {isLiveMode && !editing && (
              <>
                <FormField label="Medical License Number" required>
                  <Input
                    value={form.licenseNumber}
                    onChange={(e) => setForm({ ...form, licenseNumber: e.target.value })}
                    placeholder="e.g. KA-MED-2026-001"
                    required
                  />
                </FormField>
                <FormField label="Initial Password" hint="Min 10 characters" required>
                  <Input
                    type="password"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder="Temporary password"
                    required
                  />
                </FormField>
              </>
            )}
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{editing ? 'Save Changes' : 'Add Doctor'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
