import { Link } from 'react-router-dom';
import {
  Activity,
  CalendarCheck,
  CalendarPlus,
  Clock,
  FileText,
  FlaskConical,
  HeartPulse,
  Stethoscope,
  ArrowRight,
  FolderHeart,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAppData } from '../../context/AppDataContext';
import { TODAY_ISO } from '../../mocks/mockDb';
import { formatDate } from '../../utils/formatters';
import { Card, CardHeader, StatCard } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { StatusBadge } from '../../components/common/StatusBadge';
import { DemoBanner } from '../../components/common/DemoBanner';

export function PatientDashboard() {
  const { user } = useAuth();
  const { appointments, prescriptions, labReports, carePlans, notifications } = useAppData();
  const patientId = user?.entityId || 'PAT-1001';

  const myAppointments = appointments.filter((a) => a.patientId === patientId);
  const upcomingAppointments = myAppointments
    .filter((a) => a.status !== 'Cancelled' && a.status !== 'Completed')
    .sort((a, b) => a.date.localeCompare(b.date));
  const nextAppointment = upcomingAppointments[0];

  // Queue metrics for today's active appointment
  const todayApt = myAppointments.find(
    (a) => a.date === TODAY_ISO && a.status !== 'Cancelled' && a.queueStatus !== 'Completed'
  );
  const doctorQueueToday = todayApt
    ? appointments
        .filter((a) => a.doctorId === todayApt.doctorId && a.date === TODAY_ISO && a.status !== 'Cancelled')
        .sort((a, b) => a.tokenNumber.localeCompare(b.tokenNumber))
    : [];
  const serving = doctorQueueToday.find((a) => a.queueStatus === 'In Consultation');
  const waitingList = doctorQueueToday.filter((a) => a.queueStatus === 'Waiting');
  const aheadCount = todayApt
    ? waitingList.filter((a) => a.tokenNumber < todayApt.tokenNumber).length +
      (serving && serving.tokenNumber < todayApt.tokenNumber ? 1 : 0)
    : 0;
  const estWaitMins = aheadCount * 15;

  const myPrescriptions = prescriptions.filter((rx) => rx.patientId === patientId);
  const latestRx = myPrescriptions[0];
  const myReports = labReports.filter((r) => r.patientId === patientId);
  const upcomingFollowUp = carePlans.find((c) => c.patientId === patientId && c.status === 'Upcoming');

  return (
    <div className="space-y-6">
      <DemoBanner />

      {/* Welcome Hero Banner */}
      <div className="rounded-2xl bg-[#16324F] p-6 text-white shadow-sm">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-300">
              Patient Health Command Center
            </p>
            <h2 className="mt-1 text-2xl font-bold">Welcome back, {user?.name || 'Aarav Sharma'}</h2>
            <p className="mt-1 text-sm text-slate-300">
              Track your OPD tokens, digital prescriptions, diagnostic reports, and recovery plan in one place.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link to="/patient/book">
              <Button size="md">
                <CalendarPlus className="h-4 w-4" />
                Book Appointment
              </Button>
            </Link>
            <Link to="/patient/queue">
              <Button variant="outline" size="md" className="bg-white/10 text-white border-white/20 hover:bg-white/20">
                <Clock className="h-4 w-4" />
                Live Queue
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Key Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Active Token"
          value={todayApt ? todayApt.tokenNumber : 'None'}
          subtitle={
            todayApt
              ? `Serving ${serving?.tokenNumber || 'Starting soon'} • ${aheadCount} ahead`
              : 'No active OPD queue today'
          }
          icon={Clock}
          tone="teal"
        />
        <StatCard
          title="Est. Wait Time"
          value={todayApt ? `${estWaitMins} mins` : '0 mins'}
          subtitle={todayApt ? todayApt.doctorName : 'Check-in when visiting'}
          icon={Activity}
          tone="amber"
        />
        <StatCard
          title="Upcoming Visits"
          value={upcomingAppointments.length}
          subtitle={nextAppointment ? `Next: ${formatDate(nextAppointment.date)}` : 'No visits scheduled'}
          icon={CalendarCheck}
          tone="navy"
        />
        <StatCard
          title="Verified Lab Reports"
          value={myReports.length}
          subtitle={`${myPrescriptions.length} digital prescriptions stored`}
          icon={FlaskConical}
          tone="green"
        />
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: 'Find Doctors', to: '/patient/doctors', icon: Stethoscope },
          { label: 'Book OPD Slot', to: '/patient/book', icon: CalendarPlus },
          { label: 'Health Locker', to: '/patient/locker', icon: FolderHeart },
          { label: 'Meds & Follow-up', to: '/patient/follow-up', icon: HeartPulse },
        ].map((action) => {
          const Icon = action.icon;
          return (
            <Link
              key={action.to}
              to={action.to}
              className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3.5 text-sm font-semibold text-[#16324F] transition-all hover:border-[#0D9488] hover:shadow-xs"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-[#0D9488]">
                <Icon className="h-4 w-4" />
              </div>
              <span className="truncate">{action.label}</span>
            </Link>
          );
        })}
      </div>

      {/* Primary Cards Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Upcoming Appointment & Live Token */}
        <Card className="lg:col-span-2">
          <CardHeader
            title="Upcoming Appointment & Queue Status"
            subtitle="Real-time OPD coordination snapshot"
            action={
              <Link to="/patient/appointments" className="text-xs font-semibold text-[#0D9488] hover:underline inline-flex items-center gap-1">
                All Appointments <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          {nextAppointment ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-[#0D9488] px-2.5 py-1 text-xs font-bold text-white">
                      Token {nextAppointment.tokenNumber}
                    </span>
                    <StatusBadge status={nextAppointment.status} />
                  </div>
                  <h4 className="mt-2 text-base font-bold text-[#16324F]">
                    {nextAppointment.doctorName}
                  </h4>
                  <p className="text-xs text-[#64748B]">
                    {nextAppointment.department} • {nextAppointment.reason}
                  </p>
                </div>
                <div className="text-left sm:text-right">
                  <p className="text-sm font-bold text-[#1E293B]">{formatDate(nextAppointment.date)}</p>
                  <p className="text-xs font-medium text-[#0D9488]">{nextAppointment.time}</p>
                </div>
              </div>

              {todayApt && (
                <div className="grid grid-cols-3 gap-3 border-t border-slate-200 pt-3 text-center">
                  <div className="rounded-lg bg-white p-2.5 border border-slate-200/70">
                    <p className="text-[11px] text-[#64748B]">Currently Serving</p>
                    <p className="text-sm font-bold text-[#0D9488]">{serving?.tokenNumber || 'NS-016'}</p>
                  </div>
                  <div className="rounded-lg bg-white p-2.5 border border-slate-200/70">
                    <p className="text-[11px] text-[#64748B]">Patients Ahead</p>
                    <p className="text-sm font-bold text-[#16324F]">{aheadCount}</p>
                  </div>
                  <div className="rounded-lg bg-white p-2.5 border border-slate-200/70">
                    <p className="text-[11px] text-[#64748B]">Est. Wait</p>
                    <p className="text-sm font-bold text-[#F59E0B]">{estWaitMins} mins</p>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-[#64748B]">No upcoming appointments booked.</p>
          )}
        </Card>

        {/* Upcoming Follow-up */}
        <Card>
          <CardHeader
            title="Upcoming Follow-up"
            subtitle="Care plan & recovery"
            action={
              <Link to="/patient/follow-up" className="text-xs font-semibold text-[#0D9488] hover:underline">
                View Plan
              </Link>
            }
          />
          {upcomingFollowUp ? (
            <div className="space-y-3">
              <div className="rounded-xl bg-teal-50/70 border border-teal-200/70 p-3.5">
                <p className="text-xs font-bold text-[#16324F]">{upcomingFollowUp.title}</p>
                <p className="mt-1 text-xs text-[#64748B]">
                  Doctor: {upcomingFollowUp.doctorName}
                </p>
                <p className="mt-1 text-xs font-semibold text-[#0D9488]">
                  Follow-up Date: {formatDate(upcomingFollowUp.followUpDate)}
                </p>
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-[#64748B]">Recovery Progress</span>
                  <span className="font-bold text-[#16324F]">{upcomingFollowUp.progress}%</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#0D9488]"
                    style={{ width: `${upcomingFollowUp.progress}%` }}
                  />
                </div>
              </div>
            </div>
          ) : (
            <p className="text-sm text-[#64748B]">No active follow-up plans.</p>
          )}
        </Card>
      </div>

      {/* Latest Rx, Lab Reports, Recent Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader
            title="Latest Prescription"
            action={
              <Link to="/patient/prescriptions" className="text-xs font-semibold text-[#0D9488] hover:underline">
                Open All
              </Link>
            }
          />
          {latestRx ? (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#16324F]">{latestRx.id}</span>
                <span className="text-xs text-[#64748B]">{formatDate(latestRx.date)}</span>
              </div>
              <p className="text-xs text-[#64748B]">
                Prescribed by <strong className="text-[#1E293B]">{latestRx.doctorName}</strong>
              </p>
              <ul className="space-y-1.5 pt-1">
                {latestRx.medicines.map((med, idx) => (
                  <li key={idx} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs">
                    <span className="font-semibold text-[#1E293B]">{med.name}</span>
                    <span className="text-[#64748B]">{med.duration}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="text-xs text-[#64748B]">No prescriptions yet.</p>
          )}
        </Card>

        <Card>
          <CardHeader
            title="Recent Lab Reports"
            action={
              <Link to="/patient/reports" className="text-xs font-semibold text-[#0D9488] hover:underline">
                View All
              </Link>
            }
          />
          <div className="space-y-2.5">
            {myReports.slice(0, 3).map((rpt) => (
              <div
                key={rpt.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-[#16324F]">{rpt.testName}</p>
                  <p className="text-[11px] text-[#64748B]">
                    {formatDate(rpt.testDate)} • {rpt.doctorName}
                  </p>
                </div>
                <StatusBadge status={rpt.status} />
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader title="Recent Activity" subtitle="Latest alerts & updates" />
          <div className="space-y-2.5">
            {notifications.slice(0, 4).map((item) => (
              <div key={item.id} className="flex items-start gap-2.5 text-xs">
                <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" />
                <div className="min-w-0">
                  <p className="font-semibold text-[#16324F] truncate">{item.title}</p>
                  <p className="text-[#64748B] line-clamp-1">{item.message}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
