import { Link } from 'react-router-dom';
import { Building, Globe, Stethoscope, Users, UserCheck, Plus } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { useAppData } from '../../context/AppDataContext';
import { formatDate } from '../../utils/formatters';
import { Card, CardHeader, StatCard } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { StatusBadge } from '../../components/common/StatusBadge';
import { ChartCard } from '../../components/charts/ChartCard';
import { DemoBanner } from '../../components/common/DemoBanner';

export function SuperAdminDashboard() {
  const { hospitals, notifications } = useAppData();

  const totalHospitals = hospitals.length;
  const activeHospitals = hospitals.filter((h) => h.status === 'Active').length;
  const totalDoctors = hospitals.reduce((sum, h) => sum + Number(h.doctorsCount || 0), 0);
  const totalPatients = hospitals.reduce((sum, h) => sum + Number(h.patientsCount || 0), 0);
  const totalUsers =
    totalDoctors +
    totalPatients +
    hospitals.reduce((sum, h) => sum + Number(h.labStaffCount || 0), 0) +
    totalHospitals;

  const hospitalStatsChart = hospitals.map((h) => ({
    name: h.city,
    patients: h.patientsCount,
    doctors: h.doctorsCount * 30,
  }));

  return (
    <div className="space-y-6">
      <DemoBanner message="Super Admin SaaS console manages multi-hospital onboarding and settings in frontend demo state. Multi-tenant backend isolation will be connected in Phase 2." />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#16324F]">NirogSetu SaaS Platform Overview</h2>
          <p className="text-xs text-[#64748B]">
            Platform-wide hospital network, onboarding velocity, and global governance.
          </p>
        </div>
        <Link to="/super-admin/hospitals">
          <Button>
            <Plus className="h-4 w-4" />
            Onboard Hospital
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Hospitals"
          value={totalHospitals}
          subtitle={`${activeHospitals} active on platform`}
          icon={Building}
          tone="teal"
        />
        <StatCard
          title="Registered Users"
          value={totalUsers.toLocaleString('en-IN')}
          subtitle="Patients, doctors, lab & admins"
          icon={UserCheck}
          tone="navy"
        />
        <StatCard
          title="Total Doctors"
          value={totalDoctors}
          subtitle="Across onboarded hospitals"
          icon={Stethoscope}
          tone="green"
        />
        <StatCard
          title="Total Patients"
          value={totalPatients.toLocaleString('en-IN')}
          subtitle="Unified health records"
          icon={Users}
          tone="amber"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <ChartCard
            title="Hospital-wise Patient Adoption"
            subtitle="Registered patients across onboarded cities"
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hospitalStatsChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 12, fill: '#64748B' }} />
                <Tooltip />
                <Bar dataKey="patients" fill="#0D9488" radius={[6, 6, 0, 0]} name="Patients" />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>

        <Card>
          <CardHeader title="Platform Activity Feed" subtitle="Recent global events" />
          <div className="space-y-3">
            {notifications.slice(0, 5).map((item) => (
              <div key={item.id} className="flex items-start gap-2.5 text-xs">
                <Globe className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" />
                <div>
                  <p className="font-semibold text-[#16324F]">{item.title}</p>
                  <p className="text-[#64748B] line-clamp-1">{item.message}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Hospital Network Snapshot"
          action={
            <Link to="/super-admin/hospitals" className="text-xs font-semibold text-[#0D9488] hover:underline">
              Manage All Hospitals
            </Link>
          }
        />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {hospitals.map((h) => (
            <div key={h.id} className="rounded-xl border border-slate-200 p-4 flex items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-bold text-[#16324F]">{h.name}</h4>
                <p className="text-xs text-[#64748B]">
                  {h.city}, {h.state} • Code {h.code} • Onboarded {formatDate(h.onboardedAt)}
                </p>
                <p className="mt-1 text-xs font-medium text-[#0D9488]">
                  {h.doctorsCount} Doctors • {h.patientsCount.toLocaleString('en-IN')} Patients • {h.beds} Beds
                </p>
              </div>
              <StatusBadge status={h.status} />
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
