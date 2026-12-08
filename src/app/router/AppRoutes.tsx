import type { ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Flex, Result, Spin } from 'antd';
import { AdminLayout } from '@/layouts/AdminLayout';
import { InstructorLayout } from '@/layouts/InstructorLayout';
import { OwnerLayout } from '@/layouts/OwnerLayout';
import { StudentLayout } from '@/layouts/StudentLayout';
import { TeacherLayout } from '@/layouts/TeacherLayout';
import { AcceptInvitationPage } from '@/modules/auth/pages/AcceptInvitationPage';
import { ConfirmEmailPage } from '@/modules/auth/pages/ConfirmEmailPage';
import { ForgotPasswordPage } from '@/modules/auth/pages/ForgotPasswordPage';
import { LoginPage } from '@/modules/auth/pages/LoginPage';
import { RegisterPage } from '@/modules/auth/pages/RegisterPage';
import { ResetPasswordPage } from '@/modules/auth/pages/ResetPasswordPage';
import { AdminDashboardPage } from '@/modules/dashboard/pages/AdminDashboardPage';
import { InstructorDashboardPage } from '@/modules/dashboard/pages/InstructorDashboardPage';
import { OwnerDashboardPage } from '@/modules/dashboard/pages/OwnerDashboardPage';
import { StudentDashboardPage } from '@/modules/dashboard/pages/StudentDashboardPage';
import { TeacherDashboardPage } from '@/modules/dashboard/pages/TeacherDashboardPage';
import { ProfilePage } from '@/modules/profile/pages/ProfilePage';
import { SchoolSettingsPage } from '@/modules/organization/pages/SchoolSettingsPage';
import { AdminPracticePage } from '@/modules/practice/pages/AdminPracticePage';
import { InstructorPracticePage } from '@/modules/practice/pages/InstructorPracticePage';
import { StudentPracticePage } from '@/modules/practice/pages/StudentPracticePage';
import { AdminSchedulePage } from '@/modules/schedule/pages/AdminSchedulePage';
import { InstructorSchedulePage } from '@/modules/schedule/pages/InstructorSchedulePage';
import { StudentSchedulePage } from '@/modules/schedule/pages/StudentSchedulePage';
import { TeacherAttendancePage } from '@/modules/schedule/pages/TeacherAttendancePage';
import { TeacherSchedulePage } from '@/modules/schedule/pages/TeacherSchedulePage';
import { CarCardPage } from '@/modules/cars/pages/CarCardPage';
import { CarsPage } from '@/modules/cars/pages/CarsPage';
import { CourseEditorPage } from '@/modules/courses/pages/CourseEditorPage';
import { CoursesPage } from '@/modules/courses/pages/CoursesPage';
import { StudentTheoryPage } from '@/modules/courses/pages/StudentTheoryPage';
import { GroupCardPage } from '@/modules/groups/pages/GroupCardPage';
import { GroupsPage } from '@/modules/groups/pages/GroupsPage';
import { InstructorAvailabilityPage } from '@/modules/instructors/pages/InstructorAvailabilityPage';
import { PaymentsPage } from '@/modules/payments/pages/PaymentsPage';
import { StudentPaymentsPage } from '@/modules/payments/pages/StudentPaymentsPage';
import { MyLearningPage } from '@/modules/students/pages/MyLearningPage';
import { StudentCardPage } from '@/modules/students/pages/StudentCardPage';
import { StudentsPage } from '@/modules/students/pages/StudentsPage';
import { StudentTakeTestPage } from '@/modules/tests/pages/StudentTakeTestPage';
import { StudentTestsPage } from '@/modules/tests/pages/StudentTestsPage';
import { TestAttemptPage } from '@/modules/tests/pages/TestAttemptPage';
import { TestAttemptsPage } from '@/modules/tests/pages/TestAttemptsPage';
import { TestEditorPage } from '@/modules/tests/pages/TestEditorPage';
import { TestsPage } from '@/modules/tests/pages/TestsPage';
import { NotificationsPage } from '@/modules/notifications/pages/NotificationsPage';
import { InviteAdminPage } from '@/modules/invitations/pages/InviteAdminPage';
import { AdminUsersPage } from '@/modules/users/pages/AdminUsersPage';
import { MemberCardPage } from '@/modules/users/pages/MemberCardPage';
import { PlaceholderPage } from '@/shared/components/PlaceholderPage';
import { ProtectedRoute } from '@/app/router/ProtectedRoute';
import { homeRouteForRole } from '@/app/router/roleHome';
import { useAuthSession } from '@/app/router/useAuthSession';

const guestOnly = (token: string | null, userRole: string | undefined, page: ReactNode) =>
  token && userRole ? <Navigate to="/" replace /> : page;

export const AppRoutes = () => {
  const { token, userRole, isBootstrapping } = useAuthSession();

  if (isBootstrapping) {
    return (
      <Flex align="center" justify="center" style={{ height: '100vh' }}>
        <Spin size="large" description="Завантаження..." />
      </Flex>
    );
  }

  return (
    <Routes>
      <Route path="/login" element={guestOnly(token, userRole, <LoginPage />)} />
      <Route path="/register" element={guestOnly(token, userRole, <RegisterPage />)} />
      <Route
        path="/forgot-password"
        element={guestOnly(token, userRole, <ForgotPasswordPage />)}
      />
      <Route path="/reset-password" element={guestOnly(token, userRole, <ResetPasswordPage />)} />
      <Route path="/confirm-email" element={<ConfirmEmailPage />} />
      <Route path="/invite" element={<AcceptInvitationPage />} />
      <Route path="/accept-invitation" element={<AcceptInvitationPage />} />
      <Route path="/" element={<Navigate to={homeRouteForRole(userRole)} replace />} />

      <Route element={<ProtectedRoute allowedRoles={['OWNER']} userRole={userRole} />}>
        <Route element={<OwnerLayout />}>
          <Route path="/owner/dashboard" element={<OwnerDashboardPage />} />
          <Route path="/owner/admins" element={<InviteAdminPage />} />
          <Route path="/owner/branches" element={<PlaceholderPage title="Філії та статистика" />} />
          <Route path="/owner/payments" element={<PaymentsPage />} />
          <Route path="/owner/notifications" element={<NotificationsPage />} />
          <Route path="/owner/profile" element={<ProfilePage />} />
          <Route path="/owner/school-settings" element={<SchoolSettingsPage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['ADMIN']} userRole={userRole} />}>
        <Route element={<AdminLayout />}>
          <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
          <Route path="/admin/users" element={<AdminUsersPage />} />
          <Route path="/admin/users/:id" element={<MemberCardPage />} />
          <Route path="/admin/students" element={<StudentsPage />} />
          <Route path="/admin/students/:id" element={<StudentCardPage />} />
          <Route path="/admin/groups" element={<GroupsPage />} />
          <Route path="/admin/groups/:id" element={<GroupCardPage />} />
          <Route path="/admin/cars" element={<CarsPage />} />
          <Route path="/admin/cars/:id" element={<CarCardPage />} />
          <Route path="/admin/schedule" element={<AdminSchedulePage />} />
          <Route
            path="/admin/instructor-schedule"
            element={<InstructorAvailabilityPage mode="admin" />}
          />
          <Route path="/admin/theory" element={<CoursesPage />} />
          <Route path="/admin/theory/:courseId" element={<CourseEditorPage />} />
          <Route path="/admin/practice" element={<AdminPracticePage />} />
          <Route path="/admin/tests" element={<TestsPage />} />
          <Route path="/admin/tests/attempts" element={<TestAttemptsPage />} />
          <Route path="/admin/tests/attempts/:attemptId" element={<TestAttemptPage />} />
          <Route path="/admin/tests/:testId" element={<TestEditorPage />} />
          <Route path="/admin/topics" element={<Navigate to="/admin/tests" replace />} />
          <Route path="/admin/payments" element={<PaymentsPage />} />
          <Route path="/admin/notifications" element={<NotificationsPage />} />
          <Route path="/admin/profile" element={<ProfilePage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['TEACHER']} userRole={userRole} />}>
        <Route element={<TeacherLayout />}>
          <Route path="/teacher/dashboard" element={<TeacherDashboardPage />} />
          <Route path="/teacher/schedule" element={<TeacherSchedulePage />} />
          <Route path="/teacher/profile" element={<ProfilePage />} />
          <Route
            path="/teacher/my-groups"
            element={<GroupsPage mode="view" cardPathPrefix="/teacher/my-groups" />}
          />
          <Route
            path="/teacher/my-groups/:id"
            element={<GroupCardPage mode="view" listPath="/teacher/my-groups" />}
          />
          <Route
            path="/teacher/my-students"
            element={<StudentsPage mode="view" cardPathPrefix="/teacher/my-students" />}
          />
          <Route
            path="/teacher/my-students/:id"
            element={<StudentCardPage mode="view" listPath="/teacher/my-students" />}
          />
          <Route
            path="/teacher/theory"
            element={<CoursesPage mode="content" cardPathPrefix="/teacher/theory" />}
          />
          <Route
            path="/teacher/theory/:courseId"
            element={<CourseEditorPage mode="content" listPath="/teacher/theory" />}
          />
          <Route
            path="/teacher/tests"
            element={<TestsPage mode="manage" cardPathPrefix="/teacher/tests" />}
          />
          <Route
            path="/teacher/tests/attempts"
            element={<TestAttemptsPage listPath="/teacher/tests" />}
          />
          <Route
            path="/teacher/tests/attempts/:attemptId"
            element={<TestAttemptPage listPath="/teacher/tests/attempts" />}
          />
          <Route
            path="/teacher/tests/:testId"
            element={<TestEditorPage mode="manage" listPath="/teacher/tests" />}
          />
          <Route path="/teacher/attendance" element={<TeacherAttendancePage />} />
          <Route path="/teacher/attendance/:lessonId" element={<TeacherAttendancePage />} />
          <Route path="/teacher/notifications" element={<NotificationsPage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['INSTRUCTOR']} userRole={userRole} />}>
        <Route element={<InstructorLayout />}>
          <Route path="/instructor/dashboard" element={<InstructorDashboardPage />} />
          <Route path="/instructor/profile" element={<ProfilePage />} />
          <Route path="/instructor/schedule" element={<InstructorSchedulePage />} />
          <Route
            path="/instructor/availability"
            element={<InstructorAvailabilityPage mode="self" />}
          />
          <Route path="/instructor/practice" element={<InstructorPracticePage />} />
          <Route
            path="/instructor/cars"
            element={<CarsPage mode="view" cardPathPrefix="/instructor/cars" />}
          />
          <Route
            path="/instructor/cars/:id"
            element={<CarCardPage mode="view" listPath="/instructor/cars" />}
          />
          <Route
            path="/instructor/my-students"
            element={<StudentsPage mode="view" cardPathPrefix="/instructor/my-students" />}
          />
          <Route
            path="/instructor/my-students/:id"
            element={<StudentCardPage mode="view" listPath="/instructor/my-students" />}
          />
          <Route path="/instructor/notifications" element={<NotificationsPage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['STUDENT']} userRole={userRole} />}>
        <Route element={<StudentLayout />}>
          <Route path="/student/dashboard" element={<StudentDashboardPage />} />
          <Route path="/student/profile" element={<ProfilePage />} />
          <Route path="/student/schedule" element={<StudentSchedulePage />} />
          <Route path="/student/theory" element={<StudentTheoryPage />} />
          <Route path="/student/theory/lessons/:lessonId/test" element={<StudentTakeTestPage />} />
          <Route path="/student/tests" element={<StudentTestsPage />} />
          <Route
            path="/student/tests/attempts/:attemptId"
            element={<TestAttemptPage listPath="/student/tests" />}
          />
          <Route path="/student/practice" element={<StudentPracticePage />} />
          <Route path="/student/progress" element={<MyLearningPage />} />
          <Route path="/student/payments" element={<StudentPaymentsPage />} />
          <Route path="/student/notifications" element={<NotificationsPage />} />
        </Route>
      </Route>

      <Route
        path="*"
        element={<Result status="404" title="404" subTitle="Сторінку не знайдено" />}
      />
    </Routes>
  );
};
