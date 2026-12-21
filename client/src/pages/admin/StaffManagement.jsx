import { useState } from 'react';
import { toast } from 'sonner';
import { Edit3, Plus, Power } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { StatusBadge } from '../../components/common/StatusBadge';
import { DataTable } from '../../components/tables/DataTable';
import { Modal } from '../../components/common/Modal';
import { FormField, Input, Select } from '../../components/forms/FormControls';

export function StaffManagement() {
  const { labStaff, saveLabStaff, toggleLabStaffStatus, isLiveMode } = useAppData();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    name: '',
    role: 'Senior Lab Technician',
    department: 'Central Diagnostics',
    phone: '',
    email: '',
    password: '',
    shift: 'Morning (07:30 - 15:30)',
  });

  const openAdd = () => {
    setEditing(null);
    setForm({
      name: '',
      role: 'Lab Technician',
      department: 'Central Diagnostics & Hematology',
      phone: '+91 98450 ',
      email: '',
      password: '',
      shift: 'Morning (07:30 - 15:30)',
    });
    setModalOpen(true);
  };

  const openEdit = (staff) => {
    setEditing(staff);
    setForm({
      name: staff.name,
      role: staff.role,
      department: staff.department,
      phone: staff.phone,
      email: staff.email,
      shift: staff.shift,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await saveLabStaff({
        ...(editing ? { id: editing.id } : {}),
        ...form,
      });
      setModalOpen(false);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const columns = [
    { key: 'id', label: 'Staff ID', sortable: true },
    {
      key: 'name',
      label: 'Staff Member',
      sortable: true,
      render: (row) => (
        <div>
          <p className="font-semibold text-[#16324F]">{row.name}</p>
          <p className="text-xs text-[#64748B]">{row.email}</p>
        </div>
      ),
    },
    { key: 'role', label: 'Assigned Role', sortable: true },
    { key: 'department', label: 'Lab Unit' },
    { key: 'shift', label: 'Shift' },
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
          <Button size="sm" variant="outline" onClick={() => openEdit(row)}>
            <Edit3 className="h-3.5 w-3.5" />
            Edit
          </Button>
          <Button size="sm" variant="ghost" onClick={() => toggleLabStaffStatus(row.id)}>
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
          items={[{ label: 'Hospital Admin', to: '/admin' }, { label: 'Laboratory Staff Management' }]}
        />
        <Button onClick={openAdd}>
          <Plus className="h-4 w-4" />
          Add Lab Staff
        </Button>
      </div>

      <Card>
        <DataTable columns={columns} data={labStaff} />
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.name}` : 'Add Laboratory Staff'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Full Name" required>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </FormField>
            <FormField label="Assign Role" required>
              <Select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                <option value="Senior Lab Technician">Senior Lab Technician</option>
                <option value="Biochemistry Specialist">Biochemistry Specialist</option>
                <option value="Pathology Analyst">Pathology Analyst</option>
                <option value="Phlebotomist">Phlebotomist</option>
              </Select>
            </FormField>
            <FormField label="Lab Unit" required>
              <Input
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                required
              />
            </FormField>
            <FormField label="Shift">
              <Select value={form.shift} onChange={(e) => setForm({ ...form, shift: e.target.value })}>
                <option value="Morning (07:30 - 15:30)">Morning (07:30 - 15:30)</option>
                <option value="Day (09:00 - 17:00)">Day (09:00 - 17:00)</option>
                <option value="Evening (13:00 - 21:00)">Evening (13:00 - 21:00)</option>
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
                required
              />
            </FormField>
            {isLiveMode && !editing && (
              <FormField label="Initial Password" hint="Min 10 characters" required>
                <Input
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Temporary password"
                  required
                />
              </FormField>
            )}
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{editing ? 'Update Staff' : 'Add Staff'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
