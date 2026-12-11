import * as SecureStore from 'expo-secure-store';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import {
  ApiError,
  getCurrentUser,
  loginRequest,
  logoutRequest,
  registerPushDevice,
  type MobileUser,
} from '@/lib/api';

const ACCESS_TOKEN_KEY = 'alpha_mobile_access_token_v1';

type AuthContextValue = {
  user: MobileUser | null;
  accessToken: string | null;
  isReady: boolean;
  isSigningIn: boolean;
  signIn: (username: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<MobileUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);

  // Restore the saved authentication session.
  useEffect(() => {
    let active = true;

    async function restoreSession() {
      try {
        const savedToken = await SecureStore.getItemAsync(ACCESS_TOKEN_KEY);

        if (!savedToken) return;

        try {
          const currentUser = await getCurrentUser(savedToken);

          if (active) {
            setAccessToken(savedToken);
            setUser(currentUser);
          }
        } catch (error) {
          // Remove only a token explicitly rejected by the server.
          // Keep it during temporary network/server outages.
          if (error instanceof ApiError && error.status === 401) {
            await SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY);
          }
        }
      } catch (error) {
        console.warn('Could not restore the Alpha mobile session.', error);
      } finally {
        if (active) {
          setIsReady(true);
        }
      }
    }

    void restoreSession();

    return () => {
      active = false;
    };
  }, []);

  // Register this device for push notifications.
  useEffect(() => {
    const platform = Platform.OS;

    if (
      !accessToken ||
      !isReady ||
      !Device.isDevice ||
      (platform !== 'android' && platform !== 'ios')
    ) {
      return;
    }

    // Capture values after validation so TypeScript retains
    // their precise types inside the asynchronous function.
    const authenticatedToken: string = accessToken;

    const mobilePlatform: 'android' | 'ios' =
      platform === 'android' ? 'android' : 'ios';

    let active = true;

    async function enablePushNotifications() {
      try {
        // Android notification channel.
        if (mobilePlatform === 'android') {
          await Notifications.setNotificationChannelAsync('alpha-general', {
            name: 'Alpha Staff Portal',
            importance: Notifications.AndroidImportance.MAX,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: '#173B70',
          });
        }

        // Check notification permissions.
        const current = await Notifications.getPermissionsAsync();

        let status = current.status;

        if (status !== 'granted') {
          const requested = await Notifications.requestPermissionsAsync();
          status = requested.status;
        }

        if (!active || status !== 'granted') {
          return;
        }

        // Get the Expo project ID.
        const projectId =
          Constants.expoConfig?.extra?.eas?.projectId ??
          Constants.easConfig?.projectId;

        if (!projectId) {
          throw new Error(
            'Expo project ID is missing from the app configuration.',
          );
        }

        // Obtain the Expo push token.
        const expoPushToken = (
          await Notifications.getExpoPushTokenAsync({ projectId })
        ).data;

        if (!active) {
          return;
        }

        // Register the authenticated device with Alpha's backend.
        await registerPushDevice(
          authenticatedToken,
          expoPushToken,
          mobilePlatform,
          Device.modelName ?? Device.deviceName ?? 'Alpha device',
        );
      } catch (error) {
        // Push notifications must never prevent normal portal use.
        console.warn(
          'Could not enable Alpha push notifications on this device.',
          error,
        );
      }
    }

    void enablePushNotifications();

    return () => {
      active = false;
    };
  }, [accessToken, isReady]);

  // Sign in.
  const signIn = useCallback(
    async (username: string, password: string) => {
      setIsSigningIn(true);

      try {
        const result = await loginRequest(username, password);

        try {
          await SecureStore.setItemAsync(
            ACCESS_TOKEN_KEY,
            result.accessToken,
          );
        } catch {
          // Avoid leaving an untracked live server session.
          try {
            await logoutRequest(result.accessToken);
          } catch {
            // The server-side session will expire automatically.
          }

          throw new Error(
            'Secure storage is unavailable on this device. Please check the app permissions and try again.',
          );
        }

        setAccessToken(result.accessToken);
        setUser(result.user);
      } finally {
        setIsSigningIn(false);
      }
    },
    [],
  );

  // Sign out.
  const signOut = useCallback(async () => {
    const token = accessToken;

    try {
      if (token) {
        try {
          await logoutRequest(token);
        } catch (error) {
          // A network failure must not prevent local sign-out.
          console.warn(
            'The server could not confirm mobile sign-out.',
            error,
          );
        }
      }
    } finally {
      try {
        await SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY);
      } finally {
        setAccessToken(null);
        setUser(null);
      }
    }
  }, [accessToken]);

  const value = useMemo(
    () => ({
      user,
      accessToken,
      isReady,
      isSigningIn,
      signIn,
      signOut,
    }),
    [user, accessToken, isReady, isSigningIn, signIn, signOut],
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider.');
  }

  return context;
}
