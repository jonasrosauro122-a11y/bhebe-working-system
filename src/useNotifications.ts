import { useEffect, useState } from 'react';

export type NotifPermission = 'default' | 'granted' | 'denied' | 'unsupported';

export function useNotifications() {
  const supported = typeof window !== 'undefined' && 'Notification' in window;
  const [permission, setPermission] = useState<NotifPermission>(() =>
    !supported ? 'unsupported' : (Notification.permission as NotifPermission),
  );

  useEffect(() => {
    if (!supported) return;
    const onChange = () => setPermission(Notification.permission as NotifPermission);
    // Some browsers fire an event on permission change.
    navigator.permissions?.query({ name: 'notifications' as PermissionName }).then((p) => {
      p.onchange = onChange;
    }).catch(() => { /* not all browsers support this */ });
  }, [supported]);

  async function requestPermission(): Promise<NotifPermission> {
    if (!supported) return 'unsupported';
    try {
      const result = await Notification.requestPermission();
      setPermission(result as NotifPermission);
      return result as NotifPermission;
    } catch {
      return 'denied';
    }
  }

  function notify(title: string, body: string) {
    if (!supported || Notification.permission !== 'granted') return;
    try {
      new Notification(title, { body, icon: '/vite.svg', tag: title + body });
    } catch { /* ignore */ }
  }

  return { supported, permission, requestPermission, notify };
}
