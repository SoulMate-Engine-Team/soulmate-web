import { lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import Layout from './components/layout/Layout';
import ProtectedRoute from './components/layout/ProtectedRoute';
import HomePage from './pages/HomePage';
const GamesPage = lazy(() => import('./pages/GamesPage'));
const GameDetailPage = lazy(() => import('./pages/GameDetailPage'));
const GameFormPage = lazy(() => import('./pages/GameFormPage'));
const TutorialsPage = lazy(() => import('./pages/TutorialsPage'));
const TutorialDetailPage = lazy(() => import('./pages/TutorialDetailPage'));
const TutorialFormPage = lazy(() => import('./pages/TutorialFormPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const LibraryPage = lazy(() => import('./pages/LibraryPage'));
const ChangelogPage = lazy(() => import('./pages/ChangelogPage'));
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage'));
const AdminPage = lazy(() => import('./pages/admin/AdminPage'));
const AchievementsPage = lazy(() => import('./pages/AchievementsPage'));
const LoginPage = lazy(() => import('./pages/AuthPages').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('./pages/AuthPages').then((m) => ({ default: m.RegisterPage })));
const NotFoundPage = lazy(() => import('./pages/AuthPages').then((m) => ({ default: m.NotFoundPage })));

// Pages are code-split so the first load only downloads the home page.
// Guest: everything without ProtectedRoute. Developer: ProtectedRoute. Admin: ProtectedRoute role="admin".
export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="games" element={<GamesPage />} />
        <Route path="games/new" element={<ProtectedRoute><GameFormPage /></ProtectedRoute>} />
        <Route path="games/:id" element={<GameDetailPage />} />
        <Route path="games/:id/edit" element={<ProtectedRoute><GameFormPage /></ProtectedRoute>} />
        <Route path="tutorials" element={<TutorialsPage />} />
        <Route path="tutorials/new" element={<ProtectedRoute><TutorialFormPage /></ProtectedRoute>} />
        <Route path="tutorials/:id" element={<TutorialDetailPage />} />
        <Route path="tutorials/:id/edit" element={<ProtectedRoute><TutorialFormPage /></ProtectedRoute>} />
        <Route path="u/:username" element={<ProfilePage />} />
        <Route path="library" element={<ProtectedRoute><LibraryPage /></ProtectedRoute>} />
        <Route path="changelog" element={<ChangelogPage />} />
        <Route path="analytics" element={<AnalyticsPage />} />
        <Route path="achievements" element={<AchievementsPage />} />
        <Route path="admin" element={<ProtectedRoute role="admin"><AdminPage /></ProtectedRoute>} />
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
