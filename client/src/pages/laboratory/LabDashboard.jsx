import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ClipboardList,
  Clock,
  FileUp,
  FlaskConical,
  TestTube2,
} from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { formatDate } from '../../utils/formatters';
import { Card, CardHeader, StatCard } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { StatusBadge } from '../../components/common/StatusBadge';
import { DemoBanner } from '../../components/common/DemoBanner';

export function LabDashboard() {
  const { labRequests, labReports } = useAppData();

  const totalRequests = labRequests.length;
  const newRequests = labRequests.filter((r) => r.status === 'Test Requested').length;
  const collectionPending = labRequests.filter((r) => r.status === 'Sample Collection Pending').length;
  const processing = labRequests.filter(
    (r) => r.status === 'Sample Collected' || r.status === 'Processing'
  ).length;
  const completed = labRequests.filter(
    (r) => r.status === 'Completed' || r.status === 'Report Uploaded'
  ).length;
  const reportsPendingUpload = labRequests.filter((r) => r.status === 'Completed').length;

  return (
    <div className="space-y-6">
      <DemoBanner />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#16324F]">Diagnostic Laboratory Overview</h2>
          <p className="text-xs text-[#64748B]">
            Real-time sample tracking, analyzer processing, and verified report publishing.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/lab/samples">
            <Button variant="outline">
              <TestTube2 className="h-4 w-4" />
              Update Samples
            </Button>
          </Link>
          <Link to="/lab/reports">
            <Button>
              <FileUp className="h-4 w-4" />
              Upload Report
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          title="Total Test Requests"
          value={totalRequests}
          subtitle="Active diagnostic orders"
          icon={ClipboardList}
          tone="navy"
        />
        <StatCard
          title="New Requests"
          value={newRequests}
          subtitle="Awaiting sample scheduling"
          icon={FlaskConical}
          tone="teal"
        />
        <StatCard
          title="Sample Collection Pending"
          value={collectionPending}
          subtitle="At phlebotomy desk"
          icon={Clock}
          tone="amber"
        />
        <StatCard
          title="Tests Processing"
          value={processing}
          subtitle="Collected & in analyzers"
          icon={TestTube2}
          tone="teal"
        />
        <StatCard
          title="Completed Tests"
          value={completed}
          subtitle={`${labReports.length} reports published`}
          icon={CheckCircle2}
          tone="green"
        />
        <StatCard
          title="Reports Pending Upload"
          value={reportsPendingUpload}
          subtitle="Ready for technician verification"
          icon={FileUp}
          tone="red"
        />
      </div>

      <Card>
        <CardHeader
          title="Recent Laboratory Queue"
          action={
            <Link to="/lab/requests" className="text-xs font-semibold text-[#0D9488] hover:underline">
              View All Requests
            </Link>
          }
        />
        <div className="space-y-2.5">
          {labRequests.slice(0, 5).map((req) => (
            <div
              key={req.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3.5 text-xs"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-[#16324F]">{req.testName}</span>
                  <StatusBadge status={req.priority} />
                </div>
                <p className="mt-0.5 text-[#64748B]">
                  {req.patientName} ({req.patientId}) • Referred by {req.doctorName} •{' '}
                  {formatDate(req.requestDate)}
                </p>
              </div>
              <StatusBadge status={req.status} />
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
