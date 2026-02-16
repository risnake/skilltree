import { Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './components/layout/Layout';
import { DashboardPage } from './components/dashboard/DashboardPage';
import { SkillTreePage } from './components/graph/SkillTreePage';
import { LogPage } from './components/log/LogPage';
import { AchievementsPage } from './components/dashboard/AchievementsPage';

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/tree" element={<SkillTreePage />} />
        <Route path="/log" element={<LogPage />} />
        <Route path="/achievements" element={<AchievementsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
