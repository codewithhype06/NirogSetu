import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Download, Eye, FileHeart, Plus, Upload } from 'lucide-react';
import { downloadAuthorizedFile } from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import { useAppData } from '../../context/AppDataContext';
import { TODAY_ISO } from '../../mocks/mockDb';
import { formatDate } from '../../utils/formatters';
import { downloadDemoFile } from '../../utils/downloadDemo';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Card } from '../../components/common/Card';
import { Tabs } from '../../components/common/Tabs';
import { SearchInput } from '../../components/common/SearchInput';
import { Button } from '../../components/common/Button';
import { EmptyState } from '../../components/common/EmptyState';
import { Modal } from '../../components/common/Modal';
import { FormField, Input, Select, Textarea } from '../../components/forms/FormControls';

export function DigitalHealthLocker() {
  const { user } = useAuth();
  const {
    isLiveMode,
    patients,
    prescriptions,
    labReports,
    consultations,
    healthDocuments,
    addHealthDocument,
  } = useAppData();

  const patientId = user?.entityId || user?.id || 'PAT-1001';
  const patient = patients.find((p) => p.id === patientId || p.userId === user?.id) || patients[0];

  const [tab, setTab] = useState('history');
  const [query, setQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [previewItem, setPreviewItem] = useState(null);
  const [uploadOpen, setUploadOpen] = useState(false);

  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadCategory, setUploadCategory] = useState('Uploaded Medical Documents');
  const [uploadNotes, setUploadNotes] = useState('');
  const [uploadFile, setUploadFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const records = useMemo(() => {
    const matchesOwner = (id) =>
      !isLiveMode ? id === patientId : id === user?.id || id === patientId || !patientId;

    const historyRecords = [
      ...healthDocuments
        .filter((d) => matchesOwner(d.patientId) && d.category === 'Medical History')
        .map((d) => ({
          id: d.id,
          title: d.title,
          category: 'Medical History',
          date: d.date,
          subtitle: d.source,
          summary: d.notes,
          fileName: d.fileName,
          downloadPath: isLiveMode ? `/patients/documents/${d.id}/download` : null,
        })),
      ...(patient
        ? [
            {
              id: 'HIST-BASE-01',
              title: 'Allergies & Chronic Conditions Summary',
              category: 'Medical History',
              date: patient.registeredAt || TODAY_ISO,
              subtitle: `Blood Group ${patient.bloodGroup || 'N/A'}`,
              summary: `Allergies: ${(patient.allergies || []).join(', ') || 'None'}. Conditions: ${(patient.chronicConditions || []).join(', ') || 'None'}.`,
              fileName: 'Baseline_Medical_History.txt',
              downloadPath: null,
            },
          ]
        : []),
    ];

    const rxRecords = prescriptions
      .filter((rx) => matchesOwner(rx.patientId))
      .map((rx) => ({
        id: rx.id,
        title: `Prescription ${rx.id} — ${rx.diagnosis}`,
        category: 'Prescriptions',
        date: rx.date,
        subtitle: `${rx.doctorName} (${rx.department})`,
        summary: (rx.medicines || []).map((m) => `${m.name} (${m.dosage}, ${m.frequency})`).join(' | '),
        fileName: `${rx.id}_Prescription.txt`,
        downloadPath: null,
      }));

    const reportRecords = labReports
      .filter((r) => matchesOwner(r.patientId))
      .map((r) => ({
        id: r.id,
        title: r.testName,
        category: 'Laboratory Reports',
        date: r.testDate,
        subtitle: `Requested by ${r.doctorName} • ${r.verificationStatus}`,
        summary: r.summaryNotes,
        fileName: r.fileName,
        downloadPath: isLiveMode && r._id && r.hasFile ? `/reports/${r._id}/download` : null,
      }));

    const consultRecords = consultations
      .filter((c) => matchesOwner(c.patientId))
      .map((c) => ({
        id: c.id,
        title: c.diagnosis,
        category: 'Consultation History',
        date: c.date,
        subtitle: `${c.doctorName} • ${c.department}`,
        summary: `Complaint: ${c.chiefComplaint}. Observations: ${c.observations}. Instructions: ${c.instructions}`,
        fileName: `${c.id}_Consultation_Summary.txt`,
        downloadPath: null,
      }));

    const uploadedRecords = healthDocuments
      .filter((d) => matchesOwner(d.patientId) && d.category === 'Uploaded Medical Documents')
      .map((d) => ({
        id: d.id,
        title: d.title,
        category: 'Uploaded Medical Documents',
        date: d.date,
        subtitle: d.source,
        summary: d.notes,
        fileName: d.fileName,
        downloadPath: isLiveMode ? `/patients/documents/${d.id}/download` : null,
      }));

    const map = {
      history: historyRecords,
      prescriptions: rxRecords,
      reports: reportRecords,
      consultations: consultRecords,
      uploads: uploadedRecords,
    };

    return (map[tab] || []).filter((item) => {
      const q = query.toLowerCase();
      const matchesQ =
        (item.title || '').toLowerCase().includes(q) ||
        (item.subtitle || '').toLowerCase().includes(q) ||
        (item.summary || '').toLowerCase().includes(q);
      const matchesDate = !dateFilter || item.date === dateFilter;
      return matchesQ && matchesDate;
    });
  }, [tab, query, dateFilter, healthDocuments, prescriptions, labReports, consultations, patient, patientId, isLiveMode, user]);

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!uploadTitle.trim()) return;
    setUploading(true);
    try {
      await addHealthDocument({
        patientId,
        title: uploadTitle.trim(),
        category: uploadCategory,
        date: TODAY_ISO,
        file: uploadFile,
        fileName: uploadFile?.name || `${uploadTitle.trim().replace(/\s+/g, '_')}.pdf`,
        notes: uploadNotes || (isLiveMode ? '' : 'Added in demo health locker.'),
      });
      setUploadTitle('');
      setUploadNotes('');
      setUploadFile(null);
      setUploadOpen(false);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (item) => {
    if (item.downloadPath) {
      try {
        await downloadAuthorizedFile(item.downloadPath, item.fileName);
      } catch (err) {
        toast.error(err.message);
      }
      return;
    }
    downloadDemoFile(
      item.fileName || `${item.id}.txt`,
      `NIROGSETU HEALTH LOCKER DOCUMENT\nTitle: ${item.title}\nCategory: ${item.category}\nDate: ${item.date}\nDetails: ${item.subtitle}\n\n${item.summary}\n`
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Breadcrumbs items={[{ label: 'Patient Portal', to: '/patient' }, { label: 'Digital Health Locker' }]} />
        <Button onClick={() => setUploadOpen(true)}>
          <Upload className="h-4 w-4" />
          {isLiveMode ? 'Upload Document' : 'Upload Demo Document'}
        </Button>
      </div>

      <Card className="space-y-4">
        <Tabs
          activeTab={tab}
          onChange={setTab}
          tabs={[
            { id: 'history', label: 'Medical History' },
            { id: 'prescriptions', label: 'Prescriptions' },
            { id: 'reports', label: 'Laboratory Reports' },
            { id: 'consultations', label: 'Consultation History' },
            { id: 'uploads', label: 'Uploaded Documents' },
          ]}
        />

        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="flex-1">
            <SearchInput
              value={query}
              onChange={setQuery}
              placeholder="Search locker documents, diagnosis, doctor..."
            />
          </div>
          <div className="flex items-center gap-2">
            <Input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="w-44"
            />
            {dateFilter && (
              <Button variant="ghost" size="sm" onClick={() => setDateFilter('')}>
                Clear Date
              </Button>
            )}
          </div>
        </div>

        {!records.length ? (
          <EmptyState
            icon={FileHeart}
            title="No records in this section"
            description="Adjust search filters or upload a medical document."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {records.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 hover:border-[#0D9488]/60 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-[#0D9488]">
                      {item.category}
                    </span>
                    <span className="text-xs text-[#64748B]">{formatDate(item.date)}</span>
                  </div>
                  <h4 className="mt-2 font-bold text-[#16324F]">{item.title}</h4>
                  <p className="text-xs font-medium text-[#64748B]">{item.subtitle}</p>
                  <p className="mt-2 text-xs text-[#1E293B] line-clamp-2">{item.summary}</p>
                </div>

                <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3">
                  <Button variant="outline" size="sm" onClick={() => setPreviewItem(item)}>
                    <Eye className="h-3.5 w-3.5" />
                    Preview
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => handleDownload(item)}>
                    <Download className="h-3.5 w-3.5" />
                    {item.downloadPath ? 'Download' : 'Download Summary'}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Modal
        open={Boolean(previewItem)}
        onClose={() => setPreviewItem(null)}
        title={previewItem?.title || ''}
        subtitle={previewItem ? `${previewItem.category} • ${formatDate(previewItem.date)}` : ''}
      >
        {previewItem && (
          <div className="space-y-3 text-sm">
            <p className="text-xs font-semibold text-[#0D9488]">{previewItem.subtitle}</p>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-xs leading-relaxed text-[#1E293B]">
              {previewItem.summary}
            </div>
            <p className="text-[11px] text-[#64748B]">
              File: <code>{previewItem.fileName}</code>
              {isLiveMode ? ' (Stored securely in private backend storage).' : ' (Frontend preview only).'}
            </p>
          </div>
        )}
      </Modal>

      <Modal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title={isLiveMode ? 'Upload Medical Document' : 'Add Demo Medical Document'}
        subtitle={
          isLiveMode
            ? 'PDF, PNG, or JPEG up to 5 MB stored privately in your account.'
            : 'Simulates uploading a file to your Digital Health Locker'
        }
      >
        <form onSubmit={handleUploadSubmit} className="space-y-4">
          <FormField label="Document Title" required>
            <Input
              value={uploadTitle}
              onChange={(e) => setUploadTitle(e.target.value)}
              placeholder="e.g. Chest X-Ray Summary"
              required
            />
          </FormField>
          <FormField label="Category">
            <Select value={uploadCategory} onChange={(e) => setUploadCategory(e.target.value)}>
              <option value="Uploaded Medical Documents">Uploaded Medical Documents</option>
              <option value="Medical History">Medical History</option>
            </Select>
          </FormField>
          <FormField label="Select File (PDF, PNG, JPEG)">
            <Input
              type="file"
              accept=".pdf,.png,.jpg,.jpeg"
              onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
            />
          </FormField>
          <FormField label="Notes">
            <Textarea
              rows={2}
              value={uploadNotes}
              onChange={(e) => setUploadNotes(e.target.value)}
              placeholder="Key clinical context..."
            />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setUploadOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={uploading}>
              <Plus className="h-4 w-4" />
              {uploading ? 'Uploading...' : 'Save to Locker'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
