import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { RefreshCw, Save, Shield, ShieldAlert } from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { useAppData } from '../../context/AppDataContext';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Card, CardHeader } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { FormField, Input, Select } from '../../components/forms/FormControls';

export function SystemSettings() {
  const { platformSettings, updatePlatformSettings, isLiveMode } = useAppData();
  const [form, setForm] = useState(platformSettings);
  const [saving, setSaving] = useState(false);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(false);

  useEffect(() => {
    setForm(platformSettings);
  }, [platformSettings]);

  const fetchAuditLogs = async () => {
    if (!isLiveMode) return;
    setLoadingLogs(true);
    try {
      const res = await axiosClient.get('/super-admin/audit-logs?limit=20');
      setAuditLogs(res.items || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoadingLogs(false);
    }
  };

  useEffect(() => {
    if (isLiveMode) fetchAuditLogs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLiveMode]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updatePlatformSettings(form);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[{ label: 'Super Admin', to: '/super-admin' }, { label: 'System Settings' }]}
      />

      <Card className="max-w-3xl">
        <CardHeader
          title="Global SaaS Platform Configuration"
          subtitle={
            isLiveMode
              ? 'Persisted to MongoDB with immutable Super Admin audit logging.'
              : 'Frontend demo preferences; set VITE_USE_MOCK=false for database persistence.'
          }
          action={<Shield className="h-5 w-5 text-[#0D9488]" />}
        />

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Platform Display Name" required>
              <Input
                value={form.platformName || ''}
                onChange={(e) => setForm({ ...form, platformName: e.target.value })}
                required
              />
            </FormField>
            <FormField label="Support Contact Email" required>
              <Input
                type="email"
                value={form.supportEmail || ''}
                onChange={(e) => setForm({ ...form, supportEmail: e.target.value })}
                required
              />
            </FormField>
            <FormField label="Default OPD Slot Duration">
              <Select
                value={form.defaultSlotMinutes || 15}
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
                label: 'Enable Queue Simulation Controls',
                desc: 'Allow queue simulation controls in demo mode.',
              },
              {
                key: 'allowSelfRegistration',
                label: 'Allow Patient Self-Registration',
                desc: 'Expose patient account registration on the Sign In screen.',
              },
              {
                key: 'maintenanceMode',
                label: 'Maintenance Mode Banner',
                desc: 'Toggle platform maintenance flag.',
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
            <Button type="submit" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Platform Settings'}
            </Button>
          </div>
        </form>
      </Card>

      {isLiveMode && (
        <Card>
          <CardHeader
            title="Recent Immutable Audit Logs"
            subtitle="Super Admin & privileged operations recorded by the backend"
            action={
              <Button size="sm" variant="outline" onClick={fetchAuditLogs} disabled={loadingLogs}>
                <RefreshCw className="h-3.5 w-3.5" />
                Refresh
              </Button>
            }
          />
          {!auditLogs.length ? (
            <div className="flex items-center gap-2 py-4 text-xs text-[#64748B]">
              <ShieldAlert className="h-4 w-4" />
              {loadingLogs ? 'Loading audit trail...' : 'No audit logs recorded yet.'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-xs">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-3 py-2 text-left font-semibold text-[#64748B]">Time</th>
                    <th className="px-3 py-2 text-left font-semibold text-[#64748B]">Actor</th>
                    <th className="px-3 py-2 text-left font-semibold text-[#64748B]">Action</th>
                    <th className="px-3 py-2 text-left font-semibold text-[#64748B]">Resource</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {auditLogs.map((log) => (
                    <tr key={log._id}>
                      <td className="px-3 py-2 whitespace-nowrap text-[#64748B]">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                      <td className="px-3 py-2 font-medium text-[#16324F]">
                        {log.actor?.name || log.actorRole}
                      </td>
                      <td className="px-3 py-2 font-mono text-[11px] text-[#0D9488]">{log.action}</td>
                      <td className="px-3 py-2 text-[#1E293B]">{log.resourceType}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
