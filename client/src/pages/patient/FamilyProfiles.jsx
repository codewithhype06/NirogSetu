import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Edit3, FileHeart, Plus, UserPlus } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { familyMemberSchema } from '../../validations/schemas';
import { formatDate, getInitials } from '../../utils/formatters';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Modal } from '../../components/common/Modal';
import { FormField, Input, Select, Textarea } from '../../components/forms/FormControls';

export function FamilyProfiles() {
  const { familyMembers, saveFamilyMember } = useAppData();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [recordsTarget, setRecordsTarget] = useState(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(familyMemberSchema),
  });

  const openAdd = () => {
    setEditingMember(null);
    reset({
      name: '',
      relation: '',
      dob: '',
      gender: 'Female',
      bloodGroup: 'O+',
      phone: '',
      allergies: '',
      notes: '',
    });
    setModalOpen(true);
  };

  const openEdit = (member) => {
    setEditingMember(member);
    reset({
      name: member.name,
      relation: member.relation,
      dob: member.dob,
      gender: member.gender,
      bloodGroup: member.bloodGroup,
      phone: member.phone,
      allergies: member.allergies,
      notes: member.notes,
    });
    setModalOpen(true);
  };

  const onSubmit = (values) => {
    const birthYear = Number(values.dob.split('-')[0]);
    const age = birthYear ? Math.max(0, new Date().getFullYear() - birthYear) : 25;
    saveFamilyMember({
      ...(editingMember ? { id: editingMember.id } : {}),
      ...values,
      age,
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Breadcrumbs
          items={[{ label: 'Patient Portal', to: '/patient' }, { label: 'Family Profiles' }]}
        />
        <Button onClick={openAdd}>
          <UserPlus className="h-4 w-4" />
          Add Family Member
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {familyMembers.map((member) => (
          <Card key={member.id} className="flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#0D9488] text-sm font-bold text-white">
                    {getInitials(member.name)}
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#16324F]">{member.name}</h3>
                    <p className="text-xs font-semibold text-[#0D9488]">
                      {member.relation} • {member.age} yrs ({member.gender})
                    </p>
                  </div>
                </div>
                <span className="rounded-lg bg-red-50 px-2 py-1 text-xs font-bold text-[#DC2626]">
                  {member.bloodGroup}
                </span>
              </div>

              <div className="mt-4 space-y-1.5 text-xs text-[#64748B]">
                <p>
                  <strong className="text-[#1E293B]">Phone:</strong> {member.phone}
                </p>
                <p>
                  <strong className="text-[#1E293B]">Allergies:</strong>{' '}
                  {member.allergies || 'None known'}
                </p>
                <p>
                  <strong className="text-[#1E293B]">Last Visit:</strong>{' '}
                  {formatDate(member.lastVisit)}
                </p>
                {member.notes && (
                  <p className="rounded-lg bg-slate-50 p-2.5 text-[#1E293B] mt-2">{member.notes}</p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 border-t border-slate-100 pt-3">
              <Button variant="outline" size="sm" className="flex-1" onClick={() => openEdit(member)}>
                <Edit3 className="h-3.5 w-3.5" />
                Edit
              </Button>
              <Button size="sm" className="flex-1" onClick={() => setRecordsTarget(member)}>
                <FileHeart className="h-3.5 w-3.5" />
                View Records
              </Button>
            </div>
          </Card>
        ))}
      </div>

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingMember ? `Edit ${editingMember.name}` : 'Add Family Member'}
        subtitle="Manage dependent health profiles (demo state)"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Full Name" error={errors.name?.message} required>
              <Input {...register('name')} placeholder="e.g. Rohan Sharma" />
            </FormField>
            <FormField label="Relationship" error={errors.relation?.message} required>
              <Input {...register('relation')} placeholder="Spouse, Son, Mother..." />
            </FormField>
            <FormField label="Date of Birth" error={errors.dob?.message} required>
              <Input type="date" {...register('dob')} />
            </FormField>
            <FormField label="Gender" error={errors.gender?.message} required>
              <Select {...register('gender')}>
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Other">Other</option>
              </Select>
            </FormField>
            <FormField label="Blood Group" error={errors.bloodGroup?.message} required>
              <Select {...register('bloodGroup')}>
                {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField label="Contact Number" error={errors.phone?.message} required>
              <Input {...register('phone')} placeholder="+91 98450 00000" />
            </FormField>
          </div>
          <FormField label="Known Allergies" error={errors.allergies?.message}>
            <Input {...register('allergies')} placeholder="e.g. Peanuts, Penicillin, None" />
          </FormField>
          <FormField label="Care Notes" error={errors.notes?.message}>
            <Textarea rows={2} {...register('notes')} placeholder="Annual checkup or chronic notes..." />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">
              <Plus className="h-4 w-4" />
              {editingMember ? 'Save Changes' : 'Add Member'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Medical Record Access Modal */}
      <Modal
        open={Boolean(recordsTarget)}
        onClose={() => setRecordsTarget(null)}
        title={`${recordsTarget?.name || ''} — Dependent Health Summary`}
        subtitle={`${recordsTarget?.relation || ''} • Blood Group ${recordsTarget?.bloodGroup || ''}`}
      >
        {recordsTarget && (
          <div className="space-y-3 text-xs">
            <div className="rounded-xl bg-teal-50/70 border border-teal-200 p-3.5">
              <p className="font-bold text-[#16324F]">Authorized Family Record Access (Demo)</p>
              <p className="mt-1 text-[#64748B]">
                In production, dependent records require verified consent and hospital patient ID linking.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-3.5 space-y-2">
              <p>
                <strong>Date of Birth:</strong> {formatDate(recordsTarget.dob)} ({recordsTarget.age} yrs)
              </p>
              <p>
                <strong>Allergies:</strong> {recordsTarget.allergies || 'None known'}
              </p>
              <p>
                <strong>Last OPD Visit:</strong> {formatDate(recordsTarget.lastVisit)}
              </p>
              <p>
                <strong>Clinical Notes:</strong> {recordsTarget.notes || 'Routine preventive wellness.'}
              </p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
