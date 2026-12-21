import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { useAppData } from '../../context/AppDataContext';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { ChartCard } from '../../components/charts/ChartCard';

const DAILY_APPOINTMENTS = [
  { date: 'Mon', total: 42, completed: 38, cancelled: 4 },
  { date: 'Tue', total: 48, completed: 45, cancelled: 3 },
  { date: 'Wed', total: 51, completed: 47, cancelled: 4 },
  { date: 'Thu', total: 46, completed: 42, cancelled: 4 },
  { date: 'Fri', total: 55, completed: 50, cancelled: 5 },
  { date: 'Sat', total: 39, completed: 36, cancelled: 3 },
];

const PATIENT_REG_TREND = [
  { month: 'Jul', registrations: 290 },
  { month: 'Aug', registrations: 340 },
  { month: 'Sep', registrations: 410 },
  { month: 'Oct', registrations: 465 },
  { month: 'Nov', registrations: 520 },
  { month: 'Dec', registrations: 610 },
];

export function AdminAnalytics() {
  const { departments, doctors, appointments, labRequests } = useAppData();

  const deptChartData = departments.map((d) => ({
    name: d.name.split(' ')[0],
    appointments: appointments.filter((a) => a.department === d.name).length * 8 + d.doctorsCount * 5,
  }));

  const doctorChartData = doctors.slice(0, 6).map((doc) => ({
    name: doc.name.replace('Dr. ', ''),
    consultations: appointments.filter((a) => a.doctorId === doc.id).length * 6 + doc.experience * 2,
  }));

  const labStatsData = [
    {
      stage: 'Requested',
      count: labRequests.filter((r) => r.status === 'Test Requested').length,
    },
    {
      stage: 'Pending',
      count: labRequests.filter((r) => r.status === 'Sample Collection Pending').length,
    },
    {
      stage: 'Processing',
      count: labRequests.filter((r) => r.status === 'Processing' || r.status === 'Sample Collected')
        .length,
    },
    {
      stage: 'Completed',
      count: labRequests.filter((r) => r.status === 'Completed' || r.status === 'Report Uploaded')
        .length,
    },
  ];

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[{ label: 'Hospital Admin', to: '/admin' }, { label: 'Analytics & Insights' }]}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartCard title="Daily Appointment Chart" subtitle="Completed vs cancelled visits">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={DAILY_APPOINTMENTS}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#64748B' }} />
              <YAxis tick={{ fontSize: 12, fill: '#64748B' }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="completed" fill="#0D9488" radius={[4, 4, 0, 0]} name="Completed" />
              <Bar dataKey="cancelled" fill="#DC2626" radius={[4, 4, 0, 0]} name="Cancelled" />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Department-wise Appointments" subtitle="Volume across clinical wings">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={deptChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748B' }} />
              <YAxis tick={{ fontSize: 12, fill: '#64748B' }} />
              <Tooltip />
              <Bar dataKey="appointments" fill="#16324F" radius={[5, 5, 0, 0]} name="Appointments" />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Doctor-wise Consultation Chart" subtitle="Monthly consultation output">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={doctorChartData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis type="number" tick={{ fontSize: 12, fill: '#64748B' }} />
              <YAxis dataKey="name" type="category" width={110} tick={{ fontSize: 11, fill: '#64748B' }} />
              <Tooltip />
              <Bar dataKey="consultations" fill="#0D9488" radius={[0, 5, 5, 0]} name="Consultations" />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Patient Registration Statistics" subtitle="6-month onboarding growth">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={PATIENT_REG_TREND}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748B' }} />
              <YAxis tick={{ fontSize: 12, fill: '#64748B' }} />
              <Tooltip />
              <Line
                type="monotone"
                dataKey="registrations"
                stroke="#0D9488"
                strokeWidth={3}
                dot={{ r: 4, fill: '#16324F' }}
                name="New Patients"
              />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <ChartCard
        title="Laboratory Report Completion Statistics"
        subtitle="Current pipeline distribution across live diagnostic orders"
        height={240}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={labStatsData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
            <XAxis dataKey="stage" tick={{ fontSize: 12, fill: '#64748B' }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} />
            <Tooltip />
            <Bar dataKey="count" fill="#16A34A" radius={[5, 5, 0, 0]} name="Orders" />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  );
}
