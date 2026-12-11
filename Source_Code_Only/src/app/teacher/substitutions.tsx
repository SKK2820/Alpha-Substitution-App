import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { useAuth } from '@/auth/auth-context';
import { AdminButton, AdminEmpty, AdminNotice, AdminPage, AdminPanel, AdminSection } from '@/components/admin-ui';
import { getTeacherSubstitutions, type TeacherSubstitutionRecord } from '@/lib/api';
import { ALPHA_THEME } from '@/theme/alpha-theme';

type FilterKey = 'all' | 'today' | 'upcoming' | 'previous';

function localToday(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function formatDate(value: string): string {
  const [year, month, day] = value.split('-');
  if (!year || !month || !day) return value;
  const date = new Date(Number(year), Number(month) - 1, Number(day));
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function TeacherSubstitutionsScreen() {
  const { accessToken } = useAuth();
  const [records, setRecords] = useState<TeacherSubstitutionRecord[]>([]);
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
      const result = await getTeacherSubstitutions(accessToken);
      setRecords(result.substitutions);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not load your substitutions.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [accessToken]);

  useEffect(() => { void load(); }, [load]);

  const filtered = useMemo(() => {
    const today = localToday();
    return records.filter((record) => {
      if (filter === 'today') return record.date === today;
      if (filter === 'upcoming') return record.date > today;
      if (filter === 'previous') return record.date < today;
      return true;
    });
  }, [records, filter]);

  return (
    <AdminPage title="My substitutions" subtitle="All periods assigned to your teacher account">
      {error ? <AdminNotice message={error} tone="error" /> : null}
      <AdminPanel>
        <AdminSection title="Your assignments" subtitle={`${records.length} substitution period(s) recorded`} />
        <View style={styles.filters}>
          {([
            ['all', 'All'], ['today', 'Today'], ['upcoming', 'Upcoming'], ['previous', 'Previous'],
          ] as const).map(([key, label]) => (
            <Pressable key={key} onPress={() => setFilter(key)} style={[styles.filterChip, filter === key && styles.filterChipActive]}>
              <Text style={[styles.filterText, filter === key && styles.filterTextActive]}>{label}</Text>
            </Pressable>
          ))}
        </View>
      </AdminPanel>
      {loading ? <AdminPanel><ActivityIndicator color={ALPHA_THEME.blueStrong} /><Text style={styles.loading}>Loading your substitutions...</Text></AdminPanel> : null}
      {!loading && filtered.length === 0 ? (
        <AdminPanel><AdminEmpty title="No substitutions in this view" detail={filter === 'all' ? 'Your assigned substitution periods will appear here.' : 'Try another date filter to see your other assignments.'} /></AdminPanel>
      ) : null}
      {filtered.map((item, index) => (
        <AdminPanel key={`${item.date}-${item.period}-${item.className}-${index}`}>
          <View style={styles.cardTop}>
            <View style={styles.periodBadge}><Text style={styles.periodLabel}>PERIOD</Text><Text style={styles.periodValue}>{item.period}</Text></View>
            <View style={styles.recordMain}>
              <Text style={styles.className}>{item.className}</Text>
              <Text style={styles.dateText}>{item.day} · {formatDate(item.date)}</Text>
            </View>
            <View style={styles.assignedTag}><Text style={styles.assignedText}>ASSIGNED</Text></View>
          </View>
        </AdminPanel>
      ))}
      <AdminButton title={refreshing ? 'Refreshing...' : 'Refresh substitutions'} onPress={() => { setRefreshing(true); void load(); }} loading={refreshing} secondary />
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
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  periodBadge: { width: 48, height: 52, borderRadius: 12, backgroundColor: '#EAF3FF', alignItems: 'center', justifyContent: 'center' },
  periodLabel: { color: '#7C91AB', fontSize: 7, fontWeight: '900' },
  periodValue: { color: '#1B5CAC', fontSize: 18, fontWeight: '900' },
  recordMain: { flex: 1, gap: 4 },
  className: { color: ALPHA_THEME.navy, fontSize: 13, fontWeight: '900' },
  dateText: { color: '#7E8FA5', fontSize: 9, fontWeight: '600' },
  assignedTag: { backgroundColor: '#EAF7F0', borderRadius: 8, paddingHorizontal: 7, paddingVertical: 5 },
  assignedText: { color: '#16845F', fontSize: 7, fontWeight: '900' },
});
