import React from 'react'
import { Routes, Route, useLocation, Navigate } from 'react-router-dom'
import Navbar from './components/Navbar'
import AdminLayout from './components/AdminLayout'
import Footer from './components/Footer'
import HomePage from './features/home/HomePage'
import LoginPage from './features/auth/LoginPage'
import SignupPage from './features/auth/SignupPage'
import WelcomeChoicePage from './features/onboarding/WelcomeChoicePage'
import AccountTypePage from './features/onboarding/AccountTypePage'
import DoctorDetailsPage from './features/onboarding/DoctorDetailsPage'
import SubscriptionPlansPage from './features/subscription/SubscriptionPlansPage'
import SuperAdminDashboard from './features/super-admin/dashboard/SuperAdminDashboard'
import HospitalDetailsPage from './features/documents/HospitalDetailsPage'
import DocumentUploadPage from './features/documents/DocumentUploadPage'
import CheckoutWizard from './features/super-admin/checkout/CheckoutWizard'

// Staff Management Module
import StaffListPage from './features/staff/StaffListPage'
import AddStaffPage from './features/staff/AddStaffPage'
import EditStaffPage from './features/staff/EditStaffPage'
import StaffProfilePage from './features/staff/StaffProfilePage'
import StaffDocumentsPage from './features/staff/StaffDocumentsPage'

// Patient Management Module
import PatientListPage from './features/patients/PatientListPage'
import AddPatientPage from './features/patients/AddPatientPage'
import PatientProfilePage from './features/patients/PatientProfilePage'
import PatientQuickActionsPage from './features/patients/PatientQuickActionsPage'
import ReschedulePatientPage from './features/patients/ReschedulePatientPage'

// Referrals Module
import ReferralsPage from './features/referrals/ReferralsPage'

// Billing Module
import BillingPage from './features/billing/BillingPage'

// Analytics Module
import AnalyticsPage from './features/analytics/AnalyticsPage'
import HistoryPage from './features/history/HistoryPage'

// Prescriptions Module
import PrescriptionListPage from './features/prescriptions/pages/PrescriptionListPage'
import CreatePrescriptionPage from './features/prescriptions/pages/CreatePrescriptionPage'

// Appointments Module
import TodayAppointmentsPage from './features/appointments/pages/TodayAppointmentsPage'

// Follow-ups Module
import FollowUpListPage from './features/follow-ups/pages/FollowUpListPage'

// Video Consultation Module
import VideoConsultationListPage from './features/video/VideoConsultationListPage'
import VideoConsultationRoom from './features/video/VideoConsultationRoom'
import ReportListPage from './features/reports/pages/ReportListPage'
import OrganizationPage from './features/organization/OrganizationPage'
import SettingsPage from './features/settings/SettingsPage'

const App = () => {
  const location = useLocation();
  const isAuthPage = ['/login', '/signup', '/welcome', '/account-type', '/details', '/subscription', '/checkout', '/hospital-details', '/upload-documents'].includes(location.pathname) || location.pathname.startsWith('/dashboard') || location.pathname.startsWith('/staff') || location.pathname.startsWith('/patients') || location.pathname.startsWith('/appointments') || location.pathname.startsWith('/prescriptions') || location.pathname.startsWith('/reports') || location.pathname.startsWith('/referrals') || location.pathname.startsWith('/billing') || location.pathname.startsWith('/analytics') || location.pathname.startsWith('/follow-ups') || location.pathname.startsWith('/video-consultation') || location.pathname.startsWith('/history') || location.pathname.startsWith('/organization') || location.pathname.startsWith('/settings');

  return (
    <>
      {!isAuthPage && <Navbar />}
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/welcome" element={<WelcomeChoicePage />} />
        <Route path="/account-type" element={<AccountTypePage />} />
        <Route path="/details" element={<DoctorDetailsPage />} />
        <Route path="/subscription" element={<SubscriptionPlansPage />} />
        <Route path="/hospital-details" element={<HospitalDetailsPage />} />
        <Route path="/upload-documents" element={<DocumentUploadPage />} />
        <Route path="/checkout" element={<CheckoutWizard />} />
        <Route path="/dashboard" element={<Navigate to="/dashboard/superadmindashboard" replace />} />
        <Route path="/dashboard/superadmindashboard" element={<AdminLayout><SuperAdminDashboard /></AdminLayout>} />

        {/* Staff Management Routes */}
        <Route path="/staff" element={<AdminLayout><StaffListPage /></AdminLayout>} />
        <Route path="/staff/add" element={<AdminLayout><AddStaffPage /></AdminLayout>} />
        <Route path="/staff/edit/:id" element={<AdminLayout><EditStaffPage /></AdminLayout>} />
        <Route path="/staff/view/:id" element={<AdminLayout><StaffProfilePage /></AdminLayout>} />
        <Route path="/staff/documents/:id" element={<AdminLayout><StaffDocumentsPage /></AdminLayout>} />

        {/* Patient Management Routes */}
        <Route path="/patients" element={<AdminLayout><PatientListPage /></AdminLayout>} />
        <Route path="/patients/add" element={<AdminLayout><AddPatientPage /></AdminLayout>} />
        <Route path="/patients/view/:id" element={<AdminLayout><PatientProfilePage /></AdminLayout>} />
        <Route path="/patients/reschedule/:id" element={<AdminLayout><ReschedulePatientPage /></AdminLayout>} />
        <Route path="/patients/view/:id/quick-actions" element={<AdminLayout><PatientQuickActionsPage /></AdminLayout>} />

        {/* Referrals Route */}
        <Route path="/referrals" element={<AdminLayout><ReferralsPage /></AdminLayout>} />

        {/* Billing Route */}
        <Route path="/billing" element={<AdminLayout><BillingPage /></AdminLayout>} />

        {/* Appointments Route */}
        <Route path="/appointments" element={<AdminLayout><TodayAppointmentsPage /></AdminLayout>} />

        {/* Prescriptions Routes */}
        <Route path="/prescriptions" element={<AdminLayout><PrescriptionListPage /></AdminLayout>} />
        <Route path="/prescriptions/create" element={<AdminLayout><CreatePrescriptionPage /></AdminLayout>} />

        {/* Reports Route */}
        <Route path="/reports" element={<AdminLayout><ReportListPage /></AdminLayout>} />

        {/* Analytics Route */}
        <Route path="/analytics" element={<AdminLayout><AnalyticsPage /></AdminLayout>} />

        {/* History Route */}
        <Route path="/history" element={<AdminLayout><HistoryPage /></AdminLayout>} />

        {/* Follow-ups Route */}
        <Route path="/follow-ups" element={<AdminLayout><FollowUpListPage /></AdminLayout>} />

        {/* Video Consultation Routes */}
        <Route path="/video-consultation" element={<AdminLayout><VideoConsultationListPage /></AdminLayout>} />
        <Route path="/video-consultation/room/:id" element={<VideoConsultationRoom />} />
        <Route path="/organization" element={<AdminLayout><OrganizationPage /></AdminLayout>} />
        <Route path="/settings" element={<AdminLayout><SettingsPage /></AdminLayout>} />
      </Routes>
      {!isAuthPage && <Footer />}
    </>
  )
}







export default App