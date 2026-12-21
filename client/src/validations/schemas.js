import { z } from 'zod';

export const loginSchema = z.object({
  role: z.enum(['patient', 'doctor', 'lab', 'admin', 'superadmin']),
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(4, 'Enter demo passkey (minimum 4 characters)'),
});

export const registerSchema = z.object({
  name: z.string().min(2, 'Full name must be at least 2 characters'),
  email: z.string().email('Enter a valid email address'),
  phone: z.string().min(10, 'Enter a valid 10-digit phone number'),
  role: z.enum(['patient', 'doctor', 'lab']),
  password: z.string().min(6, 'Passkey must be at least 6 characters'),
  confirmPassword: z.string().min(6, 'Please confirm your passkey'),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Passkeys do not match',
  path: ['confirmPassword'],
});

export const forgotPasswordSchema = z.object({
  email: z.string().email('Enter your registered email address'),
});

export const patientProfileSchema = z.object({
  name: z.string().min(2, 'Name is required'),
  dob: z.string().min(1, 'Date of birth is required'),
  gender: z.enum(['Male', 'Female', 'Other']),
  bloodGroup: z.string().min(1, 'Blood group is required'),
  phone: z.string().min(8, 'Phone number is required'),
  email: z.string().email('Valid email is required'),
  emergencyContactName: z.string().min(2, 'Emergency contact name is required'),
  emergencyContactPhone: z.string().min(8, 'Emergency contact phone is required'),
  address: z.string().min(5, 'Address is required'),
});

export const familyMemberSchema = z.object({
  name: z.string().min(2, 'Member name is required'),
  relation: z.string().min(2, 'Relationship is required'),
  dob: z.string().min(1, 'Date of birth is required'),
  gender: z.enum(['Male', 'Female', 'Other']),
  bloodGroup: z.string().min(1, 'Blood group is required'),
  phone: z.string().min(8, 'Contact number is required'),
  allergies: z.string().optional(),
  notes: z.string().optional(),
});

export const doctorProfileSchema = z.object({
  name: z.string().min(2, 'Doctor name is required'),
  speciality: z.string().min(2, 'Speciality is required'),
  qualification: z.string().min(2, 'Qualification is required'),
  experience: z.coerce.number().min(0, 'Experience must be 0 or more'),
  fee: z.coerce.number().min(0, 'Consultation fee must be 0 or more'),
  phone: z.string().min(8, 'Phone is required'),
  email: z.string().email('Valid email is required'),
  bio: z.string().optional(),
});

export const consultationSchema = z.object({
  patientId: z.string().min(1, 'Select a patient'),
  chiefComplaint: z.string().min(3, 'Chief complaint is required'),
  symptoms: z.string().min(2, 'Symptoms are required'),
  observations: z.string().min(2, 'Clinical observations are required'),
  diagnosis: z.string().min(2, 'Diagnosis notes are required'),
  instructions: z.string().min(2, 'Treatment instructions are required'),
  remarks: z.string().optional(),
  followUpDate: z.string().optional(),
});

export const hospitalSchema = z.object({
  name: z.string().min(3, 'Hospital name is required'),
  city: z.string().min(2, 'City is required'),
  state: z.string().min(2, 'State is required'),
  code: z.string().min(3, 'Hospital code is required'),
  adminName: z.string().min(2, 'Admin name is required'),
  adminEmail: z.string().email('Valid admin email is required'),
  beds: z.coerce.number().min(10, 'Minimum 10 beds'),
  phone: z.string().min(8, 'Phone number is required'),
});
