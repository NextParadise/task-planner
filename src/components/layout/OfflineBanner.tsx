import { useState, useEffect } from 'react';
import { WifiOff, Wifi } from 'lucide-react';

export function OfflineBanner() {
  const [online, setOnline] = useState(navigator.onLine);
  const [showReconnect, setShowReconnect] = useState(false);

  useEffect(() => {
    const handleOnline = () => {
      setOnline(true);
      setShowReconnect(true);
      setTimeout(() => setShowReconnect(false), 3000);
    };
    const handleOffline = () => {
      setOnline(false);
      setShowReconnect(false);
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (online && !showReconnect) return null;

  if (showReconnect) {
    return (
      <div className="flex items-center gap-2 bg-green-50 px-4 py-1.5 text-xs text-green-600">
        <Wifi size={12} />
        已恢复联网
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 bg-amber-50 px-4 py-1.5 text-xs text-amber-700">
      <WifiOff size={12} />
      当前处于离线模式，数据会保存在本地
    </div>
  );
}
