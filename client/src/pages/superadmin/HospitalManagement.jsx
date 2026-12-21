import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Edit3, Plus, Power } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { hospitalSchema } from '../../validations/schemas';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { SearchInput } from '../../components/common/SearchInput';
import { StatusBadge } from '../../components/common/StatusBadge';
import { DataTable } from '../../components/tables/DataTable';
import { Modal } from '../../components/common/Modal';
import { FormField, Input } from '../../components/forms/FormControls';

export function HospitalManagement() {
  const { hospitals, saveHospital, toggleHospitalStatus } = useAppData();
  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(hospitalSchema),
  });

  const filtered = useMemo(() => {
    return hospitals.filter(
      (h) =>
        h.name.toLowerCase().includes(query.toLowerCase()) ||
        h.city.toLowerCase().includes(query.toLowerCase()) ||
        h.code.toLowerCase().includes(query.toLowerCase())
    );
  }, [hospitals, query]);

  const openAdd = () => {
    setEditing(null);
    reset({
      name: '',
      city: '',
      state: '',
      code: '',
      adminName: '',
      adminEmail: '',
      beds: 150,
      phone: '',
    });
    setModalOpen(true);
  };

  const openEdit = (h) => {
    setEditing(h);
    reset({
      name: h.name,
      city: h.city,
      state: h.state,
      code: h.code,
      adminName: h.adminName,
      adminEmail: h.adminEmail,
      beds: h.beds,
      phone: h.phone,
    });
    setModalOpen(true);
  };

  const onSubmit = (values) => {
    saveHospital({
      ...(editing ? { id: editing.id } : {}),
      ...values,
    });
    setModalOpen(false);
  };

  const columns = [
    { key: 'code', label: 'Code', sortable: true },
    {
      key: 'name',
      label: 'Hospital',
      sortable: true,
      render: (row) => (
        <div>
          <p className="font-semibold text-[#16324F]">{row.name}</p>
          <p className="text-xs text-[#64748B]">
            {row.city}, {row.state}
          </p>
        </div>
      ),
    },
    {
      key: 'adminName',
      label: 'Primary Admin',
      render: (row) => (
        <div>
          <p className="font-medium">{row.adminName}</p>
          <p className="text-xs text-[#64748B]">{row.adminEmail}</p>
        </div>
      ),
    },
    {
      key: 'beds',
      label: 'Capacity & Stats',
      render: (row) => (
        <span className="text-xs">
          {row.beds} beds • {row.doctorsCount} docs • {row.patientsCount} pts
        </span>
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
        <div className="flex items-center gap-1.5">
          <Button size="sm" variant="outline" onClick={() => openEdit(row)}>
            <Edit3 className="h-3.5 w-3.5" />
            Edit
          </Button>
          <Button size="sm" variant="ghost" onClick={() => toggleHospitalStatus(row.id)}>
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
          items={[{ label: 'Super Admin', to: '/super-admin' }, { label: 'Hospital Onboarding' }]}
        />
        <Button onClick={openAdd}>
          <Plus className="h-4 w-4" />
          Add Hospital
        </Button>
      </div>

      <Card className="space-y-4">
        <div className="max-w-md">
          <SearchInput value={query} onChange={setQuery} placeholder="Search hospital, city, or code..." />
        </div>
        <DataTable columns={columns} data={filtered} />
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.name}` : 'Onboard New Hospital'}
        subtitle="Hospital tenant configuration (demo state)"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <FormField label="Hospital Name" error={errors.name?.message} required>
            <Input {...register('name')} placeholder="e.g. Medanta Care Center" />
          </FormField>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <FormField label="City" error={errors.city?.message} required>
              <Input {...register('city')} placeholder="Chennai" />
            </FormField>
            <FormField label="State" error={errors.state?.message} required>
              <Input {...register('state')} placeholder="Tamil Nadu" />
            </FormField>
            <FormField label="Tenant Code" error={errors.code?.message} required>
              <Input {...register('code')} placeholder="NS-CHN-05" />
            </FormField>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Hospital Admin Name" error={errors.adminName?.message} required>
              <Input {...register('adminName')} placeholder="Admin Full Name" />
            </FormField>
            <FormField label="Hospital Admin Email" error={errors.adminEmail?.message} required>
              <Input type="email" {...register('adminEmail')} placeholder="admin@hospital.demo" />
            </FormField>
            <FormField label="Bed Capacity" error={errors.beds?.message} required>
              <Input type="number" {...register('beds')} />
            </FormField>
            <FormField label="Contact Phone" error={errors.phone?.message} required>
              <Input {...register('phone')} placeholder="+91 44 2200 1100" />
            </FormField>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{editing ? 'Save Hospital' : 'Onboard Hospital'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
