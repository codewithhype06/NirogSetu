import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { getRoleLabel, normalizeRole, normalizeUser, ROLE_HOME } from '../utils/roles';
import {
  mapAppointmentFromApi,
  mapLabOrderFromApi,
  mapLabReportFromApi,
  mapPatientFromApi,
} from '../services/apiMappers';
import { generateDoctorSlots } from '../services/doctorService';
import { AuthProvider } from '../context/AuthContext';
import { ProtectedRoute } from '../routes/ProtectedRoute';

describe('Role normalization and backend mapping', () => {
  it('maps backend role identifiers to frontend portal roles', () => {
    expect(normalizeRole('hospital_admin')).toBe('admin');
    expect(normalizeRole('super_admin')).toBe('superadmin');
    expect(normalizeRole('doctor')).toBe('doctor');
    expect(normalizeRole('lab')).toBe('lab');
    expect(normalizeRole('patient')).toBe('patient');
    expect(getRoleLabel('hospital_admin')).toBe('Hospital Admin');
    expect(ROLE_HOME.superadmin).toBe('/super-admin');
  });

  it('normalizes user objects cleanly without dropping identifiers', () => {
    const user = normalizeUser({
      id: 'u1',
      name: 'Admin User',
      email: 'admin@test.invalid',
      role: 'hospital_admin',
      hospital: 'h1',
    });
    expect(user.role).toBe('admin');
    expect(user.backendRole).toBe('hospital_admin');
    expect(user.hospitalId).toBe('h1');
    expect(user.roleLabel).toBe('Hospital Admin');
  });

  it('maps API appointments, lab orders, reports, and patients to UI shapes', () => {
    const apt = mapAppointmentFromApi({
      _id: 'a1',
      patient: { _id: 'p1', name: 'Aarav' },
      doctor: { _id: 'd1', name: 'Dr. Rao' },
      doctorProfile: 'dp1',
      departmentName: 'Cardiology',
      date: '2026-12-25',
      time: '10:00 AM',
      slotKey: '2026-12-25|10:00',
      tokenNumber: 'T-001',
      status: 'confirmed',
      queueStatus: 'in_consultation',
      fee: 800,
    });
    expect(apt.id).toBe('a1');
    expect(apt.status).toBe('Confirmed');
    expect(apt.queueStatus).toBe('In Consultation');
    expect(apt.doctorUserId).toBe('d1');

    const order = mapLabOrderFromApi({
      _id: 'o1',
      orderCode: 'LAB-1',
      patient: { _id: 'p1', name: 'Aarav' },
      doctor: { _id: 'd1', name: 'Dr. Rao' },
      testName: 'CBC',
      requestDate: '2026-12-25',
      priority: 'urgent',
      status: 'sample_collected',
    });
    expect(order.status).toBe('Sample Collected');
    expect(order.priority).toBe('Urgent');

    const report = mapLabReportFromApi({
      _id: 'r1',
      reportCode: 'RPT-1',
      patient: { _id: 'p1', name: 'Aarav' },
      doctor: { _id: 'd1', name: 'Dr. Rao' },
      testName: 'CBC',
      testDate: '2026-12-25',
      verificationStatus: 'verified',
      fileStorage: { originalName: 'cbc.pdf' },
    });
    expect(report.verificationStatus).toBe('Verified by Pathologist');
    expect(report.hasFile).toBe(true);

    const pat = mapPatientFromApi({
      id: 'p1',
      name: 'Aarav',
      email: 'a@b.c',
      gender: 'male',
      status: 'active',
      dateOfBirth: '1990-01-01T00:00:00.000Z',
    });
    expect(pat.gender).toBe('Male');
    expect(pat.status).toBe('Active');
  });
});

describe('Doctor slot generator', () => {
  it('excludes break windows and marks booked slots unavailable', () => {
    const doctor = {
      id: 'dp1',
      availability: {
        workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        startTime: '12:00',
        endTime: '15:00',
        slotDuration: 30,
        breakStart: '13:00',
        breakEnd: '14:00',
        unavailableDates: [],
        blockedSlots: ['2026-12-22|14:30'],
      },
    };
    const slots = generateDoctorSlots(doctor, '2026-12-22', [
      { doctorId: 'dp1', date: '2026-12-22', slotKey: '2026-12-22|12:00', status: 'Confirmed' },
    ]);
    expect(slots.map((s) => s.time24)).toEqual(['12:00', '12:30', '14:00', '14:30']);
    expect(slots[0].available).toBe(false);
    expect(slots[0].reason).toBe('Booked');
    expect(slots[1].available).toBe(true);
    expect(slots[3].reason).toBe('Blocked');
  });
});

describe('ProtectedRoute access control', () => {
  it('redirects unauthenticated users to /login', () => {
    sessionStorage.clear();
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/patient']}>
          <Routes>
            <Route path="/login" element={<div>Login Screen</div>} />
            <Route element={<ProtectedRoute allowedRoles={['patient']} />}>
              <Route path="/patient" element={<div>Patient Home</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );
    expect(screen.getByText('Login Screen')).toBeInTheDocument();
  });
});
