import { createContext, useContext, useState } from 'react';
import { toast } from 'sonner';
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
import { generateTokenNumber } from '../utils/formatters';
import { queueService } from '../services/queueService';
import { notificationService } from '../services/notificationService';

const AppDataContext = createContext(null);

export function AppDataProvider({ children }) {
  const [hospitals, setHospitals] = useState(INITIAL_HOSPITALS);
  const [departments, setDepartments] = useState(INITIAL_DEPARTMENTS);
  const [doctors, setDoctors] = useState(INITIAL_DOCTORS);
  const [patients, setPatients] = useState(INITIAL_PATIENTS);
  const [familyMembers, setFamilyMembers] = useState(INITIAL_FAMILY_MEMBERS);
  const [labStaff, setLabStaff] = useState(INITIAL_LAB_STAFF);
  const [appointments, setAppointments] = useState(INITIAL_APPOINTMENTS);
  const [consultations, setConsultations] = useState(INITIAL_CONSULTATIONS);
  const [prescriptions, setPrescriptions] = useState(INITIAL_PRESCRIPTIONS);
  const [labRequests, setLabRequests] = useState(INITIAL_LAB_REQUESTS);
  const [labReports, setLabReports] = useState(INITIAL_LAB_REPORTS);
  const [healthDocuments, setHealthDocuments] = useState(INITIAL_HEALTH_DOCUMENTS);
  const [carePlans, setCarePlans] = useState(INITIAL_CARE_PLANS);
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);
  const [platformSettings, setPlatformSettings] = useState({
    platformName: 'NirogSetu Health Cloud',
    supportEmail: 'support@nirogsetu.demo',
    defaultSlotMinutes: 15,
    enableLiveQueueSimulation: true,
    maintenanceMode: false,
    allowSelfRegistration: true,
  });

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
  const markNotificationRead = (id) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  // --- Patient & Family ---
  const updatePatientProfile = (patientId, updates) => {
    setPatients((prev) => prev.map((p) => (p.id === patientId ? { ...p, ...updates } : p)));
    toast.success('Patient profile updated');
  };

  const togglePatientStatus = (patientId) => {
    setPatients((prev) =>
      prev.map((p) =>
        p.id === patientId ? { ...p, status: p.status === 'Active' ? 'Inactive' : 'Active' } : p
      )
    );
    toast.success('Patient account status updated');
  };

  const saveFamilyMember = (member) => {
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

  const addHealthDocument = (doc) => {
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
  };

  // --- Appointments & Queue ---
  const bookAppointment = ({ patientId, patientName, doctor, date, slot, reason }) => {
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

  const updateAppointmentStatus = (appointmentId, status, extra = {}) => {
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
  };

  const rescheduleAppointment = (appointmentId, newDate, newSlot) => {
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
  };

  const updateQueueStatus = (appointmentId, queueStatus, skipReason = '') => {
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

  const callNextPatient = (doctorId, dateIso = TODAY_ISO) => {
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
  const updateDoctorProfile = (doctorId, updates) => {
    setDoctors((prev) => prev.map((d) => (d.id === doctorId ? { ...d, ...updates } : d)));
    toast.success('Doctor profile updated');
  };

  const updateDoctorAvailability = (doctorId, availability) => {
    setDoctors((prev) =>
      prev.map((d) =>
        d.id === doctorId ? { ...d, availability: { ...d.availability, ...availability } } : d
      )
    );
    toast.success('Doctor schedule & availability saved');
  };

  const addOrUpdateDoctor = (doctor) => {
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
  };

  const toggleDoctorStatus = (doctorId) => {
    setDoctors((prev) =>
      prev.map((d) =>
        d.id === doctorId ? { ...d, status: d.status === 'Active' ? 'Inactive' : 'Active' } : d
      )
    );
    toast.success('Doctor account status updated');
  };

  // --- Consultations & Prescriptions ---
  const saveConsultation = (payload) => {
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

  const createPrescription = (payload) => {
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
  const toggleMedicationReminder = (carePlanId, reminderId) => {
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

  const createCarePlan = (payload) => {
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
  const createLabRequest = ({ patientId, doctorId, doctorName, tests, instructions, priority }) => {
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

  const updateLabRequestStatus = (requestId, status) => {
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
  };

  const uploadLabReport = ({ requestId, patientId, testName, testDate, fileName, summaryNotes, verificationStatus, uploadedBy }) => {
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
  const saveLabStaff = (staff) => {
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

  const toggleLabStaffStatus = (staffId) => {
    setLabStaff((prev) =>
      prev.map((s) =>
        s.id === staffId ? { ...s, status: s.status === 'Active' ? 'Inactive' : 'Active' } : s
      )
    );
    toast.success('Staff account status updated');
  };

  const addOrUpdateDepartment = (dept) => {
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

  const toggleDepartmentStatus = (deptId) => {
    setDepartments((prev) =>
      prev.map((d) =>
        d.id === deptId ? { ...d, status: d.status === 'Active' ? 'Inactive' : 'Active' } : d
      )
    );
    toast.success('Department status updated');
  };

  // --- Super Admin: Hospitals & Settings ---
  const saveHospital = (hospital) => {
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

  const toggleHospitalStatus = (hospitalId) => {
    setHospitals((prev) =>
      prev.map((h) =>
        h.id === hospitalId ? { ...h, status: h.status === 'Active' ? 'Inactive' : 'Active' } : h
      )
    );
    toast.success('Hospital status updated');
  };

  const updatePlatformSettings = (updates) => {
    setPlatformSettings((prev) => ({ ...prev, ...updates }));
    toast.success('Platform settings saved (demo state)');
  };

  return (
    <AppDataContext.Provider
      value={{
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
