import { Link } from 'react-router-dom';
import {
  CalendarCheck,
  CheckCircle2,
  Clock,
  FlaskConical,
  HeartHandshake,
  ListOrdered,
  Users,
  FilePlus2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { useAuth } from '../../context/AuthContext';
import { useAppData } from '../../context/AppDataContext';
import { TODAY_ISO } from '../../mocks/mockDb';
import { formatDate } from '../../utils/formatters';
import { Card, CardHeader, StatCard } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { StatusBadge } from '../../components/common/StatusBadge';
import { ChartCard } from '../../components/charts/ChartCard';
import { DemoBanner } from '../../components/common/DemoBanner';

const WEEKLY_TREND = [
  { day: 'Mon', scheduled: 18, completed: 16 },
  { day: 'Tue', scheduled: 22, completed: 20 },
  { day: 'Wed', scheduled: 19, completed: 18 },
  { day: 'Thu', scheduled: 24, completed: 21 },
  { day: 'Fri', scheduled: 21, completed: 19 },
  { day: 'Sat', scheduled: 15, completed: 14 },
];

const CONSULTATION_BREAKDOWN = [
  { type: 'New Visits', count: 42 },
  { type: 'Follow-ups', count: 58 },
  { type: 'Lab Reviews', count: 29 },
  { type: 'Preventive', count: 19 },
];

export function DoctorDashboard() {
  const { user } = useAuth();
  const { appointments, patients, consultations, labRequests, carePlans } = useAppData();
  const doctorId = user?.entityId || 'DOC-201';

  const myAppointments = appointments.filter((a) => a.doctorId === doctorId);
  const todaysAppointments = myAppointments.filter(
    (a) => a.date === TODAY_ISO && a.status !== 'Cancelled'
  );
  const completedCount =
    consultations.filter((c) => c.doctorId === doctorId).length +
    myAppointments.filter((a) => a.status === 'Completed').length;
  const pendingCount = myAppointments.filter((a) => a.status === 'Pending').length;
  const pendingLabs = labRequests.filter(
    (r) => r.doctorId === doctorId && r.status !== 'Report Uploaded'
  );
  const followUpPatients = carePlans.filter((c) => c.doctorId === doctorId && c.status === 'Upcoming');

  return (
    <div className="space-y-6">
      <DemoBanner />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#16324F]">Clinical OPD Overview</h2>
          <p className="text-xs text-[#64748B]">
            Today&apos;s patient queue, upcoming appointments, and diagnostic reviews.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/doctor/queue">
            <Button>
              <ListOrdered className="h-4 w-4" />
              Manage Queue
            </Button>
          </Link>
          <Link to="/doctor/prescriptions">
            <Button variant="outline">
              <FilePlus2 className="h-4 w-4" />
              Write Rx
            </Button>
          </Link>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Today's Appointments"
          value={todaysAppointments.length}
          subtitle={`${todaysAppointments.filter((a) => a.queueStatus === 'Waiting').length} waiting in OPD`}
          icon={CalendarCheck}
          tone="teal"
        />
        <StatCard
          title="Total Patients"
          value={patients.length}
          subtitle="Active OPD & follow-up panel"
          icon={Users}
          tone="navy"
        />
        <StatCard
          title="Completed Consultations"
          value={completedCount}
          subtitle="Includes digital notes saved"
          icon={CheckCircle2}
          tone="green"
        />
        <StatCard
          title="Pending Approvals"
          value={pendingCount}
          subtitle={`${pendingLabs.length} pending lab reports`}
          icon={Clock}
          tone="amber"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartCard
          title="Weekly Appointment Trends"
          subtitle="Scheduled vs completed OPD consultations"
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={WEEKLY_TREND}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#64748B' }} />
              <YAxis tick={{ fontSize: 12, fill: '#64748B' }} />
              <Tooltip />
              <Area
                type="monotone"
                dataKey="scheduled"
                stroke="#16324F"
                fill="#16324F"
                fillOpacity={0.12}
                name="Scheduled"
              />
              <Area
                type="monotone"
                dataKey="completed"
                stroke="#0D9488"
                fill="#0D9488"
                fillOpacity={0.22}
                name="Completed"
              />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Consultation Statistics"
          subtitle="Monthly distribution by visit category"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={CONSULTATION_BREAKDOWN}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="type" tick={{ fontSize: 12, fill: '#64748B' }} />
              <YAxis tick={{ fontSize: 12, fill: '#64748B' }} />
              <Tooltip />
              <Bar dataKey="count" fill="#0D9488" radius={[6, 6, 0, 0]} name="Consultations" />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Current Queue, Pending Labs, Follow-up Patients */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader
            title="Current Queue"
            action={
              <Link to="/doctor/queue" className="text-xs font-semibold text-[#0D9488] hover:underline">
                Open Queue
              </Link>
            }
          />
          <div className="space-y-2.5">
            {todaysAppointments.slice(0, 4).map((apt) => (
              <div
                key={apt.id}
                className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5 text-xs"
              >
                <div>
                  <span className="font-bold text-[#0D9488]">{apt.tokenNumber}</span>
                  <span className="mx-1.5 text-slate-300">•</span>
                  <span className="font-semibold text-[#16324F]">{apt.patientName}</span>
                  <p className="text-[11px] text-[#64748B]">{apt.time}</p>
                </div>
                <StatusBadge status={apt.queueStatus} />
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Pending Lab Reports"
            action={
              <Link to="/doctor/lab-requests" className="text-xs font-semibold text-[#0D9488] hover:underline">
                Lab Requests
              </Link>
            }
          />
          <div className="space-y-2.5">
            {pendingLabs.slice(0, 4).map((req) => (
              <div
                key={req.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 p-2.5 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-[#16324F] flex items-center gap-1.5">
                    <FlaskConical className="h-3.5 w-3.5 text-[#0D9488] shrink-0" />
                    {req.testName}
                  </p>
                  <p className="text-[11px] text-[#64748B]">{req.patientName}</p>
                </div>
                <StatusBadge status={req.status} />
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Follow-up Patients"
            action={
              <Link to="/doctor/care-plans" className="text-xs font-semibold text-[#0D9488] hover:underline">
                Care Plans
              </Link>
            }
          />
          <div className="space-y-2.5">
            {followUpPatients.map((plan) => (
              <div
                key={plan.id}
                className="flex items-center justify-between gap-2 rounded-xl bg-teal-50/60 border border-teal-200/70 p-3 text-xs"
              >
                <div>
                  <p className="font-bold text-[#16324F] flex items-center gap-1.5">
                    <HeartHandshake className="h-3.5 w-3.5 text-[#0D9488]" />
                    {plan.patientName}
                  </p>
                  <p className="text-[11px] text-[#64748B]">{plan.title}</p>
                </div>
                <span className="font-semibold text-[#0D9488] shrink-0">
                  {formatDate(plan.followUpDate)}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
