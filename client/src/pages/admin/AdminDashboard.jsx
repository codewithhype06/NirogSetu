import { Link } from 'react-router-dom';
import {
  CalendarCheck,
  CalendarX,
  CheckCircle2,
  FlaskConical,
  Stethoscope,
  Users,
  FileClock,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { useAppData } from '../../context/AppDataContext';
import { TODAY_ISO } from '../../mocks/mockDb';
import { Card, CardHeader, StatCard } from '../../components/common/Card';
import { ChartCard } from '../../components/charts/ChartCard';
import { Button } from '../../components/common/Button';
import { DemoBanner } from '../../components/common/DemoBanner';

const DEPT_COLORS = ['#0D9488', '#16324F', '#0EA5E9', '#16A34A', '#F59E0B', '#6366F1', '#EC4899'];

export function AdminDashboard() {
  const { patients, doctors, labStaff, appointments, consultations, labRequests, departments } =
    useAppData();

  const todaysAppointments = appointments.filter((a) => a.date === TODAY_ISO);
  const completedConsultations =
    consultations.length + appointments.filter((a) => a.status === 'Completed').length;
  const pendingReports = labRequests.filter((r) => r.status !== 'Report Uploaded').length;
  const cancelledAppointments = appointments.filter((a) => a.status === 'Cancelled').length;

  const deptDistribution = departments.map((d) => ({
    name: d.name,
    value: appointments.filter((a) => a.department === d.name).length + d.doctorsCount,
  }));

  const dailyVolume = [
    { day: 'Mon', appointments: 34, completed: 31 },
    { day: 'Tue', appointments: 42, completed: 38 },
    { day: 'Wed', appointments: 38, completed: 35 },
    { day: 'Thu', appointments: 45, completed: 41 },
    { day: 'Fri', appointments: 40, completed: 36 },
    { day: 'Today', appointments: todaysAppointments.length + 24, completed: 19 },
  ];

  return (
    <div className="space-y-6">
      <DemoBanner />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#16324F]">Hospital Operations Dashboard</h2>
          <p className="text-xs text-[#64748B]">
            Live hospital census, OPD load, diagnostic turnaround, and staff utilization.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/admin/doctors">
            <Button size="sm">Manage Doctors</Button>
          </Link>
          <Link to="/admin/analytics">
            <Button size="sm" variant="outline">
              Full Analytics
            </Button>
          </Link>
        </div>
      </div>

      {/* 7 Required KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Patients" value={patients.length} subtitle="Registered OPD profiles" icon={Users} tone="teal" />
        <StatCard title="Total Doctors" value={doctors.length} subtitle={`${doctors.filter((d) => d.status === 'Active').length} active`} icon={Stethoscope} tone="navy" />
        <StatCard title="Laboratory Staff" value={labStaff.length} subtitle={`${labStaff.filter((s) => s.status === 'Active').length} on duty`} icon={FlaskConical} tone="teal" />
        <StatCard title="Today's Appointments" value={todaysAppointments.length} subtitle="Across all departments" icon={CalendarCheck} tone="amber" />
        <StatCard title="Completed Consultations" value={completedConsultations} subtitle="Digital notes & Rx" icon={CheckCircle2} tone="green" />
        <StatCard title="Pending Lab Reports" value={pendingReports} subtitle="Samples in lab queue" icon={FileClock} tone="amber" />
        <StatCard title="Cancelled Appointments" value={cancelledAppointments} subtitle="Tracked for slot recovery" icon={CalendarX} tone="red" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartCard title="Daily Appointment Volume" subtitle="Scheduled vs completed visits">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={dailyVolume}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#64748B' }} />
              <YAxis tick={{ fontSize: 12, fill: '#64748B' }} />
              <Tooltip />
              <Bar dataKey="appointments" fill="#16324F" radius={[5, 5, 0, 0]} name="Scheduled" />
              <Bar dataKey="completed" fill="#0D9488" radius={[5, 5, 0, 0]} name="Completed" />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Department Utilization Share" subtitle="Doctors & OPD activity by department">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={deptDistribution}
                dataKey="value"
                nameKey="name"
                innerRadius={55}
                outerRadius={90}
                paddingAngle={3}
              >
                {deptDistribution.map((_, idx) => (
                  <Cell key={idx} fill={DEPT_COLORS[idx % DEPT_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <Card>
        <CardHeader title="Quick Governance Actions" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Link to="/admin/doctors" className="rounded-xl border border-slate-200 p-3.5 text-xs font-semibold text-[#16324F] hover:border-[#0D9488]">
            Add / Edit Doctors
          </Link>
          <Link to="/admin/staff" className="rounded-xl border border-slate-200 p-3.5 text-xs font-semibold text-[#16324F] hover:border-[#0D9488]">
            Manage Lab Staff
          </Link>
          <Link to="/admin/departments" className="rounded-xl border border-slate-200 p-3.5 text-xs font-semibold text-[#16324F] hover:border-[#0D9488]">
            Configure Departments
          </Link>
          <Link to="/admin/appointments" className="rounded-xl border border-slate-200 p-3.5 text-xs font-semibold text-[#16324F] hover:border-[#0D9488]">
            Monitor Live Queues
          </Link>
        </div>
      </Card>
    </div>
  );
}
