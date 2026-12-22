import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ProtectedRoute } from './ProtectedRoute';

import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';
import { ForgotPasswordPage } from '../pages/auth/ForgotPasswordPage';
import { UnauthorizedPage } from '../pages/auth/UnauthorizedPage';
import { NotFoundPage } from '../pages/auth/NotFoundPage';

import { PatientLayout } from '../layouts/PatientLayout';
import { PatientDashboard } from '../pages/patient/PatientDashboard';
import { PatientProfile } from '../pages/patient/PatientProfile';
import { FindDoctors } from '../pages/patient/FindDoctors';
import { BookAppointment } from '../pages/patient/BookAppointment';
import { MyAppointments } from '../pages/patient/MyAppointments';
import { LiveQueueTracking } from '../pages/patient/LiveQueueTracking';
import { DigitalHealthLocker } from '../pages/patient/DigitalHealthLocker';
import { PatientPrescriptions } from '../pages/patient/PatientPrescriptions';
import { PatientLabReports } from '../pages/patient/PatientLabReports';
import { MedicationFollowUp } from '../pages/patient/MedicationFollowUp';
import { FamilyProfiles } from '../pages/patient/FamilyProfiles';

import { DoctorLayout } from '../layouts/DoctorLayout';
import { DoctorDashboard } from '../pages/doctor/DoctorDashboard';
import { DoctorProfile } from '../pages/doctor/DoctorProfile';
import { AvailabilityManagement } from '../pages/doctor/AvailabilityManagement';
import { DoctorAppointments } from '../pages/doctor/DoctorAppointments';
import { DoctorQueue } from '../pages/doctor/DoctorQueue';
import { PatientMedicalHistory } from '../pages/doctor/PatientMedicalHistory';
import { DigitalConsultation } from '../pages/doctor/DigitalConsultation';
import { PrescriptionBuilder } from '../pages/doctor/PrescriptionBuilder';
import { LabTestRequests } from '../pages/doctor/LabTestRequests';
import { FollowUpCarePlans } from '../pages/doctor/FollowUpCarePlans';

import { LabLayout } from '../layouts/LabLayout';
import { LabDashboard } from '../pages/laboratory/LabDashboard';
import { TestRequests } from '../pages/laboratory/TestRequests';
import { SampleManagement } from '../pages/laboratory/SampleManagement';
import { ReportManagement } from '../pages/laboratory/ReportManagement';
import { ReportHistory } from '../pages/laboratory/ReportHistory';

import { AdminLayout } from '../layouts/AdminLayout';
import { AdminDashboard } from '../pages/admin/AdminDashboard';
import { DoctorManagement } from '../pages/admin/DoctorManagement';
import { PatientManagement } from '../pages/admin/PatientManagement';
import { StaffManagement } from '../pages/admin/StaffManagement';
import { DepartmentManagement } from '../pages/admin/DepartmentManagement';
import { AppointmentMonitoring } from '../pages/admin/AppointmentMonitoring';
import { AdminAnalytics } from '../pages/admin/AdminAnalytics';

import { SuperAdminLayout } from '../layouts/SuperAdminLayout';
import { SuperAdminDashboard } from '../pages/superadmin/SuperAdminDashboard';
import { HospitalManagement } from '../pages/superadmin/HospitalManagement';
import { HospitalAdmins } from '../pages/superadmin/HospitalAdmins';
import { PlatformAnalytics } from '../pages/superadmin/PlatformAnalytics';
import { SystemSettings } from '../pages/superadmin/SystemSettings';

const ROLE_HOME = {
  patient: '/patient',
  doctor: '/doctor',
  lab: '/lab',
  admin: '/admin',
  superadmin: '/super-admin',
};

function RootRedirect() {
  const { user, isAuthenticated } = useAuth();
  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }
  return <Navigate to={ROLE_HOME[user.role] || '/login'} replace />;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/unauthorized" element={<UnauthorizedPage />} />

      {/* Panel 1: Patient Portal */}
      <Route element={<ProtectedRoute allowedRoles={['patient']} />}>
        <Route path="/patient" element={<PatientLayout />}>
          <Route index element={<PatientDashboard />} />
          <Route path="profile" element={<PatientProfile />} />
          <Route path="doctors" element={<FindDoctors />} />
          <Route path="book" element={<BookAppointment />} />
          <Route path="appointments" element={<MyAppointments />} />
          <Route path="queue" element={<LiveQueueTracking />} />
          <Route path="locker" element={<DigitalHealthLocker />} />
          <Route path="prescriptions" element={<PatientPrescriptions />} />
          <Route path="reports" element={<PatientLabReports />} />
          <Route path="follow-up" element={<MedicationFollowUp />} />
          <Route path="family" element={<FamilyProfiles />} />
        </Route>
      </Route>

      {/* Panel 2: Doctor Portal */}
      <Route element={<ProtectedRoute allowedRoles={['doctor']} />}>
        <Route path="/doctor" element={<DoctorLayout />}>
          <Route index element={<DoctorDashboard />} />
          <Route path="profile" element={<DoctorProfile />} />
          <Route path="availability" element={<AvailabilityManagement />} />
          <Route path="appointments" element={<DoctorAppointments />} />
          <Route path="queue" element={<DoctorQueue />} />
          <Route path="patients" element={<PatientMedicalHistory />} />
          <Route path="consultation" element={<DigitalConsultation />} />
          <Route path="prescriptions" element={<PrescriptionBuilder />} />
          <Route path="lab-requests" element={<LabTestRequests />} />
          <Route path="care-plans" element={<FollowUpCarePlans />} />
        </Route>
      </Route>

      {/* Panel 3: Laboratory Portal */}
      <Route element={<ProtectedRoute allowedRoles={['lab']} />}>
        <Route path="/lab" element={<LabLayout />}>
          <Route index element={<LabDashboard />} />
          <Route path="requests" element={<TestRequests />} />
          <Route path="samples" element={<SampleManagement />} />
          <Route path="reports" element={<ReportManagement />} />
          <Route path="history" element={<ReportHistory />} />
        </Route>
      </Route>

      {/* Panel 4: Hospital Admin Portal */}
      <Route path="/hospital-admin" element={<Navigate to="/admin" replace />} />
      <Route path="/hospital-admin/*" element={<Navigate to="/admin" replace />} />
      <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminDashboard />} />
          <Route path="doctors" element={<DoctorManagement />} />
          <Route path="patients" element={<PatientManagement />} />
          <Route path="staff" element={<StaffManagement />} />
          <Route path="departments" element={<DepartmentManagement />} />
          <Route path="appointments" element={<AppointmentMonitoring />} />
          <Route path="analytics" element={<AdminAnalytics />} />
        </Route>
      </Route>

      {/* Panel 5: Super Admin Portal */}
      <Route element={<ProtectedRoute allowedRoles={['superadmin']} />}>
        <Route path="/super-admin" element={<SuperAdminLayout />}>
          <Route index element={<SuperAdminDashboard />} />
          <Route path="hospitals" element={<HospitalManagement />} />
          <Route path="admins" element={<HospitalAdmins />} />
          <Route path="analytics" element={<PlatformAnalytics />} />
          <Route path="settings" element={<SystemSettings />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
