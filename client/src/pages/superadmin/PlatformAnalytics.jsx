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
import { useAppData } from '../../context/AppDataContext';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { ChartCard } from '../../components/charts/ChartCard';

const PLATFORM_GROWTH = [
  { month: 'Jul', consultations: 2100, labReports: 940 },
  { month: 'Aug', consultations: 2540, labReports: 1180 },
  { month: 'Sep', consultations: 2980, labReports: 1410 },
  { month: 'Oct', consultations: 3420, labReports: 1690 },
  { month: 'Nov', consultations: 3910, labReports: 1920 },
  { month: 'Dec', consultations: 4480, labReports: 2210 },
];

export function PlatformAnalytics() {
  const { hospitals } = useAppData();

  const capacityData = hospitals.map((h) => ({
    hospital: h.code,
    beds: h.beds,
    doctors: h.doctorsCount,
    labStaff: h.labStaffCount,
  }));

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[{ label: 'Super Admin', to: '/super-admin' }, { label: 'Platform Analytics' }]}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartCard
          title="Platform-wide Clinical Volume"
          subtitle="Monthly digital consultations and verified lab reports"
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={PLATFORM_GROWTH}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748B' }} />
              <YAxis tick={{ fontSize: 12, fill: '#64748B' }} />
              <Tooltip />
              <Area
                type="monotone"
                dataKey="consultations"
                stroke="#16324F"
                fill="#16324F"
                fillOpacity={0.14}
                name="Consultations"
              />
              <Area
                type="monotone"
                dataKey="labReports"
                stroke="#0D9488"
                fill="#0D9488"
                fillOpacity={0.22}
                name="Lab Reports"
              />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Hospital Bed & Clinician Capacity"
          subtitle="Resource footprint by hospital tenant"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={capacityData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="hospital" tick={{ fontSize: 12, fill: '#64748B' }} />
              <YAxis tick={{ fontSize: 12, fill: '#64748B' }} />
              <Tooltip />
              <Bar dataKey="beds" fill="#16324F" radius={[5, 5, 0, 0]} name="Beds" />
              <Bar dataKey="doctors" fill="#0D9488" radius={[5, 5, 0, 0]} name="Doctors" />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
    </div>
  );
}
