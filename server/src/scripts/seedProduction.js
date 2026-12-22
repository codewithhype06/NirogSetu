import bcrypt from 'bcrypt';
import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { Department } from '../models/Department.js';
import { DoctorProfile } from '../models/DoctorProfile.js';
import { Hospital } from '../models/Hospital.js';
import { LabTestCatalog } from '../models/LabTestCatalog.js';
import { PatientProfile } from '../models/PatientProfile.js';
import { PlatformSetting } from '../models/PlatformSetting.js';
import { User } from '../models/User.js';

/**
 * Safe, repeatable, idempotent seed script for MongoDB Atlas / production demo databases.
 *
 * Safeguards:
 * - Never drops databases, collections, or existing records.
 * - Never overwrites existing users, patients, hospitals, departments, doctors, or catalog items.
 * - Uses findOne / findOneAndUpdate with $setOnInsert only.
 * - Requires explicit ALLOW_PROD_SEED=true when NODE_ENV=production.
 * - Requires explicit strong DEMO_SEED_PASSWORD (>= 12 chars, no placeholder/default fallback).
 * - Never prints MONGO_URI, password values, or secret tokens.
 */

if (env.isProduction && process.env.ALLOW_PROD_SEED !== 'true') {
  console.error(
    '[Seed:Prod] Refusing to run in production without ALLOW_PROD_SEED=true.'
  );
  process.exit(1);
}

const seedPassword = process.env.DEMO_SEED_PASSWORD || '';
const isWeakPassword =
  seedPassword.length < 12 ||
  /password|changeme|change_me|placeholder|example|nirogsetu@demo2026/i.test(seedPassword);

if (isWeakPassword) {
  console.error(
    '[Seed:Prod] DEMO_SEED_PASSWORD must be explicitly set to a strong unique value (>= 12 chars, non-placeholder).'
  );
  process.exit(1);
}

async function ensureUser({ name, email, role, hospital = null }) {
  const normalizedEmail = email.toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    return { user: existing, created: false };
  }
  const user = await User.create({
    name,
    email: normalizedEmail,
    passwordHash: await bcrypt.hash(seedPassword, 12),
    role,
    status: 'active',
    hospital,
    sessionVersion: 0,
  });
  return { user, created: true };
}

async function ensureHospital(data) {
  const existing = await Hospital.findOne({ slug: data.slug });
  if (existing) return { doc: existing, created: false };
  const doc = await Hospital.findOneAndUpdate(
    { slug: data.slug },
    { $setOnInsert: data },
    { upsert: true, returnDocument: 'after' }
  );
  return { doc, created: true };
}

async function ensureDepartment(hospitalId, data) {
  const existing = await Department.findOne({ hospital: hospitalId, name: data.name });
  if (existing) return { doc: existing, created: false };
  const doc = await Department.findOneAndUpdate(
    { hospital: hospitalId, name: data.name },
    { $setOnInsert: { hospital: hospitalId, ...data, status: 'active' } },
    { upsert: true, returnDocument: 'after' }
  );
  return { doc, created: true };
}

async function ensureCatalogItem(hospitalId, item) {
  const existing = await LabTestCatalog.findOne({ hospital: hospitalId, code: item.code });
  if (existing) return { doc: existing, created: false };
  const doc = await LabTestCatalog.findOneAndUpdate(
    { hospital: hospitalId, code: item.code },
    { $setOnInsert: { hospital: hospitalId, ...item, status: 'active' } },
    { upsert: true, returnDocument: 'after' }
  );
  return { doc, created: true };
}

async function ensureDoctorProfile(userId, hospitalId, departmentId, data) {
  const existing = await DoctorProfile.findOne({ user: userId });
  if (existing) return { doc: existing, created: false };
  const doc = await DoctorProfile.findOneAndUpdate(
    { user: userId },
    {
      $setOnInsert: {
        user: userId,
        hospital: hospitalId,
        department: departmentId,
        ...data,
        verificationStatus: 'verified',
        status: 'active',
      },
    },
    { upsert: true, returnDocument: 'after' }
  );
  return { doc, created: true };
}

export async function runProductionSafeSeed() {
  const stats = {
    hospitalsCreated: 0,
    departmentsCreated: 0,
    catalogCreated: 0,
    usersCreated: 0,
    usersReused: 0,
    profilesCreated: 0,
  };

  // 1. Hospitals
  const h1 = await ensureHospital({
    name: 'NirogSetu Multi-Speciality Hospital',
    slug: 'nirogsetu-bengaluru',
    code: 'NS-BLR-01',
    contactEmail: 'contact@nirogsetu-blr.example',
    contactPhone: '+91 80 4123 9000',
    beds: 320,
    address: { city: 'Bengaluru', state: 'Karnataka', country: 'India' },
    status: 'active',
  });
  if (h1.created) stats.hospitalsCreated += 1;

  const h2 = await ensureHospital({
    name: 'Arogya Care Heart & Medical Institute',
    slug: 'arogya-care-pune',
    code: 'NS-PUN-02',
    contactEmail: 'contact@arogyacare-pun.example',
    contactPhone: '+91 20 2567 4400',
    beds: 210,
    address: { city: 'Pune', state: 'Maharashtra', country: 'India' },
    status: 'active',
  });
  if (h2.created) stats.hospitalsCreated += 1;

  const hosp1 = h1.doc;
  const hosp2 = h2.doc;

  // 2. Departments (2 per hospital)
  const deptSpecs = [
    [hosp1._id, { name: 'Cardiology', head: 'Dr. Ananya Rao', floor: '3rd Floor' }],
    [hosp1._id, { name: 'General Medicine', head: 'Dr. Vikram Nair', floor: '1st Floor' }],
    [hosp2._id, { name: 'Cardiology', head: 'Dr. Meera Deshmukh', floor: '2nd Floor' }],
    [hosp2._id, { name: 'Pediatrics', head: 'Dr. Rohan Kulkarni', floor: '4th Floor' }],
  ];
  const deptMap = {};
  for (const [hospId, spec] of deptSpecs) {
    const res = await ensureDepartment(hospId, spec);
    if (res.created) stats.departmentsCreated += 1;
    deptMap[`${hospId.toString()}:${spec.name}`] = res.doc;
  }

  // 3. Lab Test Catalog (4 per hospital)
  const catalogItems = [
    { code: 'CBC-01', name: 'Complete Blood Count (CBC)', category: 'Hematology', price: 450, turnaround: '6 hrs', fastingRequired: false },
    { code: 'LIP-01', name: 'Lipid Profile', category: 'Biochemistry', price: 850, turnaround: '12 hrs', fastingRequired: true },
    { code: 'HBA1C', name: 'HbA1c (Glycated Hemoglobin)', category: 'Biochemistry', price: 650, turnaround: '12 hrs', fastingRequired: false },
    { code: 'ECG-12', name: '12-Lead Resting ECG', category: 'Cardiology', price: 500, turnaround: '1 hr', fastingRequired: false },
  ];
  for (const hosp of [hosp1, hosp2]) {
    for (const item of catalogItems) {
      const res = await ensureCatalogItem(hosp._id, item);
      if (res.created) stats.catalogCreated += 1;
    }
  }

  // 4. Synthetic Role Accounts (created only if email does not already exist)
  const accountSpecs = [
    { key: 'superAdmin', name: 'Rajeshwar Menon', email: 'superadmin@nirogsetu.demo', role: 'super_admin', hospital: null },
    { key: 'admin1', name: 'Meenakshi Iyer', email: 'admin@nirogsetu.demo', role: 'hospital_admin', hospital: hosp1._id },
    { key: 'admin2', name: 'Dr. Pradeep Kulkarni', email: 'admin.pune@nirogsetu.demo', role: 'hospital_admin', hospital: hosp2._id },
    { key: 'doc1', name: 'Dr. Ananya Rao', email: 'doctor@nirogsetu.demo', role: 'doctor', hospital: hosp1._id },
    { key: 'doc2', name: 'Dr. Vikram Nair', email: 'doctor2@nirogsetu.demo', role: 'doctor', hospital: hosp1._id },
    { key: 'lab1', name: 'Siddharth Verma', email: 'lab@nirogsetu.demo', role: 'lab', hospital: hosp1._id },
    { key: 'patient1', name: 'Aarav Sharma', email: 'patient@nirogsetu.demo', role: 'patient', hospital: hosp1._id },
  ];

  const users = {};
  for (const spec of accountSpecs) {
    const res = await ensureUser(spec);
    users[spec.key] = res.user;
    if (res.created) stats.usersCreated += 1;
    else stats.usersReused += 1;
  }

  // 5. Doctor & Patient Profiles (only if missing)
  const defaultAvailability = {
    workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    startTime: '09:00',
    endTime: '17:00',
    slotDuration: 15,
    breakStart: '13:00',
    breakEnd: '14:00',
    dailyCapacity: 30,
    unavailableDates: [],
    blockedSlots: [],
  };

  const dp1 = await ensureDoctorProfile(
    users.doc1._id,
    hosp1._id,
    deptMap[`${hosp1._id.toString()}:Cardiology`]._id,
    {
      licenseNumber: 'KA-MED-2019-1001',
      specialty: 'Cardiology',
      qualifications: ['MBBS', 'MD', 'DM (Cardiology)'],
      experience: 14,
      fee: 900,
      phone: '+91 98450 44556',
      bio: 'Senior Consultant Cardiologist focusing on preventive cardiology and hypertension.',
      availability: defaultAvailability,
    }
  );
  if (dp1.created) stats.profilesCreated += 1;

  const dp2 = await ensureDoctorProfile(
    users.doc2._id,
    hosp1._id,
    deptMap[`${hosp1._id.toString()}:General Medicine`]._id,
    {
      licenseNumber: 'KA-MED-2020-2045',
      specialty: 'General Medicine',
      qualifications: ['MBBS', 'MD (Internal Medicine)'],
      experience: 10,
      fee: 600,
      phone: '+91 98450 55667',
      availability: { ...defaultAvailability, startTime: '09:30' },
    }
  );
  if (dp2.created) stats.profilesCreated += 1;

  const existingPatProfile = await PatientProfile.findOne({ user: users.patient1._id });
  if (!existingPatProfile) {
    await PatientProfile.findOneAndUpdate(
      { user: users.patient1._id },
      {
        $setOnInsert: {
          user: users.patient1._id,
          hospital: hosp1._id,
          dateOfBirth: new Date('1991-05-14'),
          gender: 'male',
          bloodGroup: 'O+',
          phone: '+91 98450 11223',
          emergencyContactName: 'Priya Sharma',
          emergencyContactPhone: '+91 98450 11224',
          allergies: ['Penicillin'],
          chronicConditions: ['Essential Hypertension'],
          address: {
            line1: '14 Indiranagar 100ft Rd',
            city: 'Bengaluru',
            state: 'Karnataka',
            postalCode: '560038',
            country: 'India',
          },
        },
      },
      { upsert: true, returnDocument: 'after' }
    );
    stats.profilesCreated += 1;
  }

  // 6. Platform Settings Singleton
  await PlatformSetting.findOneAndUpdate(
    { key: 'global' },
    {
      $setOnInsert: {
        key: 'global',
        platformName: 'NirogSetu Health Cloud',
        supportEmail: 'support@nirogsetu.demo',
        updatedBy: users.superAdmin._id,
      },
    },
    { upsert: true }
  );

  return stats;
}

async function main() {
  await connectDB();
  const stats = await runProductionSafeSeed();
  console.log('[Seed:Prod] Completed safely (zero existing records overwritten or deleted):');
  console.log(`  Hospitals created:   ${stats.hospitalsCreated}`);
  console.log(`  Departments created: ${stats.departmentsCreated}`);
  console.log(`  Lab catalog created: ${stats.catalogCreated}`);
  console.log(`  Users created:       ${stats.usersCreated} (reused: ${stats.usersReused})`);
  console.log(`  Profiles created:    ${stats.profilesCreated}`);
  console.log('[Seed:Prod] Synthetic role account emails ensured (password from DEMO_SEED_PASSWORD, not logged):');
  console.log('  - patient@nirogsetu.demo (patient)');
  console.log('  - doctor@nirogsetu.demo (doctor)');
  console.log('  - doctor2@nirogsetu.demo (doctor)');
  console.log('  - lab@nirogsetu.demo (lab)');
  console.log('  - admin@nirogsetu.demo (hospital_admin)');
  console.log('  - admin.pune@nirogsetu.demo (hospital_admin)');
  console.log('  - superadmin@nirogsetu.demo (super_admin)');
  await disconnectDB();
}

main().catch(async (err) => {
  console.error('[Seed:Prod] Failed:', err.message);
  await disconnectDB();
  process.exit(1);
});
