import { useState } from 'react';
import { toast } from 'sonner';
import { FileCheck2, FileUp } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAppData } from '../../context/AppDataContext';
import { LAB_TEST_CATALOG, TODAY_ISO } from '../../mocks/mockDb';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Card, CardHeader } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { FormField, Input, Select, Textarea } from '../../components/forms/FormControls';

export function ReportManagement() {
  const { user } = useAuth();
  const { patients, labRequests, uploadLabReport } = useAppData();

  const pendingRequests = labRequests.filter((r) => r.status !== 'Report Uploaded');

  const [requestId, setRequestId] = useState(pendingRequests[0]?.id || '');
  const [patientId, setPatientId] = useState(pendingRequests[0]?.patientId || patients[0]?.id || 'PAT-1001');
  const [testName, setTestName] = useState(pendingRequests[0]?.testName || LAB_TEST_CATALOG[0].name);
  const [testDate, setTestDate] = useState(TODAY_ISO);
  const [verificationStatus, setVerificationStatus] = useState('Verified by Pathologist');
  const [summaryNotes, setSummaryNotes] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);

  const handleRequestSelect = (reqId) => {
    setRequestId(reqId);
    const match = labRequests.find((r) => r.id === reqId);
    if (match) {
      setPatientId(match.patientId);
      setTestName(match.testName);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await uploadLabReport({
        requestId: requestId || null,
        patientId,
        testName,
        testDate,
        file: selectedFile,
        fileName: selectedFile?.name || `${testName.replace(/\s+/g, '_')}_Demo.pdf`,
        summaryNotes: summaryNotes.trim() || 'All parameters verified within clinical thresholds.',
        verificationStatus,
        uploadedBy: user?.name || 'Siddharth Verma',
      });
      setSummaryNotes('');
      setSelectedFile(null);
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[{ label: 'Laboratory Portal', to: '/lab' }, { label: 'Report Management' }]}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Upload Diagnostic Report (Frontend Preview)"
            subtitle="Local PDF selection & demo verification — no files are uploaded to public cloud services."
          />
          <form onSubmit={handleSubmit} className="space-y-4">
            <FormField label="Link Pending Lab Request (Optional)">
              <Select value={requestId} onChange={(e) => handleRequestSelect(e.target.value)}>
                <option value="">— Standalone / Direct Upload —</option>
                {pendingRequests.map((req) => (
                  <option key={req.id} value={req.id}>
                    {req.id} • {req.patientName} — {req.testName} ({req.status})
                  </option>
                ))}
              </Select>
            </FormField>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Patient" required>
                <Select value={patientId} onChange={(e) => setPatientId(e.target.value)}>
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.id})
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField label="Diagnostic Test" required>
                <Select value={testName} onChange={(e) => setTestName(e.target.value)}>
                  {LAB_TEST_CATALOG.map((t) => (
                    <option key={t.id} value={t.name}>
                      {t.name}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField label="Test Date" required>
                <Input
                  type="date"
                  value={testDate}
                  max={TODAY_ISO}
                  onChange={(e) => setTestDate(e.target.value)}
                  required
                />
              </FormField>
              <FormField label="Verification Status" required>
                <Select
                  value={verificationStatus}
                  onChange={(e) => setVerificationStatus(e.target.value)}
                >
                  <option value="Verified by Pathologist">Verified by Pathologist</option>
                  <option value="Pending Pathologist Sign-off">Pending Pathologist Sign-off</option>
                </Select>
              </FormField>
            </div>

            <FormField
              label="Select Report PDF (Demo Preview Only)"
              hint="Selected file stays in browser memory only."
            >
              <Input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg"
                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
              />
            </FormField>

            <FormField label="Result Summary & Pathologist Notes" required>
              <Textarea
                rows={3}
                value={summaryNotes}
                onChange={(e) => setSummaryNotes(e.target.value)}
                placeholder="Enter key findings, reference flags, and clinical comments..."
                required
              />
            </FormField>

            <div className="flex justify-end">
              <Button type="submit">
                <FileUp className="h-4 w-4" />
                Publish Report to Patient & Doctor
              </Button>
            </div>
          </form>
        </Card>

        <Card>
          <CardHeader title="File Preview Box" subtitle="Selected report metadata" />
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center space-y-2">
            <FileCheck2 className="mx-auto h-10 w-10 text-[#0D9488]" />
            <p className="text-sm font-bold text-[#16324F]">
              {selectedFile ? selectedFile.name : 'No PDF selected yet'}
            </p>
            <p className="text-xs text-[#64748B]">
              {selectedFile
                ? `${Math.round(selectedFile.size / 1024)} KB • Ready for demo preview`
                : 'Choose a local PDF or submit with auto-generated demo filename.'}
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
