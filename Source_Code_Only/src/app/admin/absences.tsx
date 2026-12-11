import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, Text, View, StyleSheet } from 'react-native';

import { AdminButton, AdminEmpty, AdminField, AdminNotice, AdminPage, AdminPanel, AdminSection } from '@/components/admin-ui';
import { useAuth } from '@/auth/auth-context';
import { deleteAdminAbsence, getAdminAbsences, type AbsenceRecord, type AdminHistoryScope } from '@/lib/api';
import { ALPHA_THEME } from '@/theme/alpha-theme';

const SCOPES: Array<{ key: AdminHistoryScope; label: string }> = [
  { key: 'today', label: 'Today' },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'previous', label: 'Previous' },
  { key: 'all', label: 'All' },
];

export default function AdminAbsencesScreen() {
  const { accessToken } = useAuth();
  const [name, setName] = useState('');
  const [date, setDate] = useState('');
  const [scope, setScope] = useState<AdminHistoryScope>('today');
  const [records, setRecords] = useState<AbsenceRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async (
    searchName: string,
    searchDate: string,
    searchScope: AdminHistoryScope,
  ) => {
    if (!accessToken) return;
    setIsLoading(true);
    setError(null);
    try {
      const result = await getAdminAbsences(accessToken, {
        name: searchName.trim(),
        date: searchDate.trim(),
        scope: searchScope,
      });
      setRecords(result.absences);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not load absence records.');
    } finally {
      setIsLoading(false);
    }
  }, [accessToken]);

  useEffect(() => { void load('', '', 'today'); }, [load]);

  const deleteRecord = (item: AbsenceRecord) => {
    Alert.alert(
      'Delete absence?',
      `Delete ${item.teacherName}'s absence on ${item.date}? Substitution records linked to this absence will also be removed. If a grouped substitution is linked to other absences too, those other links are retained.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete absence', style: 'destructive', onPress: () => { void performDelete(item); } },
      ],
    );
  };

  const performDelete = async (item: AbsenceRecord) => {
    if (!accessToken) return;
    setDeletingId(item.id);
    setError(null);
    setNotice(null);
    try {
      await deleteAdminAbsence(accessToken, item.id);
      setRecords((current) => current.filter((record) => record.id !== item.id));
      setNotice('Absence deleted. Its linked substitution association(s) have been removed or updated. Any pending mobile substitution draft was cleared.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not delete this absence.');
    } finally {
      setDeletingId(null);
    }
  };

  const changeScope = (next: AdminHistoryScope) => {
    setScope(next);
    void load(name, date, next);
  };

  const clearFilters = () => {
    setName('');
    setDate('');
    void load('', '', scope);
  };

  return (
    <AdminPage title="Absence records" subtitle="Today, upcoming and previous staff absences">
      <AdminPanel>
        <AdminSection title="Record period" subtitle="Choose which part of the absence register to view." />
        <View style={styles.scopeRow}>
          {SCOPES.map((item) => {
            const selected = scope === item.key;
            return (
              <Pressable
                key={item.key}
                onPress={() => changeScope(item.key)}
                disabled={isLoading}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                style={[styles.scopeChip, selected && styles.scopeChipSelected]}>
                <Text style={[styles.scopeText, selected && styles.scopeTextSelected]}>{item.label}</Text>
              </Pressable>
            );
          })}
        </View>
        <AdminNotice message="An exact date search overrides the selected period and searches the complete absence register, matching Alpha's web search behaviour." />
      </AdminPanel>

      <AdminPanel>
        <AdminSection title="Search absence records" subtitle="Filter by teacher name and/or exact date." />
        <AdminField label="Teacher name" value={name} onChangeText={setName} placeholder="Search teacher" autoCapitalize="words" />
        <AdminField label="Date (YYYY-MM-DD)" value={date} onChangeText={setDate} placeholder="Optional exact date" />
        <View style={styles.buttonRow}>
          <View style={styles.buttonFlex}><AdminButton title="Search" onPress={() => { void load(name, date, scope); }} loading={isLoading} /></View>
          <View style={styles.buttonFlex}><AdminButton title="Clear filters" secondary onPress={clearFilters} disabled={isLoading} /></View>
        </View>
      </AdminPanel>

      <AdminSection title={`${SCOPES.find((item) => item.key === scope)?.label ?? 'All'} absence records`} subtitle={`${records.length} record(s) returned`} />
      {error ? <AdminNotice message={error} tone="error" /> : null}
      {notice ? <AdminNotice message={notice} tone="success" /> : null}
      {isLoading ? (
        <View style={styles.loading}><ActivityIndicator color={ALPHA_THEME.blueStrong} /><Text style={styles.loadingText}>Loading absence records...</Text></View>
      ) : records.length === 0 ? (
        <AdminPanel><AdminEmpty title="No absence records found" detail="Try another period, teacher name or date." /></AdminPanel>
      ) : records.map((item) => (
        <AdminPanel key={item.id}>
          <View style={styles.recordRow}>
            <View style={styles.dateBadge}><Text style={styles.dateDay}>{item.date.slice(8, 10)}</Text><Text style={styles.dateMonth}>{item.date.slice(5, 7)}/{item.date.slice(0, 4)}</Text></View>
            <View style={styles.recordCopy}>
              <Text style={styles.recordTitle}>{item.teacherName}</Text>
              <Text style={styles.recordMeta}>{item.day} · {item.date}</Text>
            </View>
            <View style={styles.deleteButtonWrap}>
              <AdminButton
                title={deletingId === item.id ? 'Deleting...' : 'Delete'}
                danger
                onPress={() => deleteRecord(item)}
                loading={deletingId === item.id}
                disabled={deletingId !== null && deletingId !== item.id}
              />
            </View>
          </View>
        </AdminPanel>
      ))}
    </AdminPage>
  );
}

const styles = StyleSheet.create({
  scopeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  scopeChip: { minWidth: 67, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 9, backgroundColor: '#F1F5FB', borderWidth: 1, borderColor: '#DFE7F2', alignItems: 'center' },
  scopeChipSelected: { backgroundColor: ALPHA_THEME.navy, borderColor: ALPHA_THEME.navy },
  scopeText: { color: '#61758F', fontSize: 10, fontWeight: '800' },
  scopeTextSelected: { color: '#FFFFFF' },
  buttonRow: { flexDirection: 'row', gap: 9 },
  buttonFlex: { flex: 1 },
  loading: { alignItems: 'center', padding: 24, gap: 8 },
  loadingText: { color: '#8793A5', fontSize: 10 },
  recordRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dateBadge: { width: 52, height: 52, borderRadius: 13, backgroundColor: '#FFF4E7', alignItems: 'center', justifyContent: 'center' },
  dateDay: { color: '#A85A08', fontSize: 18, fontWeight: '900' },
  dateMonth: { color: '#B77833', fontSize: 7, fontWeight: '800', marginTop: 1 },
  recordCopy: { flex: 1 },
  deleteButtonWrap: { width: 88 },
  recordTitle: { color: '#203A61', fontSize: 13, fontWeight: '900' },
  recordMeta: { color: '#8995A6', fontSize: 9, marginTop: 4 },
});
