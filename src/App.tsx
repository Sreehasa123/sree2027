import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { AppShell } from './components/shell/AppShell';
import { AuthPage } from './pages/AuthPage';
import { HomePage } from './pages/HomePage';
import { CalendarPage } from './pages/CalendarPage';
import { CalendarDayPage } from './pages/CalendarDayPage';
import { JournalPage } from './pages/JournalPage';
import { DsaPage } from './pages/DsaPage';
import { AcademicsPlacementPage } from './pages/AcademicsPlacementPage';
import { CareerPage } from './pages/CareerPage';
import { GlowUpPage } from './pages/GlowUpPage';
import { LifeUnlockedPage } from './pages/LifeUnlockedPage';
import { PlannerPage } from './pages/PlannerPage';
import { PersonalDevPage } from './pages/PersonalDevPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { NssPage } from './pages/NssPage';
import { LeadershipPage } from './pages/LeadershipPage';
import { HackathonsPage } from './pages/HackathonsPage';
import { AchievementsPage } from './pages/AchievementsPage';
import { ResearchPage } from './pages/ResearchPage';
import { MemoriesPage } from './pages/MemoriesPage';
import { IdeologiesPage } from './pages/IdeologiesPage';
import { BirthdayPage } from './pages/BirthdayPage';
import { YearbookPage } from './pages/YearbookPage';
import { SettingsPage } from './pages/SettingsPage';
import { StylePreviewPage } from './pages/StylePreviewPage';
import { DesktopWidgetPage } from './pages/DesktopWidgetPage';

function AppRoutes() {
  const { configured, loading, session, isLocalMode } = useApp();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)]">
        <div className="text-center">
          <p className="font-editorial text-2xl font-semibold text-[var(--text-plum)]">
            MY 2027
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">Opening your private space...</p>
        </div>
      </div>
    );
  }

  if ((!configured || !session) && !isLocalMode) {
    return (
      <Routes>
        <Route
          path="/style-preview"
          element={
            <AppShell>
              <StylePreviewPage />
            </AppShell>
          }
        />
        <Route path="/widget" element={<DesktopWidgetPage />} />
        <Route path="*" element={<AuthPage />} />
      </Routes>
    );
  }

  return (
    <Routes>
      {/* Standalone compact Windows Desktop Widget route (no sidebar) */}
      <Route path="/widget" element={<DesktopWidgetPage />} />

      <Route
        path="*"
        element={
          <AppShell>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/calendar" element={<CalendarPage />} />
              <Route path="/calendar/:date" element={<CalendarDayPage />} />
              <Route path="/journal" element={<JournalPage />} />
              <Route path="/glow-up" element={<GlowUpPage />} />
              <Route path="/planner" element={<PlannerPage />} />
              <Route path="/dsa" element={<DsaPage />} />
              <Route path="/academics-placement" element={<AcademicsPlacementPage />} />
              <Route path="/career" element={<CareerPage />} />
              <Route path="/projects" element={<ProjectsPage />} />
              <Route path="/personal-development" element={<PersonalDevPage />} />
              <Route path="/hackathons" element={<HackathonsPage />} />
              <Route path="/achievements" element={<AchievementsPage />} />
              <Route path="/nss" element={<NssPage />} />
              <Route path="/leadership" element={<LeadershipPage />} />
              <Route path="/research" element={<ResearchPage />} />
              <Route path="/memories" element={<MemoriesPage />} />
              <Route path="/life-unlocked" element={<LifeUnlockedPage />} />
              <Route path="/ideologies" element={<IdeologiesPage />} />
              <Route path="/birthday" element={<BirthdayPage />} />
              <Route path="/yearbook" element={<YearbookPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/style-preview" element={<StylePreviewPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AppShell>
        }
      />
    </Routes>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <AppRoutes />
      </AppProvider>
    </BrowserRouter>
  );
}

export default App;
