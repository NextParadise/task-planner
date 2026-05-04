import { useState, useEffect, useCallback } from 'react';

type Permission = NotificationPermission | 'unsupported';

export function useNotificationPermission() {
  const supported = typeof window !== 'undefined' && 'Notification' in window;
  const [permission, setPermission] = useState<Permission>(
    supported ? Notification.permission : 'unsupported'
  );

  useEffect(() => {
    if (supported) {
      setPermission(Notification.permission);
    }
  }, [supported]);

  const requestPermission = useCallback(async () => {
    if (!supported) return;
    try {
      const result = await Notification.requestPermission();
      setPermission(result);
    } catch {
      // Safari / 隐私模式可能报错
    }
  }, [supported]);

  return { permission, requestPermission, supported };
}
