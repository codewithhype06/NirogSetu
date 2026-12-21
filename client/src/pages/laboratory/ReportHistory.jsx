import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Download, Eye } from 'lucide-react';
import { downloadAuthorizedFile } from '../../api/axiosClient';
import { useAppData } from '../../context/AppDataContext';
import { formatDate } from '../../utils/formatters';
import { downloadDemoFile } from '../../utils/downloadDemo';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Card } from '../../components/common/Card';
import { SearchInput } from '../../components/common/SearchInput';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Button } from '../../components/common/Button';
import { DataTable } from '../../components/tables/DataTable';
import { Modal } from '../../components/common/Modal';

export function ReportHistory() {
  const { labReports, isLiveMode } = useAppData();
  const [query, setQuery] = useState('');
  const [previewReport, setPreviewReport] = useState(null);

  const filtered = useMemo(() => {
    return labReports.filter(
      (r) =>
        r.patientName.toLowerCase().includes(query.toLowerCase()) ||
        r.testName.toLowerCase().includes(query.toLowerCase()) ||
        r.id.toLowerCase().includes(query.toLowerCase())
    );
  }, [labReports, query]);

  const columns = [
    { key: 'id', label: 'Report ID', sortable: true },
    {
      key: 'patientName',
      label: 'Patient',
      sortable: true,
      render: (row) => (
        <div>
          <p className="font-semibold text-[#16324F]">{row.patientName}</p>
          <p className="text-xs text-[#64748B]">{row.patientId}</p>
        </div>
      ),
    },
    { key: 'testName', label: 'Test Name', sortable: true },
    {
      key: 'uploadedAt',
      label: 'Upload Date',
      sortable: true,
      render: (row) => formatDate(row.uploadedAt),
    },
    {
      key: 'verificationStatus',
      label: 'Status',
      render: (row) => <StatusBadge status={row.verificationStatus} />,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-1.5">
          <Button size="sm" variant="outline" onClick={() => setPreviewReport(row)}>
            <Eye className="h-3.5 w-3.5" />
            Preview
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={async () => {
              if (isLiveMode && row._id && row.hasFile) {
                try {
                  await downloadAuthorizedFile(`/reports/${row._id}/download`, row.fileName);
                } catch (err) {
                  toast.error(err.message);
                }
                return;
              }
              downloadDemoFile(
                row.fileName,
                `NIROGSETU LAB REPORT\nID: ${row.id}\nPatient: ${row.patientName}\nTest: ${row.testName}\nSummary: ${row.summaryNotes}`
              );
            }}
          >
            <Download className="h-3.5 w-3.5" />
            {isLiveMode && row.hasFile ? 'Download' : 'Demo File'}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[{ label: 'Laboratory Portal', to: '/lab' }, { label: 'Report History' }]}
      />

      <Card className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-[#16324F]">Uploaded Diagnostic Reports</h2>
            <p className="text-xs text-[#64748B]">Archive of verified patient test reports</p>
          </div>
          <div className="w-full sm:w-72">
            <SearchInput value={query} onChange={setQuery} placeholder="Search reports..." />
          </div>
        </div>

        <DataTable columns={columns} data={filtered} />
      </Card>

      <Modal
        open={Boolean(previewReport)}
        onClose={() => setPreviewReport(null)}
        title={previewReport?.testName || ''}
        subtitle={
          previewReport
            ? `${previewReport.patientName} • Uploaded ${formatDate(previewReport.uploadedAt)}`
            : ''
        }
      >
        {previewReport && (
          <div className="space-y-3 text-xs">
            <div className="flex justify-between rounded-xl bg-slate-50 p-3">
              <span>
                <strong>File:</strong> {previewReport.fileName}
              </span>
              <StatusBadge status={previewReport.verificationStatus} />
            </div>
            <p className="rounded-xl border border-slate-200 p-3.5 leading-relaxed text-[#1E293B]">
              {previewReport.summaryNotes}
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
