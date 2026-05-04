import { useEffect } from 'react';
import { HashRouter, Routes, Route } from 'react-router-dom';
import { Home } from '@/pages/Home';
import { Project } from '@/pages/Project';
import { NotificationBanner } from '@/components/layout/NotificationBanner';
import { ReminderToastHost } from '@/components/layout/ReminderToastHost';
import { PWAUpdateBanner } from '@/components/layout/PWAUpdateBanner';
import { OfflineBanner } from '@/components/layout/OfflineBanner';
import { useReminderStore } from '@/store/reminderStore';
import { useFocusTimerStore } from '@/store/focusTimerStore';

export default function App() {
  const { start, stop } = useReminderStore();

  useEffect(() => {
    useFocusTimerStore.getState().hydrateFromLocalStorage();
    start();
    return () => stop();
  }, [start, stop]);

  return (
    <div className="min-h-screen bg-slate-50">
      <PWAUpdateBanner />
      <OfflineBanner />
      <NotificationBanner />
      <ReminderToastHost />
      <HashRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/project/:id" element={<Project />} />
        </Routes>
      </HashRouter>
    </div>
  );
}
