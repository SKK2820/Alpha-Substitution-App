import { useEffect, useState } from 'react';
import { Stack, useRouter, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';
import { AuthProvider, useAuth } from '@/auth/auth-context';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

function NotificationResponseHandler() {
  const router = useRouter();
  const { accessToken, isReady } = useAuth();
  const [pendingRoute, setPendingRoute] = useState<string | null>(null);

  useEffect(() => {
    const allowedRoutes = new Set([
      '/teacher/absences', '/teacher/substitutions', '/teacher/timetable',
      '/admin/absences', '/admin/substitutions', '/admin/teachers',
      '/change-password', '/teacher/today-substitutions',
    ]);
    const routeFromResponse = (response: Notifications.NotificationResponse | null) => {
      const destination = response?.notification.request.content.data?.screen;
      if (typeof destination === 'string' && allowedRoutes.has(destination)) {
        setPendingRoute(destination);
      }
    };

    routeFromResponse(Notifications.getLastNotificationResponse());
    const subscription = Notifications.addNotificationResponseReceivedListener(routeFromResponse);
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!isReady || !accessToken || !pendingRoute) return;
    router.push(pendingRoute as Href);
    setPendingRoute(null);
    Notifications.clearLastNotificationResponse();
  }, [accessToken, isReady, pendingRoute, router]);

  return null;
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <>
        <NotificationResponseHandler />
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: '#EAF1FB' },
            animation: 'slide_from_right',
          }}
        />
      </>
    </AuthProvider>
  );
}
