import { useState } from 'react';
import { Eye, FileText, Printer } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAppData } from '../../context/AppDataContext';
import { formatDate } from '../../utils/formatters';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Logo } from '../../components/common/Logo';
import { Modal } from '../../components/common/Modal';
import { EmptyState } from '../../components/common/EmptyState';

export function PatientPrescriptions() {
  const { user } = useAuth();
  const { prescriptions } = useAppData();
  const patientId = user?.entityId || 'PAT-1001';
  const myRx = prescriptions.filter((rx) => rx.patientId === patientId);
  const [selectedRx, setSelectedRx] = useState(null);

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'Patient Portal', to: '/patient' }, { label: 'Prescriptions' }]} />

      {!myRx.length ? (
        <EmptyState
          icon={FileText}
          title="No prescriptions found"
          description="Prescriptions issued by your doctor during OPD consultations will appear here."
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {myRx.map((rx) => (
            <Card key={rx.id} className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <span className="rounded-md bg-teal-50 px-2 py-0.5 text-xs font-bold text-[#0D9488]">
                    {rx.id}
                  </span>
                  <h3 className="mt-1.5 text-base font-bold text-[#16324F]">{rx.doctorName}</h3>
                  <p className="text-xs text-[#64748B]">
                    {rx.department} • Consulted on {formatDate(rx.date)}
                  </p>
                </div>
                <div className="text-right text-xs">
                  <p className="text-[#64748B]">Next Visit</p>
                  <p className="font-bold text-[#16324F]">{formatDate(rx.nextVisitDate)}</p>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-[#64748B]">Diagnosis</p>
                <p className="text-sm font-semibold text-[#1E293B]">{rx.diagnosis}</p>
              </div>

              <div className="space-y-2">
                {rx.medicines.map((med, i) => (
                  <div key={i} className="rounded-xl bg-slate-50 p-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#16324F]">{med.name}</span>
                      <span className="font-semibold text-[#0D9488]">{med.duration}</span>
                    </div>
                    <p className="mt-1 text-[#64748B]">
                      {med.dosage} • {med.frequency} — {med.instructions}
                    </p>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
                <Button variant="outline" size="sm" onClick={() => setSelectedRx(rx)}>
                  <Eye className="h-3.5 w-3.5" />
                  Detail & Print View
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Print-Friendly Prescription Modal */}
      <Modal
        open={Boolean(selectedRx)}
        onClose={() => setSelectedRx(null)}
        title={`Digital Prescription ${selectedRx?.id || ''}`}
        size="lg"
        footer={
          <div className="flex gap-2 no-print">
            <Button variant="outline" onClick={() => setSelectedRx(null)}>
              Close
            </Button>
            <Button onClick={() => window.print()}>
              <Printer className="h-4 w-4" />
              Print Prescription
            </Button>
          </div>
        }
      >
        {selectedRx && (
          <div className="print-container space-y-5 rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <Logo showTagline />
              <div className="text-right text-xs">
                <p className="font-bold text-[#16324F]">{selectedRx.doctorName}</p>
                <p className="text-[#64748B]">{selectedRx.doctorQualification}</p>
                <p className="text-[#0D9488] font-semibold">{selectedRx.department}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3.5 text-xs sm:grid-cols-4">
              <div>
                <p className="text-[#64748B]">Patient</p>
                <p className="font-bold text-[#16324F]">{selectedRx.patientName}</p>
              </div>
              <div>
                <p className="text-[#64748B]">Rx ID</p>
                <p className="font-bold">{selectedRx.id}</p>
              </div>
              <div>
                <p className="text-[#64748B]">Date</p>
                <p className="font-semibold">{formatDate(selectedRx.date)}</p>
              </div>
              <div>
                <p className="text-[#64748B]">Next Visit</p>
                <p className="font-semibold text-[#0D9488]">{formatDate(selectedRx.nextVisitDate)}</p>
              </div>
            </div>

            <div>
              <p className="text-xs font-bold uppercase text-[#64748B]">Diagnosis</p>
              <p className="mt-1 text-sm font-semibold text-[#1E293B]">{selectedRx.diagnosis}</p>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-xs">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-3 py-2 text-left font-semibold text-[#64748B]">Medicine</th>
                    <th className="px-3 py-2 text-left font-semibold text-[#64748B]">Dosage</th>
                    <th className="px-3 py-2 text-left font-semibold text-[#64748B]">Frequency</th>
                    <th className="px-3 py-2 text-left font-semibold text-[#64748B]">Duration</th>
                    <th className="px-3 py-2 text-left font-semibold text-[#64748B]">Instructions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {selectedRx.medicines.map((m, idx) => (
                    <tr key={idx}>
                      <td className="px-3 py-2.5 font-semibold text-[#16324F]">{m.name}</td>
                      <td className="px-3 py-2.5">{m.dosage}</td>
                      <td className="px-3 py-2.5">{m.frequency}</td>
                      <td className="px-3 py-2.5">{m.duration}</td>
                      <td className="px-3 py-2.5 text-[#64748B]">{m.instructions}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {selectedRx.advice && (
              <div className="rounded-xl border border-teal-200 bg-teal-50/50 p-3.5 text-xs">
                <p className="font-bold text-[#16324F]">Additional Clinical Advice</p>
                <p className="mt-1 text-[#1E293B]">{selectedRx.advice}</p>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
