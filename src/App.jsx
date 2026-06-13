import React from 'react'
import { Routes, Route, useLocation, Navigate } from 'react-router-dom'
import Navbar from './components/Navbar'
import AdminLayout from './components/AdminLayout'
import PharmaLayout from './components/PharmaLayout'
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
import { ToastContainer } from './components/Toast'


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
import PharmaDashboardPage from './features/pharma/PharmaDashboardPage'
import MedicinesPage from './features/pharma/MedicinesPage'
import ConsumablesPage from './features/pharma/ConsumablesPage'
import StockMovementsPage from './features/pharma/StockMovementsPage'
import PharmaPOSPage from './features/pharma/PharmaPOSPage'
import PharmaReportsPage from './features/pharma/PharmaReportsPage'
import PharmaAlertsPage from './features/pharma/PharmaAlertsPage'
import PurchaseOrdersPage from './features/pharma/PurchaseOrdersPage'
import SalesListPage from './features/pharma/SalesListPage'
import { LabReportsProvider } from './features/lab-reports/LabReportsContext'
import LabPortalPage from './features/lab-reports/pages/LabPortalPage'
import LabLayout from './features/lab-reports/components/LabLayout'
import LabDashboardPage from './features/lab-reports/pages/LabDashboardPage'
import LabCriticalAlertsPage from './features/lab-reports/pages/LabCriticalAlertsPage'
import LabTestCatalogPage from './features/lab-reports/pages/LabTestCatalogPage'
import LabBillingPage from './features/lab-reports/pages/LabBillingPage'
import LabAnalyticsPage from './features/lab-reports/pages/LabAnalyticsPage'
import LabOrderDetailPage from './features/lab-reports/pages/LabOrderDetailPage'

// IPD Module
import IpdLayout from './features/ipd/components/IpdLayout'
import IpdDashboardPage from './features/ipd/pages/IpdDashboardPage'
import IpdAdmissionsPage from './features/ipd/pages/IpdAdmissionsPage'
import IpdAdmissionDetailPage from './features/ipd/pages/IpdAdmissionDetailPage'
import IpdBedManagementPage from './features/ipd/pages/IpdBedManagementPage'
import IpdPatientsPage from './features/ipd/pages/IpdPatientsPage'
import IpdTreatmentPage from './features/ipd/pages/IpdTreatmentPage'
import IpdNursingNotesPage from './features/ipd/pages/IpdNursingNotesPage'
import IpdBillingPage from './features/ipd/pages/IpdBillingPage'
import IpdDischargePage from './features/ipd/pages/IpdDischargePage'
import IpdReportsPage from './features/ipd/pages/IpdReportsPage'

const App = () => {
  const location = useLocation();
  const isAuthPage = ['/login', '/signup', '/welcome', '/account-type', '/details', '/subscription', '/checkout', '/hospital-details', '/upload-documents'].includes(location.pathname) || location.pathname.startsWith('/dashboard') || location.pathname.startsWith('/staff') || location.pathname.startsWith('/patients') || location.pathname.startsWith('/appointments') || location.pathname.startsWith('/prescriptions') || location.pathname.startsWith('/reports') || location.pathname.startsWith('/referrals') || location.pathname.startsWith('/billing') || location.pathname.startsWith('/analytics') || location.pathname.startsWith('/follow-ups') || location.pathname.startsWith('/video-consultation') || location.pathname.startsWith('/history') || location.pathname.startsWith('/organization') || location.pathname.startsWith('/settings') || location.pathname.startsWith('/pharma') || location.pathname.startsWith('/lab/') || location.pathname.startsWith('/lab-reports') || location.pathname.startsWith('/ipd');

  return (
    <>
      <ToastContainer />
      {!isAuthPage && <Navbar />}
      <LabReportsProvider>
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
        <Route path="/pharma" element={<PharmaLayout><PharmaDashboardPage /></PharmaLayout>} />
        <Route path="/pharma/medicines" element={<PharmaLayout><MedicinesPage /></PharmaLayout>} />
        <Route path="/pharma/consumables" element={<PharmaLayout><ConsumablesPage /></PharmaLayout>} />
        <Route path="/pharma/stock" element={<PharmaLayout><StockMovementsPage /></PharmaLayout>} />
        <Route path="/pharma/pos" element={<PharmaLayout><PharmaPOSPage /></PharmaLayout>} />
        <Route path="/pharma/reports" element={<PharmaLayout><PharmaReportsPage /></PharmaLayout>} />
        <Route path="/pharma/alerts" element={<PharmaLayout><PharmaAlertsPage /></PharmaLayout>} />
        <Route path="/pharma/purchases" element={<PharmaLayout><PurchaseOrdersPage /></PharmaLayout>} />
        <Route path="/pharma/sales" element={<PharmaLayout><SalesListPage /></PharmaLayout>} />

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
        <Route path="/pharma/prescriptions" element={<PharmaLayout><PrescriptionListPage /></PharmaLayout>} />
        <Route path="/prescriptions" element={<Navigate to="/pharma/prescriptions" replace />} />
        <Route path="/prescriptions/create" element={<AdminLayout><CreatePrescriptionPage /></AdminLayout>} />

        {/* Legacy /reports → Lab Module (single reports hub) */}
        <Route path="/reports" element={<Navigate to="/lab/reports" replace />} />

        {/* Lab Module */}
        <Route path="/lab" element={<Navigate to="/lab/dashboard" replace />} />
        <Route path="/lab/dashboard" element={<LabLayout><LabDashboardPage /></LabLayout>} />
        <Route path="/lab/incoming-requests" element={<LabLayout><LabPortalPage /></LabLayout>} />
        <Route path="/lab/reports" element={<LabLayout><ReportListPage /></LabLayout>} />
        <Route path="/lab/orders/:id" element={<LabLayout><LabOrderDetailPage /></LabLayout>} />
        <Route path="/lab/critical-alerts" element={<LabLayout><LabCriticalAlertsPage /></LabLayout>} />
        <Route path="/lab/test-catalog" element={<LabLayout><LabTestCatalogPage /></LabLayout>} />
        <Route path="/lab/billing" element={<LabLayout><LabBillingPage /></LabLayout>} />
        <Route path="/lab/analytics" element={<LabLayout><LabAnalyticsPage /></LabLayout>} />

        {/* IPD Module */}
        <Route path="/ipd" element={<Navigate to="/ipd/dashboard" replace />} />
        <Route path="/ipd/dashboard" element={<IpdLayout><IpdDashboardPage /></IpdLayout>} />
        <Route path="/ipd/admissions" element={<IpdLayout><IpdAdmissionsPage /></IpdLayout>} />
        <Route path="/ipd/admissions/:id" element={<IpdLayout><IpdAdmissionDetailPage /></IpdLayout>} />
        <Route path="/ipd/beds" element={<IpdLayout><IpdBedManagementPage /></IpdLayout>} />
        <Route path="/ipd/patients" element={<IpdLayout><IpdPatientsPage /></IpdLayout>} />
        <Route path="/ipd/treatment" element={<IpdLayout><IpdTreatmentPage /></IpdLayout>} />
        <Route path="/ipd/nursing-notes" element={<IpdLayout><IpdNursingNotesPage /></IpdLayout>} />
        <Route path="/ipd/billing" element={<IpdLayout><IpdBillingPage /></IpdLayout>} />
        <Route path="/ipd/discharge" element={<IpdLayout><IpdDischargePage /></IpdLayout>} />
        <Route path="/ipd/reports" element={<IpdLayout><IpdReportsPage /></IpdLayout>} />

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
      </LabReportsProvider>
      {!isAuthPage && <Footer />}
    </>
  )
}







export default App