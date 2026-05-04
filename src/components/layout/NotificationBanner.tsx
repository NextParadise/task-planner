import { useState, useEffect } from 'react';
import { Bell, X } from 'lucide-react';
import { useNotificationPermission } from '@/hooks/useNotificationPermission';
import { Button } from '@/components/ui/Button';

const DISMISS_KEY = 'notification-banner-dismissed';

export function NotificationBanner() {
  const { permission, requestPermission, supported } =
    useNotificationPermission();
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (sessionStorage.getItem(DISMISS_KEY) === 'true') {
      setDismissed(true);
    }
  }, []);

  const dismiss = () => {
    setDismissed(true);
    sessionStorage.setItem(DISMISS_KEY, 'true');
  };

  if (!supported) return null;
  if (permission === 'granted') return null;
  if (dismissed) return null;

  // 被浏览器阻止
  if (permission === 'denied') {
    return (
      <div className="flex items-center justify-between bg-amber-50 px-4 py-2 text-xs text-amber-700">
        <span>通知已被浏览器阻止，请在地址栏权限中开启</span>
        <button onClick={dismiss} className="ml-2 rounded p-1 hover:bg-amber-100">
          <X size={12} />
        </button>
      </div>
    );
  }

  // default 状态：请求权限
  return (
    <div className="flex items-center gap-3 bg-blue-50 px-4 py-2 text-sm text-blue-700">
      <Bell size={14} className="shrink-0" />
      <span className="flex-1 text-xs">启用浏览器通知，任务到点时提醒你</span>
      <Button size="sm" onClick={requestPermission} className="text-xs">
        启用通知
      </Button>
      <button
        onClick={dismiss}
        className="rounded p-1 text-blue-400 hover:bg-blue-100"
      >
        <X size={12} />
      </button>
    </div>
  );
}
