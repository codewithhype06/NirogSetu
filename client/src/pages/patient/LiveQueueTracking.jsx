import { useEffect, useRef, useState } from 'react';
import { Activity, Clock, Play, Radio, Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAppData } from '../../context/AppDataContext';
import { TODAY_ISO } from '../../mocks/mockDb';
import socketClient from '../../api/socketClient';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Card, CardHeader } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';

export function LiveQueueTracking() {
  const { user } = useAuth();
  const { appointments, callNextPatient } = useAppData();
  const patientId = user?.entityId || 'PAT-1001';

  const [autoSimulate, setAutoSimulate] = useState(false);
  const [lastSocketSync, setLastSocketSync] = useState('Connected to mock Socket.IO channel');

  const todayPatientApt = appointments.find(
    (a) => a.patientId === patientId && a.date === TODAY_ISO && a.status !== 'Cancelled'
  );

  const doctorQueue = todayPatientApt
    ? appointments
        .filter(
          (a) =>
            a.doctorId === todayPatientApt.doctorId &&
            a.date === TODAY_ISO &&
            a.status !== 'Cancelled'
        )
        .sort((a, b) => a.tokenNumber.localeCompare(b.tokenNumber))
    : [];

  const serving = doctorQueue.find((a) => a.queueStatus === 'In Consultation');
  const completedCount = doctorQueue.filter((a) => a.queueStatus === 'Completed').length;
  const aheadCount = todayPatientApt
    ? doctorQueue.filter(
        (a) =>
          (a.queueStatus === 'Waiting' || a.queueStatus === 'In Consultation') &&
          a.tokenNumber < todayPatientApt.tokenNumber
      ).length
    : 0;
  const estWaitMins = todayPatientApt?.queueStatus === 'In Consultation' ? 0 : aheadCount * 15;
  const progressPct = doctorQueue.length
    ? Math.round((completedCount / doctorQueue.length) * 100)
    : 0;

  useEffect(() => {
    socketClient.connect();
    const unsub = socketClient.on('queue:updated', () => {
      setLastSocketSync(`Queue event received at ${new Date().toLocaleTimeString()}`);
    });
    return () => unsub();
  }, []);

  const callNextRef = useRef(callNextPatient);
  useEffect(() => {
    callNextRef.current = callNextPatient;
  });
  const todayDoctorId = todayPatientApt?.doctorId;

  useEffect(() => {
    if (!autoSimulate || !todayDoctorId) return undefined;
    const timer = setInterval(() => {
      callNextRef.current(todayDoctorId, TODAY_ISO);
    }, 6000);
    return () => clearInterval(timer);
  }, [autoSimulate, todayDoctorId]);

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'Patient Portal', to: '/patient' }, { label: 'Live Queue Tracking' }]} />

      {!todayPatientApt ? (
        <EmptyState
          icon={Clock}
          title="No active OPD queue for today"
          description="Book a consultation for today to track your live digital token and waiting time."
        />
      ) : (
        <>
          {/* Hero Token Display */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <Card className="bg-[#16324F] text-white border-none lg:col-span-2">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-teal-300">
                    <Radio className="h-3.5 w-3.5 animate-pulse" />
                    {lastSocketSync}
                  </span>
                  <h2 className="mt-3 text-xl font-bold">{todayPatientApt.doctorName}</h2>
                  <p className="text-xs text-slate-300">
                    {todayPatientApt.department} • Scheduled Slot: {todayPatientApt.time}
                  </p>
                </div>
                <StatusBadge status={todayPatientApt.queueStatus} />
              </div>

              <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div className="rounded-xl bg-white/10 p-4">
                  <p className="text-[11px] uppercase tracking-wide text-slate-300">Your Token</p>
                  <p className="mt-1 text-2xl font-extrabold text-teal-300">
                    {todayPatientApt.tokenNumber}
                  </p>
                </div>
                <div className="rounded-xl bg-white/10 p-4">
                  <p className="text-[11px] uppercase tracking-wide text-slate-300">Now Serving</p>
                  <p className="mt-1 text-2xl font-extrabold text-white">
                    {serving?.tokenNumber || '—'}
                  </p>
                </div>
                <div className="rounded-xl bg-white/10 p-4">
                  <p className="text-[11px] uppercase tracking-wide text-slate-300">Patients Ahead</p>
                  <p className="mt-1 text-2xl font-extrabold text-amber-300">{aheadCount}</p>
                </div>
                <div className="rounded-xl bg-white/10 p-4">
                  <p className="text-[11px] uppercase tracking-wide text-slate-300">Est. Wait Time</p>
                  <p className="mt-1 text-2xl font-extrabold text-white">{estWaitMins}m</p>
                </div>
              </div>

              <div className="mt-6">
                <div className="flex items-center justify-between text-xs text-slate-300 mb-1.5">
                  <span>OPD Queue Progress ({completedCount}/{doctorQueue.length} completed)</span>
                  <span className="font-bold text-teal-300">{progressPct}%</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-white/15 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#0D9488] transition-all duration-500"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            </Card>

            {/* Demo Socket Simulation Controls */}
            <Card className="flex flex-col justify-between">
              <div>
                <CardHeader
                  title="Demo Live Updates"
                  subtitle="Socket.IO-ready event simulation"
                />
                <p className="text-xs text-[#64748B] leading-relaxed">
                  In Phase 2, real-time queue events stream over Socket.IO whenever the doctor calls
                  the next token. Use these controls to demonstrate live token progression now.
                </p>
              </div>
              <div className="mt-5 space-y-2.5">
                <Button
                  className="w-full"
                  onClick={() => callNextPatient(todayPatientApt.doctorId, TODAY_ISO)}
                >
                  <Play className="h-4 w-4" />
                  Simulate Next Token Call
                </Button>
                <Button
                  variant={autoSimulate ? 'danger' : 'outline'}
                  className="w-full"
                  onClick={() => setAutoSimulate((s) => !s)}
                >
                  <Activity className="h-4 w-4" />
                  {autoSimulate ? 'Stop Auto-Simulation (6s)' : 'Start Auto-Simulation (6s)'}
                </Button>
              </div>
            </Card>
          </div>

          {/* Live OPD Queue Board */}
          <Card>
            <CardHeader
              title="Today's OPD Token Board"
              subtitle={`Department: ${todayPatientApt.department}`}
              action={
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B]">
                  <Users className="h-4 w-4 text-[#0D9488]" />
                  {doctorQueue.length} Tokens Today
                </span>
              }
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {doctorQueue.map((item) => {
                const isMine = item.id === todayPatientApt.id;
                return (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between rounded-xl border p-3.5 ${
                      isMine
                        ? 'border-[#0D9488] bg-teal-50/70'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-extrabold text-[#16324F]">
                          {item.tokenNumber}
                        </span>
                        {isMine && (
                          <span className="rounded bg-[#0D9488] px-1.5 py-0.5 text-[10px] font-bold text-white">
                            YOU
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-[#64748B]">Slot: {item.time}</p>
                    </div>
                    <StatusBadge status={item.queueStatus} />
                  </div>
                );
              })}
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
