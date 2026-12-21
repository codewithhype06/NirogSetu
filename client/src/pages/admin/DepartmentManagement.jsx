import { useState } from 'react';
import { Building2, Edit3, Plus, Power } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { FormField, Input } from '../../components/forms/FormControls';

export function DepartmentManagement() {
  const { departments, addOrUpdateDepartment, toggleDepartmentStatus } = useAppData();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', head: '', floor: '', dailyLimit: 35 });

  const openAdd = () => {
    setEditing(null);
    setForm({ name: '', head: '', floor: '', dailyLimit: 35 });
    setModalOpen(true);
  };

  const openEdit = (dep) => {
    setEditing(dep);
    setForm({
      name: dep.name,
      head: dep.head,
      floor: dep.floor,
      dailyLimit: dep.dailyLimit,
    });
    setModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    addOrUpdateDepartment({
      ...(editing ? { id: editing.id } : {}),
      ...form,
      dailyLimit: Number(form.dailyLimit),
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Breadcrumbs
          items={[{ label: 'Hospital Admin', to: '/admin' }, { label: 'Department Management' }]}
        />
        <Button onClick={openAdd}>
          <Plus className="h-4 w-4" />
          Add Custom Department
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {departments.map((dep) => (
          <Card key={dep.id} className="flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-[#0D9488]">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#16324F]">{dep.name}</h3>
                    <p className="text-xs text-[#64748B]">{dep.floor}</p>
                  </div>
                </div>
                <StatusBadge status={dep.status} />
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 text-xs">
                <div>
                  <p className="text-[#64748B]">Department Head</p>
                  <p className="font-semibold text-[#16324F]">{dep.head}</p>
                </div>
                <div>
                  <p className="text-[#64748B]">Daily OPD Cap</p>
                  <p className="font-semibold text-[#16324F]">{dep.dailyLimit} slots/day</p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 border-t border-slate-100 pt-3">
              <Button size="sm" variant="outline" className="flex-1" onClick={() => openEdit(dep)}>
                <Edit3 className="h-3.5 w-3.5" />
                Edit
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="flex-1"
                onClick={() => toggleDepartmentStatus(dep.id)}
              >
                <Power className="h-3.5 w-3.5" />
                {dep.status === 'Active' ? 'Disable' : 'Enable'}
              </Button>
            </div>
          </Card>
        ))}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.name}` : 'Create Clinical Department'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField label="Department Name" required>
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Endocrinology"
              required
            />
          </FormField>
          <FormField label="Department Head" required>
            <Input
              value={form.head}
              onChange={(e) => setForm({ ...form, head: e.target.value })}
              placeholder="e.g. Dr. Shalini Menon"
              required
            />
          </FormField>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Wing / Floor" required>
              <Input
                value={form.floor}
                onChange={(e) => setForm({ ...form, floor: e.target.value })}
                placeholder="e.g. 3rd Floor, Wing B"
                required
              />
            </FormField>
            <FormField label="Daily Slot Limit" required>
              <Input
                type="number"
                value={form.dailyLimit}
                onChange={(e) => setForm({ ...form, dailyLimit: e.target.value })}
                required
              />
            </FormField>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{editing ? 'Save Changes' : 'Create Department'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
