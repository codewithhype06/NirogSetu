const APT_STATUS_TO_UI = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  completed: 'Completed',
  cancelled: 'Cancelled',
  rejected: 'Rejected',
};

const QUEUE_STATUS_TO_UI = {
  scheduled: 'Scheduled',
  waiting: 'Waiting',
  in_consultation: 'In Consultation',
  completed: 'Completed',
  skipped: 'Skipped',
  no_show: 'No Show',
  cancelled: 'Cancelled',
};

export const QUEUE_STATUS_TO_API = {
  Scheduled: 'scheduled',
  Waiting: 'waiting',
  'In Consultation': 'in_consultation',
  Completed: 'completed',
  Skipped: 'skipped',
  'No Show': 'no_show',
  Cancelled: 'cancelled',
};

export const APT_STATUS_TO_API = {
  Pending: 'pending',
  Confirmed: 'confirmed',
  Completed: 'completed',
  Cancelled: 'cancelled',
  Rejected: 'rejected',
};

const LAB_STATUS_TO_UI = {
  requested: 'Test Requested',
  sample_collected: 'Sample Collected',
  in_processing: 'Processing',
  verified: 'Verified',
  report_uploaded: 'Report Uploaded',
  cancelled: 'Cancelled',
};

export const LAB_STATUS_TO_API = {
  'Test Requested': 'requested',
  'Sample Collected': 'sample_collected',
  Processing: 'in_processing',
  'Under Processing': 'in_processing',
  Verified: 'verified',
  'Report Uploaded': 'report_uploaded',
  Cancelled: 'cancelled',
};

const capStatus = (s) =>
  s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : 'Active';

export function mapHospitalFromApi(h) {
  return {
    id: h._id || h.id,
    name: h.name,
    slug: h.slug,
    city: h.address?.city || '—',
    state: h.address?.state || '—',
    code: h.code || h.slug?.toUpperCase() || '',
    adminName: h.adminName || 'Hospital Admin',
    adminEmail: h.contactEmail || '',
    beds: h.beds || 0,
    doctorsCount: h.stats?.doctorsCount ?? h.doctorsCount ?? 0,
    patientsCount: h.stats?.patientsCount ?? h.patientsCount ?? 0,
    labStaffCount: h.stats?.labStaffCount ?? h.labStaffCount ?? 0,
    status: capStatus(h.status),
    onboardedAt: h.createdAt ? h.createdAt.slice(0, 10) : '',
    phone: h.contactPhone || '',
    settings: h.settings || {},
  };
}

export function mapDepartmentFromApi(d) {
  return {
    id: d._id || d.id,
    hospitalId: d.hospital?._id || d.hospital || null,
    name: d.name,
    head: d.head || 'Assigned Lead',
    floor: d.floor || 'Main Block',
    description: d.description || '',
    doctorsCount: d.doctorsCount ?? 0,
    status: capStatus(d.status),
  };
}

export function mapDoctorFromApi(d) {
  return {
    id: d.id || d._id,
    userId: d.userId || d.user?._id || d.user,
    hospitalId: d.hospital?._id || d.hospital || null,
    hospitalName: d.hospitalName || d.hospital?.name || '',
    name: d.name || d.user?.name || 'Doctor',
    email: d.email || d.user?.email || '',
    speciality: d.specialty,
    department: d.departmentName || d.department?.name || d.specialty,
    departmentId: d.department?._id || d.department || null,
    qualification: Array.isArray(d.qualifications) ? d.qualifications.join(', ') : '',
    experience: d.experience || 0,
    fee: d.fee || 0,
    phone: d.phone || '',
    bio: d.bio || '',
    rating: 4.8,
    reviewsCount: 0,
    status: capStatus(d.status),
    availableToday: d.status === 'active',
    availability: d.availability || {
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
}

export function mapPatientFromApi(p) {
  const dob = p.dateOfBirth ? String(p.dateOfBirth).slice(0, 10) : '';
  const birthYear = dob ? Number(dob.slice(0, 4)) : 0;
  const age = birthYear ? Math.max(0, new Date().getFullYear() - birthYear) : 0;
  const addr = p.address;
  const addrText =
    typeof addr === 'string'
      ? addr
      : [addr?.line1, addr?.line2, addr?.city, addr?.state, addr?.postalCode]
          .filter(Boolean)
          .join(', ');
  const genderLabel = p.gender
    ? p.gender === 'female'
      ? 'Female'
      : p.gender === 'male'
        ? 'Male'
        : 'Other'
    : 'Other';
  return {
    id: p.id || p.userId || p._id,
    userId: p.userId || p.id || p._id,
    profileId: p.profileId || null,
    name: p.name || 'Patient',
    email: p.email || '',
    dob,
    age,
    gender: genderLabel,
    bloodGroup: p.bloodGroup || 'O+',
    phone: p.phone || '',
    emergencyContactName: p.emergencyContactName || '',
    emergencyContactPhone: p.emergencyContactPhone || '',
    allergies: p.allergies || [],
    chronicConditions: p.chronicConditions || [],
    address: addrText,
    status: capStatus(p.status),
  };
}

export function mapAppointmentFromApi(a) {
  return {
    id: a._id || a.id,
    patientId: a.patient?._id || a.patient,
    patientName: a.patient?.name || 'Patient',
    doctorId: a.doctorProfile || a.doctor?._id || a.doctor,
    doctorUserId: a.doctor?._id || a.doctor,
    doctorName: a.doctor?.name || 'Doctor',
    department: a.departmentName || a.department?.name || 'OPD',
    date: a.date,
    time: a.time,
    slotKey: a.slotKey,
    tokenNumber: a.tokenNumber,
    status: APT_STATUS_TO_UI[a.status] || capStatus(a.status),
    queueStatus: QUEUE_STATUS_TO_UI[a.queueStatus] || capStatus(a.queueStatus),
    reason: a.reason || 'OPD Consultation',
    skipReason: a.skipReason || '',
    fee: a.fee || 0,
    createdAt: a.createdAt ? a.createdAt.slice(0, 10) : a.date,
  };
}

export function mapConsultationFromApi(c) {
  return {
    id: c._id || c.id,
    patientId: c.patient?._id || c.patient,
    patientName: c.patient?.name || 'Patient',
    doctorId: c.doctor?._id || c.doctor,
    doctorName: c.doctor?.name || 'Doctor',
    department: c.department || '',
    date: c.date,
    chiefComplaint: c.chiefComplaint,
    symptoms: c.symptoms,
    observations: c.observations,
    diagnosis: c.diagnosis,
    instructions: c.instructions,
    remarks: c.remarks || '',
    followUpDate: c.followUpDate || '',
    status: capStatus(c.status),
  };
}

export function mapPrescriptionFromApi(rx) {
  return {
    id: rx.prescriptionCode || rx._id,
    _id: rx._id,
    patientId: rx.patient?._id || rx.patient,
    patientName: rx.patient?.name || 'Patient',
    doctorId: rx.doctor?._id || rx.doctor,
    doctorName: rx.doctor?.name || 'Doctor',
    doctorQualification: rx.doctorQualification || '',
    department: rx.department || '',
    date: rx.date,
    diagnosis: rx.diagnosis,
    medicines: rx.medicines || [],
    advice: rx.advice || '',
    nextVisitDate: rx.nextVisitDate || '',
    status: capStatus(rx.status),
  };
}

export function mapFollowUpFromApi(f) {
  return {
    id: f._id || f.id,
    patientId: f.patient?._id || f.patient,
    patientName: f.patient?.name || 'Patient',
    doctorId: f.doctor?._id || f.doctor,
    doctorName: f.doctor?.name || 'Doctor',
    title: f.title,
    followUpDate: f.followUpDate,
    status: capStatus(f.status),
    progress: f.progress || 0,
    careInstructions: f.careInstructions || '',
    recoveryNotes: f.recoveryNotes || '',
    reminders: (f.reminders || []).map((r) => ({
      id: r._id || r.id,
      medicine: r.label,
      label: r.label,
      time: r.time,
      takenToday: Boolean(r.takenToday),
    })),
  };
}

export function mapLabOrderFromApi(o) {
  return {
    id: o._id || o.id,
    orderCode: o.orderCode,
    patientId: o.patient?._id || o.patient,
    patientName: o.patient?.name || 'Patient',
    doctorId: o.doctor?._id || o.doctor,
    doctorName: o.doctor?.name || 'Doctor',
    testName: o.testName,
    requestDate: o.requestDate,
    status: LAB_STATUS_TO_UI[o.status] || capStatus(o.status),
    priority: capStatus(o.priority),
    instructions: o.instructions || '',
    sampleId: o.sampleId || null,
  };
}

export function mapLabReportFromApi(r) {
  return {
    id: r.reportCode || r._id,
    _id: r._id,
    requestId: r.labOrder?._id || r.labOrder || null,
    patientId: r.patient?._id || r.patient,
    patientName: r.patient?.name || 'Patient',
    doctorId: r.doctor?._id || r.doctor || null,
    doctorName: r.doctor?.name || 'Consulting Doctor',
    testName: r.testName,
    testDate: r.testDate,
    uploadedAt: r.createdAt ? r.createdAt.slice(0, 10) : r.testDate,
    status: 'Available',
    verificationStatus:
      r.verificationStatus === 'verified'
        ? 'Verified by Pathologist'
        : 'Pending Pathologist Sign-off',
    uploadedBy: r.uploadedBy?.name || 'Lab Staff',
    fileName: r.fileStorage?.originalName || `${r.testName.replace(/\s+/g, '_')}.pdf`,
    hasFile: Boolean(r.fileStorage?.originalName),
    summaryNotes: r.summaryNotes || '',
    metrics: r.metrics || [],
  };
}

export function mapNotificationFromApi(n) {
  return {
    id: n._id || n.id,
    type: n.type || 'system',
    title: n.title,
    message: n.message,
    timestamp: n.createdAt ? new Date(n.createdAt).toLocaleString() : 'Just now',
    read: Boolean(n.read),
    roleTarget: 'all',
  };
}
