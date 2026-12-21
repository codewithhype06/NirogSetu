import bcrypt from 'bcrypt';
import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { Appointment } from '../models/Appointment.js';
import { Consultation } from '../models/Consultation.js';
import { Department } from '../models/Department.js';
import { DoctorProfile } from '../models/DoctorProfile.js';
import { FollowUp } from '../models/FollowUp.js';
import { Hospital } from '../models/Hospital.js';
import { LabOrder } from '../models/LabOrder.js';
import { LabReport } from '../models/LabReport.js';
import { LabTestCatalog } from '../models/LabTestCatalog.js';
import { Notification } from '../models/Notification.js';
import { PatientProfile } from '../models/PatientProfile.js';
import { PlatformSetting } from '../models/PlatformSetting.js';
import { Prescription } from '../models/Prescription.js';
import { TokenCounter } from '../models/TokenCounter.js';
import { User } from '../models/User.js';
import { createSyntheticPdfBuffer, savePrivateUploadedFile } from '../utils/upload.js';
import { todayIsoDate } from '../utils/validation.js';

if (env.isProduction) {
  console.error('[Seed] Refusing to run synthetic demo seed in production.');
  process.exit(1);
}

const DEMO_PASSWORD = process.env.DEMO_SEED_PASSWORD || 'NirogSetu@Demo2026!';

async function upsertUser({ name, email, role, hospital = null }) {
  const normalizedEmail = email.toLowerCase();
  let user = await User.findOne({ email: normalizedEmail });
  if (!user) {
    user = await User.create({
      name,
      email: normalizedEmail,
      passwordHash: await bcrypt.hash(DEMO_PASSWORD, 12),
      role,
      status: 'active',
      hospital,
      sessionVersion: 0,
    });
  }
  return user;
}

async function seed() {
  await connectDB();
  const today = todayIsoDate();

  // 1. Hospitals
  const hosp1 = await Hospital.findOneAndUpdate(
    { slug: 'nirogsetu-bengaluru' },
    {
      $setOnInsert: {
        name: 'NirogSetu Multi-Speciality Hospital',
        slug: 'nirogsetu-bengaluru',
        code: 'NS-BLR-01',
        contactEmail: 'contact@nirogsetu-blr.example',
        contactPhone: '+91 80 4123 9000',
        beds: 320,
        address: { city: 'Bengaluru', state: 'Karnataka', country: 'India' },
        status: 'active',
      },
    },
    { upsert: true, returnDocument: 'after' }
  );

  const hosp2 = await Hospital.findOneAndUpdate(
    { slug: 'arogya-care-pune' },
    {
      $setOnInsert: {
        name: 'Arogya Care Heart & Medical Institute',
        slug: 'arogya-care-pune',
        code: 'NS-PUN-02',
        contactEmail: 'contact@arogyacare-pun.example',
        contactPhone: '+91 20 2567 4400',
        beds: 210,
        address: { city: 'Pune', state: 'Maharashtra', country: 'India' },
        status: 'active',
      },
    },
    { upsert: true, returnDocument: 'after' }
  );

  // 2. Departments
  const cardio = await Department.findOneAndUpdate(
    { hospital: hosp1._id, name: 'Cardiology' },
    { $setOnInsert: { hospital: hosp1._id, name: 'Cardiology', head: 'Dr. Ananya Rao', floor: '3rd Floor', status: 'active' } },
    { upsert: true, returnDocument: 'after' }
  );
  const genMed = await Department.findOneAndUpdate(
    { hospital: hosp1._id, name: 'General Medicine' },
    { $setOnInsert: { hospital: hosp1._id, name: 'General Medicine', head: 'Dr. Vikram Nair', floor: '1st Floor', status: 'active' } },
    { upsert: true, returnDocument: 'after' }
  );

  // 3. Users (synthetic only)
  const superAdmin = await upsertUser({
    name: 'Rajeshwar Menon',
    email: 'superadmin@nirogsetu.demo',
    role: 'super_admin',
  });
  await upsertUser({
    name: 'Meenakshi Iyer',
    email: 'admin@nirogsetu.demo',
    role: 'hospital_admin',
    hospital: hosp1._id,
  });
  await upsertUser({
    name: 'Dr. Pradeep Kulkarni',
    email: 'admin.pune@nirogsetu.demo',
    role: 'hospital_admin',
    hospital: hosp2._id,
  });
  const docUser1 = await upsertUser({
    name: 'Dr. Ananya Rao',
    email: 'doctor@nirogsetu.demo',
    role: 'doctor',
    hospital: hosp1._id,
  });
  const docUser2 = await upsertUser({
    name: 'Dr. Vikram Nair',
    email: 'doctor2@nirogsetu.demo',
    role: 'doctor',
    hospital: hosp1._id,
  });
  const labUser = await upsertUser({
    name: 'Siddharth Verma',
    email: 'lab@nirogsetu.demo',
    role: 'lab',
    hospital: hosp1._id,
  });
  const patUser = await upsertUser({
    name: 'Aarav Sharma',
    email: 'patient@nirogsetu.demo',
    role: 'patient',
    hospital: hosp1._id,
  });

  // 4. Profiles
  const docProfile1 = await DoctorProfile.findOneAndUpdate(
    { user: docUser1._id },
    {
      $setOnInsert: {
        user: docUser1._id,
        hospital: hosp1._id,
        department: cardio._id,
        licenseNumber: 'KA-MED-2019-1001',
        specialty: 'Cardiology',
        qualifications: ['MBBS', 'MD', 'DM (Cardiology)'],
        experience: 14,
        fee: 900,
        phone: '+91 98450 44556',
        bio: 'Senior Consultant Cardiologist focusing on preventive cardiology and hypertension.',
        verificationStatus: 'verified',
        status: 'active',
        availability: {
          workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
          startTime: '09:00',
          endTime: '17:00',
          slotDuration: 15,
          breakStart: '13:00',
          breakEnd: '14:00',
          dailyCapacity: 30,
          unavailableDates: [],
          blockedSlots: [],
        },
      },
    },
    { upsert: true, returnDocument: 'after' }
  );

  await DoctorProfile.findOneAndUpdate(
    { user: docUser2._id },
    {
      $setOnInsert: {
        user: docUser2._id,
        hospital: hosp1._id,
        department: genMed._id,
        licenseNumber: 'KA-MED-2020-2045',
        specialty: 'General Medicine',
        qualifications: ['MBBS', 'MD (Internal Medicine)'],
        experience: 10,
        fee: 600,
        phone: '+91 98450 55667',
        verificationStatus: 'verified',
        status: 'active',
        availability: {
          workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
          startTime: '09:30',
          endTime: '17:00',
          slotDuration: 15,
          breakStart: '13:00',
          breakEnd: '14:00',
          dailyCapacity: 30,
          unavailableDates: [],
          blockedSlots: [],
        },
      },
    },
    { upsert: true, returnDocument: 'after' }
  );

  const patProfile = await PatientProfile.findOneAndUpdate(
    { user: patUser._id },
    {
      $setOnInsert: {
        user: patUser._id,
        hospital: hosp1._id,
        dateOfBirth: new Date('1991-05-14'),
        gender: 'male',
        bloodGroup: 'O+',
        phone: '+91 98450 11223',
        emergencyContactName: 'Priya Sharma',
        emergencyContactPhone: '+91 98450 11224',
        allergies: ['Penicillin'],
        chronicConditions: ['Essential Hypertension'],
        address: { line1: '14 Indiranagar 100ft Rd', city: 'Bengaluru', state: 'Karnataka', postalCode: '560038', country: 'India' },
      },
    },
    { upsert: true, returnDocument: 'after' }
  );

  // 5. Lab Catalog
  const catalogItems = [
    { code: 'CBC-01', name: 'Complete Blood Count (CBC)', category: 'Hematology', price: 450, turnaround: '6 hrs', fastingRequired: false },
    { code: 'LIP-01', name: 'Lipid Profile', category: 'Biochemistry', price: 850, turnaround: '12 hrs', fastingRequired: true },
    { code: 'HBA1C', name: 'HbA1c (Glycated Hemoglobin)', category: 'Biochemistry', price: 650, turnaround: '12 hrs', fastingRequired: false },
    { code: 'ECG-12', name: '12-Lead Resting ECG', category: 'Cardiology', price: 500, turnaround: '1 hr', fastingRequired: false },
  ];
  for (const item of catalogItems) {
    await LabTestCatalog.findOneAndUpdate(
      { hospital: hosp1._id, code: item.code },
      { $setOnInsert: { hospital: hosp1._id, ...item, status: 'active' } },
      { upsert: true, returnDocument: 'after' }
    );
  }

  // 6. Sample Appointment / Token
  let apt = await Appointment.findOne({ patient: patUser._id, doctor: docUser1._id, date: today });
  if (!apt) {
    await TokenCounter.findOneAndUpdate(
      { doctor: docUser1._id, date: today },
      { $max: { seq: 1 } },
      { upsert: true }
    );
    apt = await Appointment.create({
      hospital: hosp1._id,
      department: cardio._id,
      departmentName: 'Cardiology',
      doctor: docUser1._id,
      doctorProfile: docProfile1._id,
      patient: patUser._id,
      patientProfile: patProfile._id,
      date: today,
      time: '10:00 AM',
      slotKey: `${today}|10:00`,
      tokenSequence: 1,
      tokenNumber: 'T-001',
      status: 'confirmed',
      queueStatus: 'waiting',
      reason: 'Routine blood pressure & ECG follow-up',
      fee: 900,
      createdBy: patUser._id,
    });
  }

  // 7. Sample Consultation, Prescription, Follow-Up, Lab Order & Report
  const conExists = await Consultation.findOne({ appointment: apt._id });
  const consultation =
    conExists ||
    (await Consultation.create({
      hospital: hosp1._id,
      appointment: apt._id,
      doctor: docUser1._id,
      patient: patUser._id,
      department: 'Cardiology',
      date: today,
      chiefComplaint: 'Periodic hypertension review',
      symptoms: 'No chest pain or dizziness',
      observations: 'BP 126/82 mmHg, Pulse 74 bpm, SpO2 99%',
      diagnosis: 'Essential Hypertension — Well Controlled',
      instructions: 'Continue low-sodium diet and morning walk for 30 minutes.',
      followUpDate: today,
      status: 'completed',
    }));

  const rxExists = await Prescription.findOne({ prescriptionCode: 'RX-DEMO-001' });
  if (!rxExists) {
    await Prescription.create({
      prescriptionCode: 'RX-DEMO-001',
      hospital: hosp1._id,
      consultation: consultation._id,
      appointment: apt._id,
      doctor: docUser1._id,
      doctorQualification: 'MBBS, MD, DM (Cardiology)',
      department: 'Cardiology',
      patient: patUser._id,
      date: today,
      diagnosis: 'Essential Hypertension — Well Controlled',
      medicines: [
        {
          name: 'Telmisartan 40 mg',
          dosage: '1 Tablet',
          frequency: 'Once daily (Morning)',
          duration: '30 Days',
          instructions: 'Take after breakfast',
        },
      ],
      advice: 'Monitor home BP twice weekly.',
      status: 'active',
    });
  }

  const fuExists = await FollowUp.findOne({ patient: patUser._id, title: 'Blood Pressure Home Monitoring' });
  if (!fuExists) {
    await FollowUp.create({
      hospital: hosp1._id,
      doctor: docUser1._id,
      patient: patUser._id,
      consultation: consultation._id,
      title: 'Blood Pressure Home Monitoring',
      followUpDate: today,
      status: 'upcoming',
      progress: 40,
      careInstructions: 'Log morning BP readings before breakfast.',
      reminders: [{ label: 'Telmisartan 40 mg', time: '08:30 AM', takenToday: false }],
    });
  }

  const orderExists = await LabOrder.findOne({ orderCode: 'LAB-DEMO-001' });
  const labOrder =
    orderExists ||
    (await LabOrder.create({
      orderCode: 'LAB-DEMO-001',
      hospital: hosp1._id,
      patient: patUser._id,
      doctor: docUser1._id,
      consultation: consultation._id,
      testName: 'Lipid Profile',
      category: 'Biochemistry',
      requestDate: today,
      priority: 'routine',
      status: 'report_uploaded',
      instructions: '10–12 hrs fasting sample',
      sampleId: 'SMP-DEMO-01',
      sampleCollectedAt: new Date(),
      processedBy: labUser._id,
      statusHistory: [{ status: 'report_uploaded', updatedBy: labUser._id, note: 'Seeded synthetic sample' }],
    }));

  const reportExists = await LabReport.findOne({ reportCode: 'RPT-DEMO-001' });
  if (!reportExists) {
    const pdfBuf = createSyntheticPdfBuffer({
      title: 'NIROGSETU DIAGNOSTIC REPORT (SYNTHETIC DEMO)',
      lines: [
        `Report Code: RPT-DEMO-001`,
        `Patient: Aarav Sharma (Synthetic)`,
        `Test: Lipid Profile`,
        `Date: ${today}`,
        `Total Cholesterol: 178 mg/dL (Ref: <200) - Normal`,
        `HDL Cholesterol: 52 mg/dL (Ref: >40) - Normal`,
        `LDL Cholesterol: 102 mg/dL (Ref: <130) - Normal`,
        `Verified By: Siddharth Verma (Demo Lab)`,
      ],
    });
    const fileStorage = savePrivateUploadedFile({
      buffer: pdfBuf,
      mimetype: 'application/pdf',
      originalname: 'Lipid_Profile_Demo.pdf',
    });

    await LabReport.create({
      reportCode: 'RPT-DEMO-001',
      hospital: hosp1._id,
      labOrder: labOrder._id,
      patient: patUser._id,
      doctor: docUser1._id,
      testName: 'Lipid Profile',
      testDate: today,
      uploadedBy: labUser._id,
      verificationStatus: 'verified',
      verifiedBy: labUser._id,
      verifiedAt: new Date(),
      summaryNotes: 'All lipid markers are within desirable reference ranges (synthetic demo report).',
      metrics: [
        { parameter: 'Total Cholesterol', value: '178 mg/dL', range: '< 200 mg/dL', flag: 'Normal' },
        { parameter: 'HDL Cholesterol', value: '52 mg/dL', range: '> 40 mg/dL', flag: 'Normal' },
        { parameter: 'LDL Cholesterol', value: '102 mg/dL', range: '< 130 mg/dL', flag: 'Normal' },
      ],
      fileStorage,
      status: 'available',
    });
  }

  await PlatformSetting.findOneAndUpdate(
    { key: 'global' },
    { $setOnInsert: { key: 'global', platformName: 'NirogSetu Health Cloud', supportEmail: 'support@nirogsetu.demo', updatedBy: superAdmin._id } },
    { upsert: true }
  );

  const notifExists = await Notification.exists({ recipient: patUser._id });
  if (!notifExists) {
    await Notification.create({
      recipient: patUser._id,
      hospital: hosp1._id,
      type: 'report',
      title: 'Welcome to NirogSetu (Live Mode)',
      message: 'Your synthetic demo account is ready with sample appointments, prescriptions, and lab reports.',
    });
  }

  console.log('[Seed] Synthetic demo data ensured safely (no existing data dropped).');
  console.log('[Seed] Demo accounts created/reused (password from DEMO_SEED_PASSWORD or default demo key):');
  console.log('  - patient@nirogsetu.demo (patient)');
  console.log('  - doctor@nirogsetu.demo (doctor)');
  console.log('  - lab@nirogsetu.demo (lab)');
  console.log('  - admin@nirogsetu.demo (hospital_admin)');
  console.log('  - superadmin@nirogsetu.demo (super_admin)');

  await disconnectDB();
}

seed().catch(async (err) => {
  console.error('[Seed] Failed:', err);
  await disconnectDB();
  process.exit(1);
});
