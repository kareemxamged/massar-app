import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
// import Register from './pages/Register'; // REMOVED: Admin-only account creation
import PrivateRoute from './components/PrivateRoute';
import RootRedirect from './components/RootRedirect';
import LoadingSpinner from './components/LoadingSpinner';

// Each page is fetched when someone opens it, so the first visit stays light.
const Layout = lazy(() => import('./components/Layout'));
const Login = lazy(() => import('./pages/Login'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const Unauthorized = lazy(() => import('./pages/Unauthorized'));
const StudentDashboard = lazy(() => import('./pages/student/StudentDashboard'));
const ExamsList = lazy(() => import('./pages/student/ExamsList'));
const ExamDetails = lazy(() => import('./pages/student/ExamDetails'));
const ExamEngine = lazy(() => import('./pages/student/ExamEngine/ExamEngine'));
const ExamResult = lazy(() => import('./pages/student/ExamResult/ExamResult'));
const ExamReview = lazy(() => import('./pages/student/ExamReview/ExamReview'));
const StudentResults = lazy(() => import('./pages/student/StudentResults'));
const StudentSchedule = lazy(() => import('./pages/student/StudentSchedule'));
const StudentCourses = lazy(() => import('./pages/student/StudentCourses'));
const StudentCourseDetails = lazy(() => import('./pages/student/StudentCourseDetails'));
const StudentProfile = lazy(() => import('./pages/student/StudentProfile'));
const TeacherDashboard = lazy(() => import('./pages/TeacherDashboard'));
const TeacherCourses = lazy(() => import('./pages/teacher/TeacherCourses/TeacherCourses'));
const ExamCreator = lazy(() => import('./features/exam-creator/ExamCreator'));
const ManageExams = lazy(() => import('./pages/teacher/ManageExams/ManageExams'));
const TeacherProfile = lazy(() => import('./pages/teacher/TeacherProfile/TeacherProfile'));
const TeacherStudents = lazy(() => import('./pages/teacher/TeacherStudents/TeacherStudents'));
const TeacherStudentProfile = lazy(() => import('./pages/teacher/TeacherStudentProfile/TeacherStudentProfile'));
const TeacherNotifications = lazy(() => import('./pages/teacher/TeacherNotifications/TeacherNotifications'));
const QuestionBank = lazy(() => import('./pages/teacher/QuestionBank/QuestionBank'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const AdminStudents = lazy(() => import('./pages/admin/AdminStudents'));
const AdminTeachers = lazy(() => import('./pages/admin/AdminTeachers'));
const AdminContentOversight = lazy(() => import('./pages/admin/AdminContentOversight'));
const AdminSecurity = lazy(() => import('./pages/admin/AdminSecurity'));
const AdminSettings = lazy(() => import('./pages/admin/AdminSettings'));
const AdminProfile = lazy(() => import('./pages/admin/AdminProfile'));
const AdminLogin = lazy(() => import('./pages/admin/AdminLogin'));
const AdminNotifications = lazy(() => import('./pages/admin/AdminNotifications'));

function App() {
    return (
        <Suspense fallback={<LoadingSpinner fullScreen />}>
        <Routes>
            <Route path="/" element={<RootRedirect />} />
            <Route path="/login" element={<Login />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            {/* ... rest of routes */}
            {/* REMOVED: Public registration disabled - Admin-only account creation via dashboard */}
            <Route path="/register" element={<Navigate to="/login" replace />} />
            <Route path="/unauthorized" element={<Unauthorized />} />
            <Route path="/admin/login" element={<AdminLogin />} />

            {/* Protected Routes wrapped in common Layout */}

            {/* Fullscreen Exam Route (No Sidebar) */}
            <Route element={<PrivateRoute allowedRoles={['student']} />}>
                <Route path="/student/exams/:id/take" element={<ExamEngine />} />
            </Route>

            <Route element={<Layout />}>
                {/* Student Routes */}
                <Route element={<PrivateRoute allowedRoles={['student']} />}>
                    <Route path="/student/dashboard" element={<StudentDashboard />} />
                    <Route path="/student/exams" element={<ExamsList />} />
                    <Route path="/student/exams/:id" element={<ExamDetails />} />
                    <Route path="/student/exams/:id/result" element={<ExamResult />} />
                    <Route path="/student/exams/:id/review" element={<ExamReview />} />
                    <Route path="/student/results" element={<StudentResults />} />
                    <Route path="/student/results" element={<StudentResults />} />
                    <Route path="/student/schedule" element={<StudentSchedule />} />
                    <Route path="/student/courses" element={<StudentCourses />} />
                    <Route path="/student/courses/:id" element={<StudentCourseDetails />} />
                    <Route path="/student/profile" element={<StudentProfile />} />
                    <Route path="/student/*" element={<Navigate to="/student/dashboard" replace />} />
                </Route>

                {/* Teacher Routes */}
                <Route element={<PrivateRoute allowedRoles={['teacher', 'admin']} />}>
                    <Route path="/teacher/dashboard" element={<TeacherDashboard />} />
                    <Route path="/teacher/courses" element={<TeacherCourses />} />
                    <Route path="/teacher/create-exam" element={<ExamCreator />} />
                    <Route path="/teacher/exams" element={<ManageExams />} />
                    <Route path="/teacher/students" element={<TeacherStudents />} />
                    <Route path="/teacher/students/:studentId" element={<TeacherStudentProfile />} />
                    <Route path="/teacher/notifications" element={<TeacherNotifications />} />
                    <Route path="/teacher/question-bank" element={<QuestionBank />} />
                    <Route path="/teacher/profile" element={<TeacherProfile />} />
                    <Route path="/teacher/*" element={<Navigate to="/teacher/dashboard" replace />} />
                </Route>

                {/* Admin Routes - Account creation now Admin-only */}
                <Route element={<PrivateRoute allowedRoles={['admin']} />}>
                    <Route path="/admin/dashboard" element={<AdminDashboard />} />
                    <Route path="/admin/students" element={<AdminStudents />} />
                    <Route path="/admin/teachers" element={<AdminTeachers />} />
                    <Route path="/admin/content" element={<AdminContentOversight />} />
                    <Route path="/admin/security" element={<AdminSecurity />} />
                    <Route path="/admin/settings" element={<AdminSettings />} />
                    <Route path="/admin/profile" element={<AdminProfile />} />
                    <Route path="/admin/notifications" element={<AdminNotifications />} />
                    <Route path="/admin/*" element={<Navigate to="/admin/dashboard" replace />} />
                </Route>
            </Route>

            {/* Default Redirect */}
            <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
        </Suspense>
    );
}

export default App;
