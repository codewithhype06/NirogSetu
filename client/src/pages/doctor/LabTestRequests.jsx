import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FlaskConical, Send } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { useAppData } from '../../context/AppDataContext';
import { LAB_TEST_CATALOG } from '../../mocks/mockDb';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Card, CardHeader } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { SearchInput } from '../../components/common/SearchInput';
import { StatusBadge } from '../../components/common/StatusBadge';
import { FormField, Select, Textarea } from '../../components/forms/FormControls';
import { DataTable } from '../../components/tables/DataTable';

export function LabTestRequests() {
  const [searchParams] = useSearchParams();
  const initialPatientId = searchParams.get('patientId') || 'PAT-1001';

  const { user } = useAuth();
  const { patients, labRequests, createLabRequest } = useAppData();

  const [patientId, setPatientId] = useState(initialPatientId);
  const [searchTest, setSearchTest] = useState('');
  const [selectedTests, setSelectedTests] = useState([]);
  const [priority, setPriority] = useState('Routine');
  const [instructions, setInstructions] = useState('');

  const filteredCatalog = useMemo(
    () =>
      LAB_TEST_CATALOG.filter(
        (t) =>
          t.name.toLowerCase().includes(searchTest.toLowerCase()) ||
          t.category.toLowerCase().includes(searchTest.toLowerCase())
      ),
    [searchTest]
  );

  const toggleTest = (name) => {
    setSelectedTests((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name]
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!selectedTests.length) {
      toast.error('Select at least one laboratory test.');
      return;
    }
    createLabRequest({
      patientId,
      doctorId: user?.entityId || 'DOC-201',
      doctorName: user?.name || 'Dr. Ananya Rao',
      tests: selectedTests,
      priority,
      instructions,
    });
    setSelectedTests([]);
    setInstructions('');
  };

  const columns = [
    { key: 'id', label: 'Request ID', sortable: true },
    { key: 'patientName', label: 'Patient', sortable: true },
    { key: 'testName', label: 'Test Name', sortable: true },
    {
      key: 'requestDate',
      label: 'Requested On',
      render: (row) => formatDate(row.requestDate),
    },
    {
      key: 'priority',
      label: 'Priority',
      render: (row) => <StatusBadge status={row.priority} />,
    },
    {
      key: 'status',
      label: 'Report Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
  ];

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[{ label: 'Doctor Portal', to: '/doctor' }, { label: 'Laboratory Test Requests' }]}
      />

      <Card>
        <CardHeader
          title="Order Diagnostic Tests"
          subtitle="Select tests to dispatch directly to Central Diagnostics Lab"
        />
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <FormField label="Select Patient" required>
              <Select value={patientId} onChange={(e) => setPatientId(e.target.value)}>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.id})
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField label="Priority">
              <Select value={priority} onChange={(e) => setPriority(e.target.value)}>
                <option value="Routine">Routine</option>
                <option value="Urgent">Urgent</option>
              </Select>
            </FormField>
            <FormField label="Search Lab Catalog">
              <SearchInput
                value={searchTest}
                onChange={setSearchTest}
                placeholder="Search CBC, Lipid, ECG..."
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {filteredCatalog.map((test) => {
              const checked = selectedTests.includes(test.name);
              return (
                <button
                  key={test.id}
                  type="button"
                  onClick={() => toggleTest(test.name)}
                  className={`rounded-xl border p-3 text-left transition-all cursor-pointer ${
                    checked
                      ? 'border-[#0D9488] bg-teal-50/70 ring-2 ring-[#0D9488]/20'
                      : 'border-slate-200 bg-white hover:border-[#0D9488]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-bold text-[#16324F]">{test.name}</p>
                    <FlaskConical
                      className={`h-4 w-4 shrink-0 ${checked ? 'text-[#0D9488]' : 'text-slate-400'}`}
                    />
                  </div>
                  <p className="mt-1 text-[11px] text-[#64748B]">
                    {test.category} • {test.turnaround} • {formatCurrency(test.price)}
                  </p>
                </button>
              );
            })}
          </div>

          <FormField label="Sample / Fasting Instructions">
            <Textarea
              rows={2}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="e.g. 10-12 hours fasting sample required before 9 AM"
            />
          </FormField>

          <div className="flex items-center justify-between">
            <span className="text-xs text-[#64748B]">
              Selected tests: <strong className="text-[#16324F]">{selectedTests.length}</strong>
            </span>
            <Button type="submit">
              <Send className="h-4 w-4" />
              Submit Lab Request
            </Button>
          </div>
        </form>
      </Card>

      <Card>
        <CardHeader
          title="Previous Lab Requests & Status"
          subtitle="Live tracking synchronized with Laboratory Portal"
        />
        <DataTable columns={columns} data={labRequests} />
      </Card>
    </div>
  );
}
