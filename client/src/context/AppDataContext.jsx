import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { toast } from 'sonner';
import axiosClient, { USE_MOCK_API } from '../api/axiosClient';
import { useAuth } from './AuthContext';
import {
  INITIAL_APPOINTMENTS,
  INITIAL_CARE_PLANS,
  INITIAL_CONSULTATIONS,
  INITIAL_DEPARTMENTS,
  INITIAL_DOCTORS,
  INITIAL_FAMILY_MEMBERS,
  INITIAL_HEALTH_DOCUMENTS,
  INITIAL_HOSPITALS,
  INITIAL_LAB_REPORTS,
  INITIAL_LAB_REQUESTS,
  INITIAL_LAB_STAFF,
  INITIAL_NOTIFICATIONS,
  INITIAL_PATIENTS,
  INITIAL_PRESCRIPTIONS,
  TODAY_ISO,
} from '../mocks/mockDb';
import {
  APT_STATUS_TO_API,
  LAB_STATUS_TO_API,
  mapAppointmentFromApi,
  mapConsultationFromApi,
  mapDepartmentFromApi,
  mapDoctorFromApi,
  mapFollowUpFromApi,
  mapHospitalFromApi,
  mapLabOrderFromApi,
  mapLabReportFromApi,
  mapNotificationFromApi,
  mapPatientFromApi,
  mapPrescriptionFromApi,
  QUEUE_STATUS_TO_API,
} from '../services/apiMappers';
import { generateTokenNumber } from '../utils/formatters';
import { queueService } from '../services/queueService';
import { notificationService } from '../services/notificationService';

const AppDataContext = createContext(null);

export function AppDataProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  const isLiveMode = !USE_MOCK_API;

  const [hospitals, setHospitals] = useState(isLiveMode ? [] : INITIAL_HOSPITALS);
  const [departments, setDepartments] = useState(isLiveMode ? [] : INITIAL_DEPARTMENTS);
  const [doctors, setDoctors] = useState(isLiveMode ? [] : INITIAL_DOCTORS);
  const [patients, setPatients] = useState(isLiveMode ? [] : INITIAL_PATIENTS);
  const [familyMembers, setFamilyMembers] = useState(isLiveMode ? [] : INITIAL_FAMILY_MEMBERS);
  const [labStaff, setLabStaff] = useState(isLiveMode ? [] : INITIAL_LAB_STAFF);
  const [appointments, setAppointments] = useState(isLiveMode ? [] : INITIAL_APPOINTMENTS);
  const [consultations, setConsultations] = useState(isLiveMode ? [] : INITIAL_CONSULTATIONS);
  const [prescriptions, setPrescriptions] = useState(isLiveMode ? [] : INITIAL_PRESCRIPTIONS);
  const [labRequests, setLabRequests] = useState(isLiveMode ? [] : INITIAL_LAB_REQUESTS);
  const [labReports, setLabReports] = useState(isLiveMode ? [] : INITIAL_LAB_REPORTS);
  const [healthDocuments, setHealthDocuments] = useState(isLiveMode ? [] : INITIAL_HEALTH_DOCUMENTS);
  const [carePlans, setCarePlans] = useState(isLiveMode ? [] : INITIAL_CARE_PLANS);
  const [notifications, setNotifications] = useState(isLiveMode ? [] : INITIAL_NOTIFICATIONS);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState(null);
  const [platformSettings, setPlatformSettings] = useState({
    platformName: 'NirogSetu Health Cloud',
    supportEmail: 'support@nirogsetu.demo',
    defaultSlotMinutes: 15,
    enableLiveQueueSimulation: !isLiveMode,
    maintenanceMode: false,
    allowSelfRegistration: true,
  });

  const safeFetch = async (fn) => {
    try {
      return await fn();
    } catch {
      return null;
    }
  };

  const refreshAll = useCallback(async () => {
    if (!isLiveMode || !isAuthenticated || !user) return;
    setDataLoading(true);
    setDataError(null);
    try {
      const role = user.role;
      const tasks = [
        safeFetch(() => axiosClient.get('/hospitals')).then((r) => {
          if (r?.items) setHospitals(r.items.map(mapHospitalFromApi));
        }),
        safeFetch(() => axiosClient.get('/departments')).then((r) => {
          if (r?.items) setDepartments(r.items.map(mapDepartmentFromApi));
        }),
        safeFetch(() => axiosClient.get('/doctors?limit=100')).then((r) => {
          if (r?.items) setDoctors(r.items.map(mapDoctorFromApi));
        }),
        safeFetch(() => axiosClient.get('/notifications?limit=50')).then((r) => {
          if (r?.items) setNotifications(r.items.map(mapNotificationFromApi));
        }),
      ];

      if (role === 'patient') {
        tasks.push(
          safeFetch(() => axiosClient.get('/patients/me')).then((r) => {
            if (r?.patient) {
              setPatients([mapPatientFromApi(r.patient)]);
              setFamilyMembers(
                (r.patient.familyMembers || []).map((m) => ({
                  id: m._id || m.id,
                  name: m.name,
                  relation: m.relation,
                  dob: m.dateOfBirth ? String(m.dateOfBirth).slice(0, 10) : '',
                  gender: m.gender || 'Other',
                  bloodGroup: m.bloodGroup || '',
                  phone: m.phone || '',
                  allergies: m.allergies || '',
                  notes: m.notes || '',
                }))
              );
            }
          }),
          safeFetch(() => axiosClient.get('/patients/me/documents')).then((r) => {
            if (r?.items) {
              setHealthDocuments(
                r.items.map((d) => ({
                  id: d._id,
                  patientId: d.patient,
                  title: d.title,
                  category: d.category,
                  date: d.date,
                  source: d.source,
                  fileName: d.fileStorage?.originalName || 'Document.pdf',
                  notes: d.notes || '',
                }))
              );
            }
          })
        );
      } else {
        tasks.push(
          safeFetch(() => axiosClient.get('/patients?limit=100')).then((r) => {
            if (r?.items) setPatients(r.items.map(mapPatientFromApi));
          })
        );
      }

      if (['patient', 'doctor', 'admin', 'superadmin'].includes(role)) {
        tasks.push(
          safeFetch(() => axiosClient.get('/appointments?limit=100')).then((r) => {
            if (r?.items) setAppointments(r.items.map(mapAppointmentFromApi));
          }),
          safeFetch(() => axiosClient.get('/consultations?limit=100')).then((r) => {
            if (r?.items) setConsultations(r.items.map(mapConsultationFromApi));
          }),
          safeFetch(() => axiosClient.get('/prescriptions?limit=100')).then((r) => {
            if (r?.items) setPrescriptions(r.items.map(mapPrescriptionFromApi));
          }),
          safeFetch(() => axiosClient.get('/follow-ups?limit=100')).then((r) => {
            if (r?.items) setCarePlans(r.items.map(mapFollowUpFromApi));
          })
        );
      }

      tasks.push(
        safeFetch(() => axiosClient.get('/lab/requests?limit=100')).then((r) => {
          if (r?.items) setLabRequests(r.items.map(mapLabOrderFromApi));
        }),
        safeFetch(() => axiosClient.get('/reports?limit=100')).then((r) => {
          if (r?.items) setLabReports(r.items.map(mapLabReportFromApi));
        })
      );

      if (role === 'admin') {
        tasks.push(
          safeFetch(() => axiosClient.get('/admin/staff')).then((r) => {
            if (r?.items) {
              setLabStaff(
                r.items.map((s) => ({
                  id: s._id || s.id,
                  name: s.name,
                  email: s.email,
                  role: 'Lab Technician',
                  status: s.status === 'active' ? 'Active' : 'Inactive',
                }))
              );
            }
          })
        );
      }

      if (role === 'superadmin') {
        tasks.push(
          safeFetch(() => axiosClient.get('/super-admin/hospitals?limit=100')).then((r) => {
            if (r?.items) setHospitals(r.items.map(mapHospitalFromApi));
          }),
          safeFetch(() => axiosClient.get('/super-admin/settings')).then((r) => {
            if (r?.settings) {
              setPlatformSettings((prev) => ({
                ...prev,
                platformName: r.settings.platformName,
                supportEmail: r.settings.supportEmail,
                defaultSlotMinutes: r.settings.defaultSlotMinutes,
                maintenanceMode: r.settings.maintenanceMode,
                allowSelfRegistration: r.settings.allowSelfRegistration,
              }));
            }
          })
        );
      }

      await Promise.all(tasks);
    } catch (err) {
      setDataError(err.message);
    } finally {
      setDataLoading(false);
    }
  }, [isLiveMode, isAuthenticated, user]);

  useEffect(() => {
    if (isLiveMode && isAuthenticated) {
      refreshAll();
    } else if (isLiveMode && !isAuthenticated) {
      setAppointments([]);
      setConsultations([]);
      setPrescriptions([]);
      setLabRequests([]);
      setLabReports([]);
      setCarePlans([]);
      setNotifications([]);
      setPatients([]);
      setHealthDocuments([]);
      setFamilyMembers([]);
    }
  }, [isLiveMode, isAuthenticated, refreshAll]);

  const pushNotification = ({ type = 'appointment', title, message, roleTarget = 'all' }) => {
    const item = {
      id: `NTF-${Date.now()}-${Math.floor(Math.random() * 100)}`,
      type,
      title,
      message,
      timestamp: 'Just now',
      read: false,
      roleTarget,
    };
    setNotifications((prev) => [item, ...prev]);
    notificationService.emitNotification(item);
  };

  // --- Notifications ---
  const markNotificationRead = async (id) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    if (isLiveMode) {
      await safeFetch(() => axiosClient.patch(`/notifications/${id}/read`));
    }
  };

  const markAllNotificationsRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    if (isLiveMode) {
      await safeFetch(() => axiosClient.patch('/notifications/read-all'));
    }
  };

  // --- Patient & Family ---
  const updatePatientProfile = async (patientId, updates) => {
    if (isLiveMode) {
      const genderMap = { Male: 'male', Female: 'female', Other: 'other' };
      const payload = {
        ...(updates.name ? { name: updates.name } : {}),
        ...(updates.dob ? { dateOfBirth: updates.dob } : {}),
        ...(updates.gender ? { gender: genderMap[updates.gender] || 'prefer_not_to_say' } : {}),
        ...(updates.bloodGroup ? { bloodGroup: updates.bloodGroup } : {}),
        ...(updates.phone !== undefined ? { phone: updates.phone } : {}),
        ...(updates.emergencyContactName !== undefined ? { emergencyContactName: updates.emergencyContactName } : {}),
        ...(updates.emergencyContactPhone !== undefined ? { emergencyContactPhone: updates.emergencyContactPhone } : {}),
        ...(typeof updates.address === 'string' ? { address: { line1: updates.address } } : {}),
      };
      const path = user?.role === 'patient' ? '/patients/me' : `/patients/${patientId}`;
      const res = await axiosClient.patch(path, payload);
      const mapped = mapPatientFromApi(res.patient);
      setPatients((prev) => prev.map((p) => (p.id === mapped.id ? mapped : p)));
      toast.success('Patient profile saved to database');
      return mapped;
    }
    setPatients((prev) => prev.map((p) => (p.id === patientId ? { ...p, ...updates } : p)));
    toast.success('Patient profile updated');
    return null;
  };

  const togglePatientStatus = async (patientId) => {
    if (isLiveMode) {
      const current = patients.find((p) => p.id === patientId);
      const next = current?.status === 'Active' ? 'inactive' : 'active';
      await axiosClient.patch(`/patients/${patientId}/status`, { status: next });
      setPatients((prev) =>
        prev.map((p) => (p.id === patientId ? { ...p, status: next === 'active' ? 'Active' : 'Inactive' } : p))
      );
      toast.success('Patient account status updated');
      return;
    }
    setPatients((prev) =>
      prev.map((p) =>
        p.id === patientId ? { ...p, status: p.status === 'Active' ? 'Inactive' : 'Active' } : p
      )
    );
    toast.success('Patient account status updated');
  };

  const saveFamilyMember = async (member) => {
    if (isLiveMode) {
      const res = await axiosClient.post('/patients/me/family', {
        name: member.name,
        relation: member.relation,
        dateOfBirth: member.dob || undefined,
        gender: member.gender === 'Male' ? 'male' : member.gender === 'Female' ? 'female' : 'other',
        bloodGroup: member.bloodGroup || undefined,
        phone: member.phone || undefined,
        allergies: member.allergies || undefined,
        notes: member.notes || undefined,
      });
      setFamilyMembers(
        (res.items || []).map((m) => ({
          id: m._id || m.id,
          name: m.name,
          relation: m.relation,
          dob: m.dateOfBirth ? String(m.dateOfBirth).slice(0, 10) : '',
          gender: m.gender || 'Other',
          bloodGroup: m.bloodGroup || '',
          phone: m.phone || '',
          allergies: m.allergies || '',
          notes: m.notes || '',
        }))
      );
      toast.success('Family member saved');
      return;
    }
    if (member.id) {
      setFamilyMembers((prev) => prev.map((m) => (m.id === member.id ? { ...m, ...member } : m)));
      toast.success('Family member updated');
    } else {
      const created = {
        ...member,
        id: `FAM-${Date.now()}`,
        primaryPatientId: 'PAT-1001',
        lastVisit: TODAY_ISO,
      };
      setFamilyMembers((prev) => [...prev, created]);
      toast.success('Family member added');
    }
  };

  const addHealthDocument = async (doc) => {
    if (isLiveMode) {
      const formData = new FormData();
      formData.append('title', doc.title);
      formData.append('category', doc.category || 'Uploaded Medical Documents');
      formData.append('date', doc.date || TODAY_ISO);
      formData.append('notes', doc.notes || '');
      if (doc.file) formData.append('file', doc.file);
      const res = await axiosClient.post('/patients/me/documents', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const created = {
        id: res.document._id,
        patientId: res.document.patient,
        title: res.document.title,
        category: res.document.category,
        date: res.document.date,
        source: res.document.source,
        fileName: res.document.fileStorage?.originalName || doc.fileName || 'Document.pdf',
        notes: res.document.notes || '',
      };
      setHealthDocuments((prev) => [created, ...prev]);
      toast.success('Document uploaded securely to your Health Locker');
      return created;
    }
    const created = {
      id: `DOCM-${Date.now()}`,
      patientId: doc.patientId || 'PAT-1001',
      title: doc.title,
      category: doc.category || 'Uploaded Medical Documents',
      date: doc.date || TODAY_ISO,
      source: 'Patient Upload',
      fileName: doc.fileName || 'Medical_Record_Demo.pdf',
      notes: doc.notes || 'Uploaded in frontend demo locker.',
    };
    setHealthDocuments((prev) => [created, ...prev]);
    toast.success('Document added to Digital Health Locker (demo)');
    return created;
  };

  // --- Appointments & Queue ---
  const bookAppointment = async ({ patientId, patientName, doctor, date, slot, reason }) => {
    if (isLiveMode) {
      const res = await axiosClient.post('/appointments', {
        doctorId: doctor.id,
        date,
        slotKey: slot.key,
        reason: reason || 'OPD Consultation',
        ...(user?.role === 'admin' ? { patientId } : {}),
      });
      const mapped = mapAppointmentFromApi(res.appointment);
      setAppointments((prev) => [mapped, ...prev]);
      toast.success(`Appointment confirmed! Token ${mapped.tokenNumber}`);
      refreshAll();
      return mapped;
    }
    const duplicate = appointments.some(
      (a) =>
        a.patientId === patientId &&
        a.doctorId === doctor.id &&
        a.date === date &&
        a.slotKey === slot.key &&
        a.status !== 'Cancelled'
    );
    if (duplicate) {
      throw new Error('Duplicate booking detected for this doctor, date, and time slot.');
    }

    const tokenNumber = generateTokenNumber(appointments.length);
    const created = {
      id: `APT-${5000 + appointments.length + 1}`,
      patientId,
      patientName,
      doctorId: doctor.id,
      doctorName: doctor.name,
      department: doctor.department,
      date,
      time: slot.label,
      slotKey: slot.key,
      tokenNumber,
      status: 'Confirmed',
      queueStatus: date === TODAY_ISO ? 'Waiting' : 'Scheduled',
      reason: reason || 'OPD Consultation',
      fee: doctor.fee,
      createdAt: TODAY_ISO,
    };

    setAppointments((prev) => [created, ...prev]);
    pushNotification({
      type: 'appointment',
      title: `Appointment Confirmed (${tokenNumber})`,
      message: `${doctor.name} on ${date} at ${slot.label}.`,
      roleTarget: 'all',
    });
    toast.success(`Appointment booked! Token ${tokenNumber}`);
    return created;
  };

  const updateAppointmentStatus = async (appointmentId, status, extra = {}) => {
    if (isLiveMode) {
      const apiStatus = APT_STATUS_TO_API[status] || status.toLowerCase();
      const res = await axiosClient.patch(`/appointments/${appointmentId}/status`, { status: apiStatus });
      const mapped = mapAppointmentFromApi(res.appointment);
      setAppointments((prev) => prev.map((a) => (a.id === mapped.id ? mapped : a)));
      toast.success(`Appointment marked as ${mapped.status}`);
      return mapped;
    }
    setAppointments((prev) =>
      prev.map((apt) => {
        if (apt.id !== appointmentId) return apt;
        let nextQueueStatus = apt.queueStatus;
        if (status === 'Cancelled' || status === 'Rejected') nextQueueStatus = 'Cancelled';
        if (status === 'Confirmed' && apt.date === TODAY_ISO && apt.queueStatus === 'Scheduled') {
          nextQueueStatus = 'Waiting';
        }
        return { ...apt, status, queueStatus: extra.queueStatus || nextQueueStatus, ...extra };
      })
    );
    if (status === 'Cancelled') {
      pushNotification({
        type: 'cancelled',
        title: 'Appointment Cancelled',
        message: `Appointment ${appointmentId} has been cancelled.`,
      });
    }
    toast.success(`Appointment marked as ${status}`);
    return null;
  };

  const rescheduleAppointment = async (appointmentId, newDate, newSlot) => {
    if (isLiveMode) {
      const res = await axiosClient.patch(`/appointments/${appointmentId}/reschedule`, {
        date: newDate,
        slotKey: newSlot.key,
      });
      const mapped = mapAppointmentFromApi(res.appointment);
      setAppointments((prev) => prev.map((a) => (a.id === mapped.id ? mapped : a)));
      toast.success(`Appointment rescheduled to ${newDate} at ${newSlot.label}`);
      return mapped;
    }
    setAppointments((prev) =>
      prev.map((apt) =>
        apt.id === appointmentId
          ? {
              ...apt,
              date: newDate,
              time: newSlot.label,
              slotKey: newSlot.key,
              status: 'Confirmed',
              queueStatus: newDate === TODAY_ISO ? 'Waiting' : 'Scheduled',
            }
          : apt
      )
    );
    toast.success(`Appointment rescheduled to ${newDate} at ${newSlot.label}`);
    return null;
  };

  const updateQueueStatus = async (appointmentId, queueStatus, skipReason = '') => {
    if (isLiveMode) {
      const apiQueue = QUEUE_STATUS_TO_API[queueStatus] || queueStatus.toLowerCase();
      await axiosClient.patch(`/queue/${appointmentId}/status`, {
        queueStatus: apiQueue,
        ...(skipReason ? { skipReason } : {}),
      });
      await refreshAll();
      toast.success(`Queue updated: ${queueStatus}`);
      return;
    }
    setAppointments((prev) =>
      prev.map((apt) => {
        if (apt.id !== appointmentId) return apt;
        const nextStatus = queueStatus === 'Completed' ? 'Completed' : apt.status;
        return { ...apt, queueStatus, status: nextStatus, skipReason };
      })
    );
    queueService.emitQueueUpdate({ appointmentId, queueStatus });
    toast.success(`Queue updated: ${queueStatus}`);
  };

  const callNextPatient = async (doctorId, dateIso = TODAY_ISO) => {
    if (isLiveMode) {
      const res = await axiosClient.post(`/queue/doctor/${doctorId}/call-next`, { date: dateIso });
      await refreshAll();
      if (res.current) {
        toast.success(`Called token ${res.current.tokenNumber}`);
      } else {
        toast.info(res.message || 'No waiting patients in the queue.');
      }
      return res.current;
    }
    const docQueue = appointments
      .filter((a) => a.doctorId === doctorId && a.date === dateIso && a.status !== 'Cancelled')
      .sort((a, b) => a.tokenNumber.localeCompare(b.tokenNumber));

    const current = docQueue.find((a) => a.queueStatus === 'In Consultation');
    const nextWaiting = docQueue.find((a) => a.queueStatus === 'Waiting');

    if (!nextWaiting && !current) {
      toast.info('No waiting patients in the queue.');
      return null;
    }

    setAppointments((prev) =>
      prev.map((a) => {
        if (current && a.id === current.id) {
          return { ...a, queueStatus: 'Completed', status: 'Completed' };
        }
        if (nextWaiting && a.id === nextWaiting.id) {
          return { ...a, queueStatus: 'In Consultation', status: 'Confirmed' };
        }
        return a;
      })
    );

    if (nextWaiting) {
      pushNotification({
        type: 'queue',
        title: `Now Serving ${nextWaiting.tokenNumber}`,
        message: `${nextWaiting.patientName} called for consultation with ${nextWaiting.doctorName}.`,
        roleTarget: 'patient',
      });
      toast.success(`Called token ${nextWaiting.tokenNumber} (${nextWaiting.patientName})`);
    } else {
      toast.success(`Completed consultation for ${current.tokenNumber}`);
    }
    return nextWaiting || null;
  };

  // --- Doctor ---
  const updateDoctorProfile = async (doctorId, updates) => {
    if (isLiveMode) {
      const payload = {
        ...(updates.speciality ? { specialty: updates.speciality } : {}),
        ...(updates.experience !== undefined ? { experience: Number(updates.experience) } : {}),
        ...(updates.fee !== undefined ? { fee: Number(updates.fee) } : {}),
        ...(updates.phone !== undefined ? { phone: updates.phone } : {}),
        ...(updates.bio !== undefined ? { bio: updates.bio } : {}),
        ...(updates.qualification
          ? {
              qualifications: String(updates.qualification)
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean),
            }
          : {}),
      };
      const res = await axiosClient.patch(`/doctors/${doctorId}`, payload);
      const mapped = mapDoctorFromApi(res.doctor);
      setDoctors((prev) => prev.map((d) => (d.id === mapped.id ? mapped : d)));
      toast.success('Doctor profile saved');
      return mapped;
    }
    setDoctors((prev) => prev.map((d) => (d.id === doctorId ? { ...d, ...updates } : d)));
    toast.success('Doctor profile updated');
    return null;
  };

  const updateDoctorAvailability = async (doctorId, availability) => {
    if (isLiveMode) {
      const res = await axiosClient.put(`/doctors/${doctorId}/availability`, availability);
      setDoctors((prev) =>
        prev.map((d) => (d.id === doctorId || d.userId === doctorId ? { ...d, availability: res.availability } : d))
      );
      toast.success('Doctor schedule & availability saved');
      return;
    }
    setDoctors((prev) =>
      prev.map((d) =>
        d.id === doctorId ? { ...d, availability: { ...d.availability, ...availability } } : d
      )
    );
    toast.success('Doctor schedule & availability saved');
  };

  const addOrUpdateDoctor = async (doctor) => {
    if (isLiveMode) {
      if (doctor.id) {
        const res = await axiosClient.patch(`/doctors/${doctor.id}`, {
          specialty: doctor.speciality,
          experience: Number(doctor.experience || 0),
          fee: Number(doctor.fee || 0),
          phone: doctor.phone || '',
          qualifications: String(doctor.qualification || '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
        });
        const mapped = mapDoctorFromApi(res.doctor);
        setDoctors((prev) => prev.map((d) => (d.id === mapped.id ? mapped : d)));
        toast.success('Doctor record updated in database');
        return mapped;
      }
      const matchedDept = departments.find((d) => d.name === doctor.speciality);
      const res = await axiosClient.post('/doctors', {
        name: doctor.name,
        email: doctor.email,
        password: doctor.password,
        licenseNumber: doctor.licenseNumber,
        specialty: doctor.speciality,
        departmentId: matchedDept?.id || undefined,
        qualifications: String(doctor.qualification || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        experience: Number(doctor.experience || 0),
        fee: Number(doctor.fee || 0),
        phone: doctor.phone || '',
      });
      const mapped = mapDoctorFromApi(res.doctor);
      setDoctors((prev) => [mapped, ...prev]);
      toast.success(`${mapped.name} onboarded in database`);
      return mapped;
    }
    if (doctor.id) {
      setDoctors((prev) => prev.map((d) => (d.id === doctor.id ? { ...d, ...doctor } : d)));
      toast.success('Doctor record updated');
    } else {
      const created = {
        ...doctor,
        id: `DOC-${200 + doctors.length + 1}`,
        hospitalId: 'HOSP-01',
        rating: 4.8,
        reviewsCount: 0,
        status: 'Active',
        availableToday: true,
        availability: {
          workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
          startTime: '09:30',
          endTime: '17:00',
          slotDuration: 15,
          breakStart: '13:00',
          breakEnd: '14:00',
          unavailableDates: [],
          blockedSlots: [],
        },
      };
      setDoctors((prev) => [created, ...prev]);
      toast.success(`${created.name} added to hospital directory`);
    }
    return null;
  };

  const toggleDoctorStatus = async (doctorId) => {
    if (isLiveMode) {
      const doc = doctors.find((d) => d.id === doctorId);
      const next = doc?.status === 'Active' ? 'inactive' : 'active';
      await axiosClient.patch(`/doctors/${doctorId}/status`, { status: next });
      setDoctors((prev) =>
        prev.map((d) => (d.id === doctorId ? { ...d, status: next === 'active' ? 'Active' : 'Inactive' } : d))
      );
      toast.success('Doctor account status updated');
      return;
    }
    setDoctors((prev) =>
      prev.map((d) =>
        d.id === doctorId ? { ...d, status: d.status === 'Active' ? 'Inactive' : 'Active' } : d
      )
    );
    toast.success('Doctor account status updated');
  };

  // --- Consultations & Prescriptions ---
  const saveConsultation = async (payload) => {
    if (isLiveMode) {
      const res = await axiosClient.post('/consultations', {
        patientId: payload.patientId,
        chiefComplaint: payload.chiefComplaint,
        symptoms: payload.symptoms,
        observations: payload.observations,
        diagnosis: payload.diagnosis,
        instructions: payload.instructions,
        ...(payload.remarks ? { remarks: payload.remarks } : {}),
        ...(payload.followUpDate ? { followUpDate: payload.followUpDate } : {}),
      });
      const mapped = mapConsultationFromApi(res.consultation);
      setConsultations((prev) => [mapped, ...prev]);
      toast.success('Digital consultation note saved to database');
      return mapped;
    }
    const patient = patients.find((p) => p.id === payload.patientId);
    const created = {
      id: `CON-${700 + consultations.length + 1}`,
      date: TODAY_ISO,
      patientName: patient?.name || 'Patient',
      ...payload,
    };
    setConsultations((prev) => [created, ...prev]);
    toast.success('Digital consultation note saved');
    return created;
  };

  const createPrescription = async (payload) => {
    if (isLiveMode) {
      const res = await axiosClient.post('/prescriptions', {
        patientId: payload.patientId,
        diagnosis: payload.diagnosis,
        medicines: payload.medicines,
        advice: payload.advice || '',
        ...(payload.nextVisitDate ? { nextVisitDate: payload.nextVisitDate } : {}),
      });
      const mapped = mapPrescriptionFromApi(res.prescription);
      setPrescriptions((prev) => [mapped, ...prev]);
      toast.success(`Digital prescription ${mapped.id} issued`);
      return mapped;
    }
    const patient = patients.find((p) => p.id === payload.patientId);
    const created = {
      id: `RX-${3000 + prescriptions.length + 1}`,
      date: TODAY_ISO,
      patientName: patient?.name || 'Patient',
      ...payload,
    };
    setPrescriptions((prev) => [created, ...prev]);
    pushNotification({
      type: 'prescription',
      title: `New Prescription ${created.id}`,
      message: `${payload.doctorName} issued a digital prescription for ${created.patientName}.`,
      roleTarget: 'patient',
    });
    toast.success(`Digital prescription ${created.id} created`);
    return created;
  };

  // --- Care Plans & Medications ---
  const toggleMedicationReminder = async (carePlanId, reminderId) => {
    if (isLiveMode) {
      await axiosClient.patch(`/follow-ups/${carePlanId}/reminders/${reminderId}`);
      await refreshAll();
      return;
    }
    setCarePlans((prev) =>
      prev.map((plan) =>
        plan.id === carePlanId
          ? {
              ...plan,
              reminders: plan.reminders.map((r) =>
                r.id === reminderId ? { ...r, takenToday: !r.takenToday } : r
              ),
            }
          : plan
      )
    );
  };

  const createCarePlan = async (payload) => {
    if (isLiveMode) {
      const res = await axiosClient.post('/follow-ups', {
        patientId: payload.patientId,
        title: payload.title,
        followUpDate: payload.followUpDate,
        progress: Number(payload.progress || 0),
        careInstructions: payload.careInstructions || '',
        recoveryNotes: payload.recoveryNotes || '',
      });
      const mapped = mapFollowUpFromApi(res.followUp);
      setCarePlans((prev) => [mapped, ...prev]);
      toast.success('Follow-up care plan saved');
      return mapped;
    }
    const patient = patients.find((p) => p.id === payload.patientId);
    const created = {
      id: `CARE-${Date.now()}`,
      patientName: patient?.name || 'Patient',
      status: 'Upcoming',
      progress: Number(payload.progress || 25),
      reminders: [],
      ...payload,
    };
    setCarePlans((prev) => [created, ...prev]);
    pushNotification({
      type: 'followup',
      title: 'Follow-up & Care Plan Scheduled',
      message: `${payload.doctorName} scheduled a follow-up for ${created.patientName} on ${payload.followUpDate}.`,
      roleTarget: 'patient',
    });
    toast.success('Follow-up care plan saved');
    return created;
  };

  // --- Laboratory ---
  const createLabRequest = async ({ patientId, doctorId, doctorName, tests, instructions, priority }) => {
    if (isLiveMode) {
      const res = await axiosClient.post('/lab/requests', {
        patientId,
        tests,
        priority: priority === 'Urgent' ? 'urgent' : 'routine',
        instructions: instructions || '',
      });
      const mapped = (res.items || []).map(mapLabOrderFromApi);
      setLabRequests((prev) => [...mapped, ...prev]);
      toast.success(`${mapped.length} lab test request(s) dispatched`);
      return mapped;
    }
    const patient = patients.find((p) => p.id === patientId);
    const createdItems = tests.map((testName, idx) => ({
      id: `LAB-REQ-${800 + labRequests.length + idx + 1}`,
      patientId,
      patientName: patient?.name || 'Patient',
      doctorId,
      doctorName,
      testName,
      requestDate: TODAY_ISO,
      status: 'Test Requested',
      priority: priority || 'Routine',
      instructions: instructions || '',
      sampleId: null,
    }));
    setLabRequests((prev) => [...createdItems, ...prev]);
    toast.success(`${createdItems.length} lab test request(s) submitted`);
    return createdItems;
  };

  const updateLabRequestStatus = async (requestId, status) => {
    if (isLiveMode) {
      const apiStatus = LAB_STATUS_TO_API[status] || status.toLowerCase();
      const res = await axiosClient.patch(`/lab/requests/${requestId}`, { status: apiStatus });
      const mapped = mapLabOrderFromApi(res.order);
      setLabRequests((prev) => prev.map((r) => (r.id === mapped.id ? mapped : r)));
      toast.success(`Lab request updated to ${mapped.status}`);
      return mapped;
    }
    setLabRequests((prev) =>
      prev.map((req) =>
        req.id === requestId
          ? {
              ...req,
              status,
              sampleId: req.sampleId || (status !== 'Test Requested' ? `SMP-${Math.floor(4500 + Math.random() * 400)}` : null),
            }
          : req
      )
    );
    toast.success(`Lab request ${requestId} updated to ${status}`);
    return null;
  };

  const uploadLabReport = async ({
    requestId,
    patientId,
    testName,
    testDate,
    file,
    fileName,
    summaryNotes,
    verificationStatus,
    uploadedBy,
  }) => {
    if (isLiveMode) {
      const formData = new FormData();
      if (requestId) formData.append('requestId', requestId);
      formData.append('patientId', patientId);
      formData.append('testName', testName);
      formData.append('testDate', testDate || TODAY_ISO);
      formData.append(
        'verificationStatus',
        verificationStatus === 'Verified by Pathologist' ? 'verified' : 'pending_signoff'
      );
      formData.append('summaryNotes', summaryNotes || '');
      formData.append(
        'metrics',
        JSON.stringify([
          { parameter: 'Primary Marker', value: 'Reviewed', range: 'Reference Standard', flag: 'Normal' },
        ])
      );
      if (file) formData.append('file', file);
      const res = await axiosClient.post('/reports', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const mapped = mapLabReportFromApi(res.report);
      setLabReports((prev) => [mapped, ...prev]);
      if (requestId) {
        setLabRequests((prev) =>
          prev.map((r) => (r.id === requestId ? { ...r, status: 'Report Uploaded' } : r))
        );
      }
      toast.success(`Lab report ${mapped.id} published securely`);
      return mapped;
    }
    const patient = patients.find((p) => p.id === patientId);
    const req = labRequests.find((r) => r.id === requestId);
    const created = {
      id: `RPT-${900 + labReports.length + 1}`,
      requestId: requestId || null,
      patientId,
      patientName: patient?.name || req?.patientName || 'Patient',
      doctorId: req?.doctorId || 'DOC-201',
      doctorName: req?.doctorName || 'Dr. Ananya Rao',
      testName,
      testDate: testDate || TODAY_ISO,
      uploadedAt: TODAY_ISO,
      status: 'Available',
      verificationStatus: verificationStatus || 'Verified by Pathologist',
      uploadedBy: uploadedBy || 'Siddharth Verma',
      fileName: fileName || `${testName.replace(/\s+/g, '_')}_Demo.pdf`,
      summaryNotes: summaryNotes || 'Parameters analyzed within laboratory QC thresholds.',
      metrics: [
        { parameter: 'Primary Marker', value: 'Within Normal Limits', range: 'Reference Standard', flag: 'Normal' },
      ],
    };
    setLabReports((prev) => [created, ...prev]);
    if (requestId) {
      setLabRequests((prev) =>
        prev.map((r) => (r.id === requestId ? { ...r, status: 'Report Uploaded' } : r))
      );
    }
    pushNotification({
      type: 'report',
      title: `Lab Report Ready: ${testName}`,
      message: `Report ${created.id} for ${created.patientName} is now available for viewing.`,
      roleTarget: 'all',
    });
    toast.success(`Lab report ${created.id} uploaded (demo)`);
    return created;
  };

  // --- Admin: Lab Staff & Departments ---
  const saveLabStaff = async (staff) => {
    if (isLiveMode) {
      if (staff.id) {
        toast.info('Lab staff profile editing is managed via status toggles in live mode.');
        return;
      }
      const res = await axiosClient.post('/admin/staff', {
        name: staff.name,
        email: staff.email,
        password: staff.password,
      });
      const created = {
        id: res.staff._id || res.staff.id,
        name: res.staff.name,
        email: res.staff.email,
        role: 'Lab Technician',
        department: 'Central Diagnostics',
        shift: staff.shift || 'Day (09:00 - 17:00)',
        status: 'Active',
      };
      setLabStaff((prev) => [created, ...prev]);
      toast.success(`${created.name} provisioned in database`);
      return;
    }
    if (staff.id) {
      setLabStaff((prev) => prev.map((s) => (s.id === staff.id ? { ...s, ...staff } : s)));
      toast.success('Laboratory staff member updated');
    } else {
      const created = {
        ...staff,
        id: `LAB-${300 + labStaff.length + 1}`,
        status: 'Active',
      };
      setLabStaff((prev) => [created, ...prev]);
      toast.success(`${created.name} added to lab staff`);
    }
  };

  const toggleLabStaffStatus = async (staffId) => {
    if (isLiveMode) {
      const current = labStaff.find((s) => s.id === staffId);
      const next = current?.status === 'Active' ? 'inactive' : 'active';
      await axiosClient.patch(`/admin/staff/${staffId}/status`, { status: next });
      setLabStaff((prev) =>
        prev.map((s) => (s.id === staffId ? { ...s, status: next === 'active' ? 'Active' : 'Inactive' } : s))
      );
      toast.success('Staff account status updated');
      return;
    }
    setLabStaff((prev) =>
      prev.map((s) =>
        s.id === staffId ? { ...s, status: s.status === 'Active' ? 'Inactive' : 'Active' } : s
      )
    );
    toast.success('Staff account status updated');
  };

  const addOrUpdateDepartment = async (dept) => {
    if (isLiveMode) {
      if (dept.id) {
        const res = await axiosClient.patch(`/admin/departments/${dept.id}`, {
          name: dept.name,
          head: dept.head,
          floor: dept.floor,
          description: dept.description,
        });
        const mapped = mapDepartmentFromApi(res.department);
        setDepartments((prev) => prev.map((d) => (d.id === mapped.id ? mapped : d)));
        toast.success('Department updated');
      } else {
        const res = await axiosClient.post('/admin/departments', {
          name: dept.name,
          head: dept.head,
          floor: dept.floor,
          description: dept.description,
        });
        const mapped = mapDepartmentFromApi(res.department);
        setDepartments((prev) => [...prev, mapped]);
        toast.success(`Department "${mapped.name}" created`);
      }
      return;
    }
    if (dept.id) {
      setDepartments((prev) => prev.map((d) => (d.id === dept.id ? { ...d, ...dept } : d)));
      toast.success('Department updated');
    } else {
      const created = {
        ...dept,
        id: `DEP-${String(departments.length + 1).padStart(2, '0')}`,
        doctorsCount: Number(dept.doctorsCount || 1),
        status: 'Active',
      };
      setDepartments((prev) => [...prev, created]);
      toast.success(`Department "${created.name}" created`);
    }
  };

  const toggleDepartmentStatus = async (deptId) => {
    if (isLiveMode) {
      const current = departments.find((d) => d.id === deptId);
      const next = current?.status === 'Active' ? 'inactive' : 'active';
      await axiosClient.patch(`/admin/departments/${deptId}/status`, { status: next });
      setDepartments((prev) =>
        prev.map((d) => (d.id === deptId ? { ...d, status: next === 'active' ? 'Active' : 'Inactive' } : d))
      );
      toast.success('Department status updated');
      return;
    }
    setDepartments((prev) =>
      prev.map((d) =>
        d.id === deptId ? { ...d, status: d.status === 'Active' ? 'Inactive' : 'Active' } : d
      )
    );
    toast.success('Department status updated');
  };

  // --- Super Admin: Hospitals & Settings ---
  const saveHospital = async (hospital) => {
    if (isLiveMode) {
      if (hospital.id) {
        const res = await axiosClient.patch(`/super-admin/hospitals/${hospital.id}`, {
          name: hospital.name,
          code: hospital.code,
          contactEmail: hospital.adminEmail,
          contactPhone: hospital.phone,
          beds: Number(hospital.beds || 0),
          address: { city: hospital.city, state: hospital.state },
        });
        const mapped = mapHospitalFromApi(res.hospital);
        setHospitals((prev) => prev.map((h) => (h.id === mapped.id ? mapped : h)));
        toast.success('Hospital profile updated');
      } else {
        const res = await axiosClient.post('/super-admin/hospitals', {
          name: hospital.name,
          code: hospital.code,
          contactEmail: hospital.adminEmail,
          contactPhone: hospital.phone,
          beds: Number(hospital.beds || 0),
          address: { city: hospital.city, state: hospital.state },
        });
        const mapped = mapHospitalFromApi(res.hospital);
        setHospitals((prev) => [mapped, ...prev]);
        toast.success(`Hospital "${mapped.name}" onboarded`);
      }
      return;
    }
    if (hospital.id) {
      setHospitals((prev) => prev.map((h) => (h.id === hospital.id ? { ...h, ...hospital } : h)));
      toast.success('Hospital profile updated');
    } else {
      const created = {
        ...hospital,
        id: `HOSP-${String(hospitals.length + 1).padStart(2, '0')}`,
        doctorsCount: 12,
        patientsCount: 0,
        labStaffCount: 4,
        status: 'Active',
        onboardedAt: TODAY_ISO,
      };
      setHospitals((prev) => [created, ...prev]);
      toast.success(`Hospital "${created.name}" onboarded`);
    }
  };

  const toggleHospitalStatus = async (hospitalId) => {
    if (isLiveMode) {
      const current = hospitals.find((h) => h.id === hospitalId);
      const next = current?.status === 'Active' ? 'inactive' : 'active';
      await axiosClient.patch(`/super-admin/hospitals/${hospitalId}/status`, { status: next });
      setHospitals((prev) =>
        prev.map((h) => (h.id === hospitalId ? { ...h, status: next === 'active' ? 'Active' : 'Inactive' } : h))
      );
      toast.success('Hospital status updated');
      return;
    }
    setHospitals((prev) =>
      prev.map((h) =>
        h.id === hospitalId ? { ...h, status: h.status === 'Active' ? 'Inactive' : 'Active' } : h
      )
    );
    toast.success('Hospital status updated');
  };

  const updatePlatformSettings = async (updates) => {
    if (isLiveMode) {
      const res = await axiosClient.patch('/super-admin/settings', {
        platformName: updates.platformName,
        supportEmail: updates.supportEmail,
        defaultSlotMinutes: Number(updates.defaultSlotMinutes),
        maintenanceMode: Boolean(updates.maintenanceMode),
        allowSelfRegistration: Boolean(updates.allowSelfRegistration),
      });
      setPlatformSettings((prev) => ({ ...prev, ...res.settings }));
      toast.success('Platform settings saved to database');
      return;
    }
    setPlatformSettings((prev) => ({ ...prev, ...updates }));
    toast.success('Platform settings saved (demo state)');
  };

  return (
    <AppDataContext.Provider
      value={{
        isLiveMode,
        dataLoading,
        dataError,
        refreshAll,
        hospitals,
        departments,
        doctors,
        patients,
        familyMembers,
        labStaff,
        appointments,
        consultations,
        prescriptions,
        labRequests,
        labReports,
        healthDocuments,
        carePlans,
        notifications,
        platformSettings,
        markNotificationRead,
        markAllNotificationsRead,
        updatePatientProfile,
        togglePatientStatus,
        saveFamilyMember,
        addHealthDocument,
        bookAppointment,
        updateAppointmentStatus,
        rescheduleAppointment,
        updateQueueStatus,
        callNextPatient,
        updateDoctorProfile,
        updateDoctorAvailability,
        addOrUpdateDoctor,
        toggleDoctorStatus,
        saveConsultation,
        createPrescription,
        toggleMedicationReminder,
        createCarePlan,
        createLabRequest,
        updateLabRequestStatus,
        uploadLabReport,
        saveLabStaff,
        toggleLabStaffStatus,
        addOrUpdateDepartment,
        toggleDepartmentStatus,
        saveHospital,
        toggleHospitalStatus,
        updatePlatformSettings,
      }}
    >
      {children}
    </AppDataContext.Provider>
  );
}

export function useAppData() {
  const ctx = useContext(AppDataContext);
  if (!ctx) {
    throw new Error('useAppData must be used inside AppDataProvider');
  }
  return ctx;
}
