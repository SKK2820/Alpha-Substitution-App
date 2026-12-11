import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';

import { useAuth } from '@/auth/auth-context';
import { AdminButton, AdminEmpty, AdminNotice, AdminPage, AdminPanel, AdminSection } from '@/components/admin-ui';
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type AlphaNotification,
  type NotificationFilter,
} from '@/lib/api';
import { ALPHA_THEME } from '@/theme/alpha-theme';

const FILTERS: Array<{ key: NotificationFilter; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'unread', label: 'Unread' },
  { key: 'read', label: 'Read' },
];

function formatTimestamp(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

function categoryLabel(value: string): string {
  const labels: Record<string, string> = {
    absences: 'ABSENCE',
    substitutions: 'SUBSTITUTION',
    timetable: 'TIMETABLE',
    security: 'ACCOUNT & SECURITY',
    admin: 'ADMIN ALERT',
  };
  return labels[value] ?? value.toUpperCase();
}

function allowedDestination(notification: AlphaNotification): string | null {
  const destination = notification.data?.screen;
  if (typeof destination !== 'string' || !destination.startsWith('/')) return null;
  const allowed = [
    '/teacher/absences', '/teacher/substitutions', '/teacher/timetable',
    '/admin/absences', '/admin/substitutions', '/admin/teachers',
    '/change-password', '/teacher/today-substitutions',
  ];
  return allowed.includes(destination) ? destination : null;
}

export default function NotificationsScreen() {
  const router = useRouter();
  const { accessToken } = useAuth();
  const [filter, setFilter] = useState<NotificationFilter>('all');
  const [records, setRecords] = useState<AlphaNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isMarkingAll, setIsMarkingAll] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async (selectedFilter: NotificationFilter, quiet = false) => {
    if (!accessToken) return;
    if (!quiet) setIsLoading(true);
    setError(null);
    try {
      const result = await getNotifications(accessToken, selectedFilter);
      setRecords(result.notifications);
      setUnreadCount(result.unreadCount);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not load notifications.');
    } finally {
      setIsLoading(false);
    }
  }, [accessToken]);

  useEffect(() => { void load(filter); }, [filter, load]);

  const markRead = async (item: AlphaNotification, navigate: boolean) => {
    if (!accessToken) return;
    setBusyId(item.id);
    setError(null);
    try {
      if (!item.isRead) {
        await markNotificationRead(accessToken, item.id);
        setRecords((current) => filter === 'unread'
          ? current.filter((record) => record.id !== item.id)
          : current.map((record) =>
              record.id === item.id ? { ...record, isRead: true, readAt: new Date().toISOString() } : record,
            ),
        );
        setUnreadCount((current) => Math.max(0, current - 1));
      }
      if (navigate) {
        const destination = allowedDestination(item);
        if (destination) router.push(destination as Href);
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not update this notification.');
    } finally {
      setBusyId(null);
    }
  };

  const markAllRead = async () => {
    if (!accessToken || unreadCount === 0) return;
    setIsMarkingAll(true);
    setError(null);
    setNotice(null);
    try {
      await markAllNotificationsRead(accessToken);
      setRecords((current) => filter === 'unread' ? [] : current.map((record) => ({ ...record, isRead: true, readAt: record.readAt ?? new Date().toISOString() })));
      setUnreadCount(0);
      setNotice('All notifications have been marked as read.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not mark all notifications as read.');
    } finally {
      setIsMarkingAll(false);
    }
  };

  return (
    <AdminPage title="Notifications" subtitle="Alpha School · Staff Portal">
      <AdminPanel>
        <View style={styles.summaryRow}>
          <View>
            <Text style={styles.summaryLabel}>NOTIFICATION CENTRE</Text>
            <Text style={styles.summaryValue}>{unreadCount} unread</Text>
          </View>
          <Pressable onPress={() => void load(filter)} style={styles.refreshButton} accessibilityRole="button">
            <Text style={styles.refreshText}>Refresh</Text>
          </Pressable>
        </View>
        <View style={styles.filterRow}>
          {FILTERS.map((item) => (
            <Pressable
              key={item.key}
              onPress={() => setFilter(item.key)}
              accessibilityRole="button"
              style={[styles.filterButton, filter === item.key && styles.filterButtonActive]}>
              <Text style={[styles.filterText, filter === item.key && styles.filterTextActive]}>{item.label}</Text>
            </Pressable>
          ))}
        </View>
        {unreadCount > 0 ? (
          <AdminButton title={isMarkingAll ? 'Marking...' : 'Mark all as read'} onPress={() => void markAllRead()} loading={isMarkingAll} secondary />
        ) : null}
      </AdminPanel>

      {error ? <AdminNotice message={error} tone="error" /> : null}
      {notice ? <AdminNotice message={notice} tone="success" /> : null}
      <AdminSection title="Recent activity" subtitle="Notifications are saved to your signed-in Alpha account." />

      {isLoading ? (
        <AdminPanel>
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={ALPHA_THEME.blue} />
            <Text style={styles.mutedText}>Loading notifications...</Text>
          </View>
        </AdminPanel>
      ) : records.length === 0 ? (
        <AdminPanel>
          <AdminEmpty title="No notifications here" detail={filter === 'unread' ? 'You are all caught up.' : 'New Alpha alerts will appear here.'} />
        </AdminPanel>
      ) : (
        records.map((item) => (
          <AdminPanel key={item.id} style={item.isRead ? styles.readCard : styles.unreadCard}>
            <Pressable onPress={() => void markRead(item, true)} accessibilityRole="button" style={styles.cardPressable}>
              <View style={styles.cardTopRow}>
                <Text style={styles.category}>{categoryLabel(item.category)}</Text>
                {!item.isRead ? <View style={styles.unreadDot} /> : <Text style={styles.readLabel}>READ</Text>}
              </View>
              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.body}>{item.body}</Text>
              <Text style={styles.timestamp}>{formatTimestamp(item.createdAt)}</Text>
            </Pressable>
            {!item.isRead ? (
              <Pressable
                onPress={() => void markRead(item, false)}
                disabled={busyId === item.id}
                accessibilityRole="button"
                style={styles.markReadButton}>
                <Text style={styles.markReadText}>{busyId === item.id ? 'Updating...' : 'Mark as read'}</Text>
              </Pressable>
            ) : null}
          </AdminPanel>
        ))
      )}
    </AdminPage>
  );
}

const styles = StyleSheet.create({
  summaryRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  summaryLabel: { color: '#7186A3', fontSize: 9, fontWeight: '900', letterSpacing: 1.1 },
  summaryValue: { color: ALPHA_THEME.navy, fontSize: 20, fontWeight: '900', marginTop: 4 },
  refreshButton: { borderRadius: 10, backgroundColor: '#EEF4FC', paddingHorizontal: 13, paddingVertical: 9 },
  refreshText: { color: ALPHA_THEME.blueStrong, fontSize: 11, fontWeight: '900' },
  filterRow: { flexDirection: 'row', gap: 8, marginTop: 6 },
  filterButton: { flex: 1, minHeight: 37, borderRadius: 10, borderWidth: 1, borderColor: ALPHA_THEME.border, backgroundColor: '#F9FBFE', alignItems: 'center', justifyContent: 'center' },
  filterButtonActive: { backgroundColor: ALPHA_THEME.navy, borderColor: ALPHA_THEME.navy },
  filterText: { color: '#58708E', fontSize: 11, fontWeight: '800' },
  filterTextActive: { color: '#FFFFFF' },
  loadingBox: { alignItems: 'center', paddingVertical: 24, gap: 10 },
  mutedText: { color: '#7890AD', fontSize: 11, fontWeight: '600' },
  unreadCard: { borderColor: '#BFD5F0', backgroundColor: '#F8FBFF' },
  readCard: { opacity: 0.86 },
  cardPressable: { gap: 7 },
  cardTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  category: { color: '#3974B5', fontSize: 9, fontWeight: '900', letterSpacing: 0.9 },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: ALPHA_THEME.blue },
  readLabel: { color: '#94A3B8', fontSize: 8, fontWeight: '900', letterSpacing: 0.8 },
  title: { color: ALPHA_THEME.navy, fontSize: 14, fontWeight: '900' },
  body: { color: '#526982', fontSize: 11, lineHeight: 17, fontWeight: '500' },
  timestamp: { color: '#8A9CB2', fontSize: 9, fontWeight: '700', marginTop: 2 },
  markReadButton: { alignSelf: 'flex-start', paddingVertical: 5, paddingHorizontal: 2, marginTop: 3 },
  markReadText: { color: ALPHA_THEME.blueStrong, fontSize: 10, fontWeight: '900' },
});
