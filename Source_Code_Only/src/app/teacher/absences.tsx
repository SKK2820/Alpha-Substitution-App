import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { useAuth } from '@/auth/auth-context';
import { AdminButton, AdminEmpty, AdminNotice, AdminPage, AdminPanel, AdminSection } from '@/components/admin-ui';
import { getTeacherAbsences, type TeacherAbsenceRecord } from '@/lib/api';
import { ALPHA_THEME } from '@/theme/alpha-theme';

type FilterKey = 'all' | 'upcoming' | 'previous';

function localToday(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function formatDate(value: string): string {
  const [year, month, day] = value.split('-');
  if (!year || !month || !day) return value;
  return new Date(Number(year), Number(month) - 1, Number(day)).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function TeacherAbsencesScreen() {
  const { accessToken } = useAuth();
  const [records, setRecords] = useState<TeacherAbsenceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterKey>('all');

  const load = useCallback(async () => {
    if (!accessToken) {
      setError('Your session is unavailable. Please sign in again.');
      setLoading(false);
      return;
    }
    setError(null);
    try {
      const result = await getTeacherAbsences(accessToken);
      setRecords(result.absences);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not load your absence history.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [accessToken]);

  useEffect(() => { void load(); }, [load]);

  const filtered = useMemo(() => {
    const today = localToday();
    return records.filter((record) => {
      if (filter === 'upcoming') return record.date >= today;
      if (filter === 'previous') return record.date < today;
      return true;
    });
  }, [records, filter]);

  return (
    <AdminPage title="My absences" subtitle="Your personal absence history in Alpha">
      {error ? <AdminNotice message={error} tone="error" /> : null}
      <AdminPanel>
        <AdminSection title="Absence records" subtitle={`${records.length} absence record(s) linked to your account`} />
        <View style={styles.filters}>
          {([
            ['all', 'All records'], ['upcoming', 'Today & upcoming'], ['previous', 'Previous'],
          ] as const).map(([key, label]) => (
            <Pressable key={key} onPress={() => setFilter(key)} style={[styles.filterChip, filter === key && styles.filterChipActive]}>
              <Text style={[styles.filterText, filter === key && styles.filterTextActive]}>{label}</Text>
            </Pressable>
          ))}
        </View>
      </AdminPanel>
      {loading ? <AdminPanel><ActivityIndicator color={ALPHA_THEME.blueStrong} /><Text style={styles.loading}>Loading your absence history...</Text></AdminPanel> : null}
      {!loading && filtered.length === 0 ? (
        <AdminPanel><AdminEmpty title="No absence records in this view" detail="Your recorded absences will appear here." /></AdminPanel>
      ) : null}
      {filtered.map((item, index) => (
        <AdminPanel key={`${item.date}-${index}`}>
          <View style={styles.row}>
            <View style={styles.dateIcon}><Text style={styles.dateIconText}>A</Text></View>
            <View style={styles.main}>
              <Text style={styles.date}>{formatDate(item.date)}</Text>
              <Text style={styles.day}>{item.day}</Text>
            </View>
            <View style={styles.recordTag}><Text style={styles.recordTagText}>RECORDED</Text></View>
          </View>
        </AdminPanel>
      ))}
      <AdminButton title={refreshing ? 'Refreshing...' : 'Refresh absences'} onPress={() => { setRefreshing(true); void load(); }} loading={refreshing} secondary />
    </AdminPage>
  );
}

const styles = StyleSheet.create({
  loading: { color: '#61758F', fontSize: 12, textAlign: 'center' },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  filterChip: { borderRadius: 20, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: '#F1F5FA', borderWidth: 1, borderColor: '#DCE5F0' },
  filterChipActive: { backgroundColor: '#E7F0FF', borderColor: '#AFC9ED' },
  filterText: { color: '#71829A', fontSize: 9, fontWeight: '800' },
  filterTextActive: { color: '#1D5DB0' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  dateIcon: { width: 42, height: 42, borderRadius: 12, backgroundColor: '#FFF4E7', alignItems: 'center', justifyContent: 'center' },
  dateIconText: { color: '#B46B1B', fontSize: 16, fontWeight: '900' },
  main: { flex: 1, gap: 4 },
  date: { color: ALPHA_THEME.navy, fontSize: 13, fontWeight: '900' },
  day: { color: '#7E8FA5', fontSize: 9, fontWeight: '600' },
  recordTag: { backgroundColor: '#FFF5E8', borderRadius: 8, paddingHorizontal: 7, paddingVertical: 5 },
  recordTagText: { color: '#A86A20', fontSize: 7, fontWeight: '900' },
});
