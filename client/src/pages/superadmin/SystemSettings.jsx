import { useState } from 'react';
import { Save, Shield } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Card, CardHeader } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { FormField, Input, Select } from '../../components/forms/FormControls';

export function SystemSettings() {
  const { platformSettings, updatePlatformSettings } = useAppData();
  const [form, setForm] = useState(platformSettings);

  const handleSubmit = (e) => {
    e.preventDefault();
    updatePlatformSettings(form);
  };

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[{ label: 'Super Admin', to: '/super-admin' }, { label: 'System Settings' }]}
      />

      <Card className="max-w-3xl">
        <CardHeader
          title="Global SaaS Platform Configuration"
          subtitle="Frontend demo preferences; persistent multi-tenant config requires backend integration."
          action={<Shield className="h-5 w-5 text-[#0D9488]" />}
        />

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Platform Display Name" required>
              <Input
                value={form.platformName}
                onChange={(e) => setForm({ ...form, platformName: e.target.value })}
                required
              />
            </FormField>
            <FormField label="Support Contact Email" required>
              <Input
                type="email"
                value={form.supportEmail}
                onChange={(e) => setForm({ ...form, supportEmail: e.target.value })}
                required
              />
            </FormField>
            <FormField label="Default OPD Slot Duration">
              <Select
                value={form.defaultSlotMinutes}
                onChange={(e) => setForm({ ...form, defaultSlotMinutes: Number(e.target.value) })}
              >
                <option value={10}>10 minutes</option>
                <option value={15}>15 minutes</option>
                <option value={20}>20 minutes</option>
                <option value={30}>30 minutes</option>
              </Select>
            </FormField>
          </div>

          <div className="space-y-3 pt-2">
            {[
              {
                key: 'enableLiveQueueSimulation',
                label: 'Enable Socket.IO Demo Queue Simulation',
                desc: 'Allow live queue simulation events on Patient & Doctor portals.',
              },
              {
                key: 'allowSelfRegistration',
                label: 'Allow Demo Self-Registration',
                desc: 'Expose demo account creation on the Sign In screen.',
              },
              {
                key: 'maintenanceMode',
                label: 'Maintenance Mode Banner',
                desc: 'Toggle simulated platform maintenance flag.',
              },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 p-3.5 cursor-pointer hover:bg-slate-50"
              >
                <div>
                  <p className="text-sm font-semibold text-[#16324F]">{item.label}</p>
                  <p className="text-xs text-[#64748B]">{item.desc}</p>
                </div>
                <input
                  type="checkbox"
                  checked={Boolean(form[item.key])}
                  onChange={(e) => setForm({ ...form, [item.key]: e.target.checked })}
                  className="mt-1 h-4 w-4 accent-[#0D9488]"
                />
              </label>
            ))}
          </div>

          <div className="flex justify-end pt-2">
            <Button type="submit">
              <Save className="h-4 w-4" />
              Save Platform Settings
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
