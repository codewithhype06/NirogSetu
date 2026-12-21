import { useMemo, useState } from 'react';
import { Download, Eye, FlaskConical } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAppData } from '../../context/AppDataContext';
import { formatDate } from '../../utils/formatters';
import { downloadDemoFile } from '../../utils/downloadDemo';
import { downloadAuthorizedFile } from '../../api/axiosClient';
import { toast } from 'sonner';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Card } from '../../components/common/Card';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Button } from '../../components/common/Button';
import { SearchInput } from '../../components/common/SearchInput';
import { DataTable } from '../../components/tables/DataTable';
import { Modal } from '../../components/common/Modal';

export function PatientLabReports() {
  const { user } = useAuth();
  const { labRequests, labReports, isLiveMode } = useAppData();
  const patientId = user?.entityId || 'PAT-1001';

  const [query, setQuery] = useState('');
  const [viewReport, setViewReport] = useState(null);

  const combinedRows = useMemo(() => {
    const reqRows = labRequests
      .filter((r) => r.patientId === patientId)
      .map((req) => {
        const matchedReport = labReports.find((rep) => rep.requestId === req.id);
        return {
          id: req.id,
          testName: req.testName,
          doctorName: req.doctorName,
          testDate: matchedReport?.testDate || req.requestDate,
          status: req.status,
          availability: matchedReport ? 'Available' : 'Pending',
          report: matchedReport || null,
        };
      });

    const extraReports = labReports
      .filter((rep) => rep.patientId === patientId && !reqRows.some((r) => r.report?.id === rep.id))
      .map((rep) => ({
        id: rep.id,
        testName: rep.testName,
        doctorName: rep.doctorName,
        testDate: rep.testDate,
        status: 'Report Uploaded',
        availability: 'Available',
        report: rep,
      }));

    return [...reqRows, ...extraReports].filter(
      (item) =>
        item.testName.toLowerCase().includes(query.toLowerCase()) ||
        item.doctorName.toLowerCase().includes(query.toLowerCase())
    );
  }, [labRequests, labReports, patientId, query]);

  const columns = [
    {
      key: 'testName',
      label: 'Diagnostic Test',
      sortable: true,
      render: (row) => (
        <div className="flex items-center gap-2">
          <FlaskConical className="h-4 w-4 text-[#0D9488] shrink-0" />
          <span className="font-semibold text-[#16324F]">{row.testName}</span>
        </div>
      ),
    },
    { key: 'doctorName', label: 'Requesting Doctor', sortable: true },
    {
      key: 'testDate',
      label: 'Test Date',
      sortable: true,
      render: (row) => formatDate(row.testDate),
    },
    {
      key: 'status',
      label: 'Lab Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'availability',
      label: 'Report Availability',
      render: (row) => <StatusBadge status={row.availability} />,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) =>
        row.report ? (
          <div className="flex items-center gap-1.5">
            <Button variant="outline" size="sm" onClick={() => setViewReport(row.report)}>
              <Eye className="h-3.5 w-3.5" />
              View
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={async () => {
                if (isLiveMode && row.report._id) {
                  try {
                    await downloadAuthorizedFile(
                      `/reports/${row.report._id}/download`,
                      row.report.fileName
                    );
                  } catch (err) {
                    toast.error(err.message);
                  }
                  return;
                }
                downloadDemoFile(
                  row.report.fileName,
                  `NIROGSETU LABORATORY REPORT (DEMO)\nReport ID: ${row.report.id}\nPatient: ${row.report.patientName}\nTest: ${row.report.testName}\nDate: ${row.report.testDate}\nVerification: ${row.report.verificationStatus}\nSummary: ${row.report.summaryNotes}\n`
                );
              }}
            >
              <Download className="h-3.5 w-3.5" />
              Download
            </Button>
          </div>
        ) : (
          <span className="text-xs text-[#64748B]">Processing in lab</span>
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'Patient Portal', to: '/patient' }, { label: 'Laboratory Reports' }]} />

      <Card className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-[#16324F]">Diagnostic Tests & Lab Reports</h2>
            <p className="text-xs text-[#64748B]">
              Track live sample processing stages and view verified pathology reports.
            </p>
          </div>
          <div className="w-full sm:w-72">
            <SearchInput value={query} onChange={setQuery} placeholder="Search test or doctor..." />
          </div>
        </div>

        <DataTable columns={columns} data={combinedRows} />
      </Card>

      <Modal
        open={Boolean(viewReport)}
        onClose={() => setViewReport(null)}
        title={viewReport?.testName || ''}
        subtitle={
          viewReport
            ? `Report ${viewReport.id} • ${viewReport.verificationStatus} • ${formatDate(viewReport.testDate)}`
            : ''
        }
        size="lg"
      >
        {viewReport && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3.5 text-xs sm:grid-cols-3">
              <div>
                <p className="text-[#64748B]">Patient</p>
                <p className="font-bold text-[#16324F]">{viewReport.patientName}</p>
              </div>
              <div>
                <p className="text-[#64748B]">Referring Doctor</p>
                <p className="font-semibold">{viewReport.doctorName}</p>
              </div>
              <div>
                <p className="text-[#64748B]">Verified By</p>
                <p className="font-semibold text-[#16A34A]">{viewReport.uploadedBy}</p>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="min-w-full divide-y divide-slate-200 text-xs">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-3 py-2 text-left font-semibold text-[#64748B]">Parameter</th>
                    <th className="px-3 py-2 text-left font-semibold text-[#64748B]">Observed</th>
                    <th className="px-3 py-2 text-left font-semibold text-[#64748B]">Reference Range</th>
                    <th className="px-3 py-2 text-left font-semibold text-[#64748B]">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {viewReport.metrics.map((m, idx) => (
                    <tr key={idx}>
                      <td className="px-3 py-2.5 font-semibold text-[#16324F]">{m.parameter}</td>
                      <td className="px-3 py-2.5 font-bold">{m.value}</td>
                      <td className="px-3 py-2.5 text-[#64748B]">{m.range}</td>
                      <td className="px-3 py-2.5">
                        <StatusBadge status={m.flag} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="rounded-xl border border-teal-200 bg-teal-50/50 p-3.5 text-xs">
              <p className="font-bold text-[#16324F]">Result Notes</p>
              <p className="mt-1 text-[#1E293B]">{viewReport.summaryNotes}</p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
