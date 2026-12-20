import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes, Navigate, useLocation } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import ScrollToTop from './components/ScrollToTop';
import LogoSplash from '@/components/LogoSplash';
import Layout from '@/components/Layout';
import AdminLayout from '@/components/admin/AdminLayout';
import NotifyToasts from '@/components/NotifyToasts';
import useAppNotifications from '@/hooks/useAppNotifications';

const Login = lazy(() => import('@/pages/Login'));
const Register = lazy(() => import('@/pages/Register'));
const ForgotPassword = lazy(() => import('@/pages/ForgotPassword'));
const ResetPassword = lazy(() => import('@/pages/ResetPassword'));
const ChangePassword = lazy(() => import('@/pages/ChangePassword'));
const Setup = lazy(() => import('@/pages/Setup'));
const Home = lazy(() => import('@/pages/Home'));
const Tasks = lazy(() => import('@/pages/Tasks'));
const TaskDetail = lazy(() => import('@/pages/TaskDetail'));
const TaskDiscussion = lazy(() => import('@/pages/TaskDiscussion'));
const Assistant = lazy(() => import('@/pages/Assistant'));
const Reports = lazy(() => import('@/pages/Reports'));
const Profile = lazy(() => import('@/pages/Profile'));
const ManagerDashboard = lazy(() => import('@/pages/ManagerDashboard'));
const Transparency = lazy(() => import('@/pages/Transparency'));
const Calendar = lazy(() => import('@/pages/Calendar'));
const Sop = lazy(() => import('@/pages/Sop'));
const TeamManagement = lazy(() => import('@/pages/TeamManagement'));
const TeamTasks = lazy(() => import('@/pages/TeamTasks'));
const PersonProfile = lazy(() => import('@/pages/PersonProfile'));
const ReportAgent = lazy(() => import('@/pages/ReportAgent'));
const UserDirectory = lazy(() => import('@/pages/UserDirectory'));
const Delegations = lazy(() => import('@/pages/Delegations'));
const AdminDashboard = lazy(() => import('@/pages/admin/AdminDashboard'));
const AdminEmployees = lazy(() => import('@/pages/admin/AdminEmployees'));
const AdminEmployeeDetail = lazy(() => import('@/pages/admin/AdminEmployeeDetail'));
const Customers = lazy(() => import('@/pages/crm/Customers'));
const CustomerDetail = lazy(() => import('@/pages/crm/CustomerDetail'));
const Orders = lazy(() => import('@/pages/crm/Orders'));
const FollowUps = lazy(() => import('@/pages/crm/FollowUps'));
const PageNotFound = lazy(() => import('./lib/PageNotFound'));
const Forbidden = lazy(() => import('./pages/Forbidden'));

const PUBLIC_ROUTES = ['/login', '/register', '/forgot-password', '/reset-password', '/setup', '/change-password'];

function ScreenLoader() {
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-background" role="status" aria-label="در حال بارگذاری">
      <div className="w-8 h-8 border-2 border-border border-t-primary rounded-full animate-spin" />
    </div>
  );
}

const AuthenticatedApp = () => {
  const { isLoadingAuth, isAuthenticated, user } = useAuth();
  const location = useLocation();
  const isPublicRoute = PUBLIC_ROUTES.some(route => location.pathname.startsWith(route));

  if (isLoadingAuth) return <ScreenLoader />;

  if (isPublicRoute) {
    return (
      <Suspense fallback={<ScreenLoader />}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/setup" element={<Setup />} />
          <Route path="/change-password" element={<ChangePassword />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/register" element={<Register />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </Suspense>
    );
  }

  if (!isAuthenticated) {
    const nextPath = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?next=${nextPath}`} replace />;
  }

  if (user?.must_change_password) {
    return <Navigate to="/change-password" replace />;
  }

  return (
    <Suspense fallback={<ScreenLoader />}>
      <NotifyHost />
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/tasks" element={<Tasks />} />
          <Route path="/tasks/:id" element={<TaskDetail />} />
          <Route path="/tasks/:id/discussion" element={<TaskDiscussion />} />
          <Route path="/assistant" element={<Assistant />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/dashboard" element={<ManagerDashboard />} />
          <Route path="/transparency" element={<Transparency />} />
          <Route path="/calendar" element={<Calendar />} />
          <Route path="/sop" element={<Sop />} />
          <Route path="/team" element={<TeamManagement />} />
          <Route path="/team-tasks" element={<TeamTasks />} />
          <Route path="/team/:id/profile" element={<PersonProfile />} />
          <Route path="/report-agent" element={<ReportAgent />} />
          <Route path="/users" element={<UserDirectory />} />
          <Route path="/delegations" element={<Delegations />} />
          <Route path="/customers" element={<Customers />} />
          <Route path="/customers/:id" element={<CustomerDetail />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/follow-ups" element={<FollowUps />} />
        </Route>
        <Route element={<AdminLayout />}>
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/employees" element={<AdminEmployees />} />
          <Route path="/admin/employees/:id" element={<AdminEmployeeDetail />} />
        </Route>
        <Route path="/403" element={<Forbidden />} />
        <Route path="*" element={<PageNotFound />} />
      </Routes>
    </Suspense>
  );
};

function NotifyHost() {
  const notify = useAppNotifications();
  return <NotifyToasts items={notify.toasts} onOpen={notify.openToast} onDismiss={notify.dismissToast} />;
}

function App() {
  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <ScrollToTop />
          <LogoSplash />
          <AuthenticatedApp />
        </Router>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
  );
}

export default App
