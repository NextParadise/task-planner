import { useState, useEffect } from 'react';
import { RefreshCw, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export function PWAUpdateBanner() {
  const [showUpdate, setShowUpdate] = useState(false);
  const [registration, setRegistration] = useState<ServiceWorkerRegistration | null>(null);

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.getRegistration().then((reg) => {
      if (!reg) return;
      setRegistration(reg);
      if (reg.waiting) {
        setShowUpdate(true);
        return;
      }
      reg.addEventListener('updatefound', () => {
        const newWorker = reg.installing;
        if (!newWorker) return;
        newWorker.addEventListener('statechange', () => {
          if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
            setShowUpdate(true);
          }
        });
      });
    });
  }, []);

  const handleUpdate = () => {
    if (registration?.waiting) {
      registration.waiting.postMessage('SKIP_WAITING');
    }
    window.location.reload();
  };

  if (!showUpdate) return null;

  return (
    <div className="flex items-center gap-3 bg-green-50 px-4 py-2 text-sm text-green-700">
      <RefreshCw size={14} className="shrink-0" />
      <span className="flex-1 text-xs">发现新版本，刷新后生效</span>
      <Button size="sm" onClick={handleUpdate} className="text-xs">
        刷新
      </Button>
      <button
        onClick={() => setShowUpdate(false)}
        className="rounded p-1 text-green-400 hover:bg-green-100"
      >
        <X size={12} />
      </button>
    </div>
  );
}
