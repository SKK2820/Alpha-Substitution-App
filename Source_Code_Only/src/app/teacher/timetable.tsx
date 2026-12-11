import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { useAuth } from '@/auth/auth-context';
import { AdminButton, AdminEmpty, AdminNotice, AdminPage, AdminPanel, AdminSection } from '@/components/admin-ui';
import { getTeacherTimetable, type TeacherTimetableResponse } from '@/lib/api';
import { ALPHA_THEME } from '@/theme/alpha-theme';

export default function TeacherTimetableScreen() {
  const { accessToken } = useAuth();
  const [data, setData] = useState<TeacherTimetableResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!accessToken) {
      setError('Your session is unavailable. Please sign in again.');
      setLoading(false);
      return;
    }
    setError(null);
    try {
      setData(await getTeacherTimetable(accessToken));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not load your timetable.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [accessToken]);

  useEffect(() => { void load(); }, [load]);

  return (
    <AdminPage title="My timetable" subtitle="Your personal weekly teaching schedule">
      {error ? <AdminNotice message={error} tone="error" /> : null}
      {loading ? (
        <AdminPanel><ActivityIndicator color={ALPHA_THEME.blueStrong} /><Text style={styles.loading}>Loading your timetable...</Text></AdminPanel>
      ) : null}
      {data ? (
        <>
          <AdminPanel>
            <Text style={styles.teacherName}>{data.teacher.name}</Text>
            <Text style={styles.subject}>{data.teacher.subject}</Text>
            <AdminSection title="Weekly schedule" subtitle="Nine periods for each school day" />
            <View style={styles.legendRow}>
              <View style={[styles.legendDot, { backgroundColor: '#15966F' }]} />
              <Text style={styles.legendText}>Free period</Text>
              <View style={[styles.legendDot, { backgroundColor: '#D58A22' }]} />
              <Text style={styles.legendText}>Scheduled class</Text>
            </View>
          </AdminPanel>
          {data.timetable.length === 0 ? (
            <AdminPanel><AdminEmpty title="No timetable available" detail="Your timetable has not been configured yet. Please contact the administrator." /></AdminPanel>
          ) : data.timetable.map((day) => (
            <AdminPanel key={day.day}>
              <AdminSection title={day.day} subtitle={`${day.periods.length} periods`} />
              <View style={styles.periodGrid}>
                {day.periods.map((value, index) => {
                  const isFree = value.trim().toLowerCase() === 'free';
                  return (
                    <View key={`${day.day}-${index}`} style={[styles.periodCard, isFree ? styles.freeCard : styles.classCard]}>
                      <Text style={styles.periodLabel}>PERIOD {index + 1}</Text>
                      <Text style={[styles.periodValue, isFree ? styles.freeText : styles.classText]} numberOfLines={2}>{value || '—'}</Text>
                      <Text style={[styles.periodStatus, isFree ? styles.freeText : styles.classText]}>{isFree ? 'AVAILABLE' : 'SCHEDULED'}</Text>
                    </View>
                  );
                })}
              </View>
            </AdminPanel>
          ))}
        </>
      ) : null}
      <AdminButton title={refreshing ? 'Refreshing...' : 'Refresh timetable'} onPress={() => { setRefreshing(true); void load(); }} loading={refreshing} secondary />
    </AdminPage>
  );
}

const styles = StyleSheet.create({
  loading: { color: '#61758F', fontSize: 12, textAlign: 'center' },
  teacherName: { color: ALPHA_THEME.navy, fontSize: 16, fontWeight: '900' },
  subject: { color: '#74869E', fontSize: 11, marginTop: 3 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 7, flexWrap: 'wrap', marginTop: 2 },
  legendDot: { width: 8, height: 8, borderRadius: 4, marginLeft: 5 },
  legendText: { color: '#73849A', fontSize: 9, fontWeight: '700' },
  periodGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  periodCard: { width: '30%', minHeight: 86, borderWidth: 1, borderRadius: 12, paddingHorizontal: 7, paddingVertical: 9, justifyContent: 'space-between' },
  freeCard: { backgroundColor: '#ECF8F2', borderColor: '#CFEADB' },
  classCard: { backgroundColor: '#FFF6E8', borderColor: '#F1E0C1' },
  periodLabel: { color: '#8090A4', fontSize: 8, fontWeight: '900', letterSpacing: 0.25 },
  periodValue: { fontSize: 11, fontWeight: '900', marginTop: 7, minHeight: 26 },
  freeText: { color: '#16845F' },
  classText: { color: '#9A641B' },
  periodStatus: { fontSize: 7, fontWeight: '900', marginTop: 5, letterSpacing: 0.2 },
});
