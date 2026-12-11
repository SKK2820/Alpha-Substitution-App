import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  AdminButton,
  AdminEmpty,
  AdminField,
  AdminNotice,
  AdminPage,
  AdminPanel,
  AdminSection,
} from '@/components/admin-ui';
import { useAuth } from '@/auth/auth-context';
import {
  getAdminSubstitutions,
  updateAdminSubstitutionTeacher,
  type SubstitutionRecord,
  type SubstitutionTeacherOption,
  type AdminHistoryScope,
} from '@/lib/api';

const SCOPES: Array<{ key: AdminHistoryScope; label: string }> = [
  { key: 'today', label: 'Today' },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'previous', label: 'Previous' },
  { key: 'all', label: 'All' },
];

export default function AdminSubstitutionsScreen() {
  const { accessToken } = useAuth();
  const [name, setName] = useState('');
  const [date, setDate] = useState('');
  const [scope, setScope] = useState<AdminHistoryScope>('all');
  const [records, setRecords] = useState<SubstitutionRecord[]>([]);
  const [teachers, setTeachers] = useState<SubstitutionTeacherOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [noticeTone, setNoticeTone] = useState<'success' | 'info' | 'warning'>('success');

  const [editingRecord, setEditingRecord] = useState<SubstitutionRecord | null>(null);
  const [selectedTeacherId, setSelectedTeacherId] = useState('');
  const [teacherSearch, setTeacherSearch] = useState('');
  const [editError, setEditError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const load = useCallback(async (searchName: string, searchDate: string, searchScope: AdminHistoryScope) => {
    if (!accessToken) return;
    setIsLoading(true);
    setError(null);
    try {
      const result = await getAdminSubstitutions(accessToken, {
        name: searchName.trim(),
        date: searchDate.trim(),
        scope: searchScope,
      });
      setRecords(result.substitutions);
      setTeachers(result.teachers);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not load substitution records.');
    } finally {
      setIsLoading(false);
    }
  }, [accessToken]);

  useEffect(() => { void load('', '', 'all'); }, [load]);

  const filteredTeachers = useMemo(() => {
    const query = teacherSearch.trim().toLocaleLowerCase();
    if (!query) return teachers;
    return teachers.filter((teacher) => teacher.name.toLocaleLowerCase().includes(query));
  }, [teacherSearch, teachers]);

  const openEdit = (record: SubstitutionRecord) => {
    setEditingRecord(record);
    setSelectedTeacherId(record.substituteTeacherId === null ? '' : String(record.substituteTeacherId));
    setTeacherSearch('');
    setEditError(null);
  };

  const closeEdit = () => {
    if (isSaving) return;
    setEditingRecord(null);
    setEditError(null);
  };

  const saveEdit = async () => {
    if (!accessToken || !editingRecord) return;
    const teacherId = Number(selectedTeacherId);
    if (!Number.isInteger(teacherId) || teacherId <= 0) {
      setEditError('Select a replacement teacher before saving.');
      return;
    }

    setIsSaving(true);
    setEditError(null);
    try {
      const result = await updateAdminSubstitutionTeacher(accessToken, editingRecord.id, teacherId);
      setEditingRecord(null);
      setNotice(result.message);
      setNoticeTone(result.status === 'updated' ? 'success' : 'info');
      await load(name, date, scope);
    } catch (reason) {
      setEditError(reason instanceof Error ? reason.message : 'Could not update this substitution.');
    } finally {
      setIsSaving(false);
    }
  };

  const confirmSave = () => {
    const teacher = teachers.find((item) => String(item.id) === selectedTeacherId);
    if (!teacher || !editingRecord) {
      setEditError('Select a replacement teacher before saving.');
      return;
    }
    Alert.alert(
      'Confirm substitute change',
      `Change the substitute for ${editingRecord.className}, Period ${editingRecord.period}, to ${teacher.name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Save changes', onPress: () => { void saveEdit(); } },
      ],
    );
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
    <AdminPage title="Substitution records" subtitle="Today, upcoming and previous assignments">
      <AdminPanel>
        <AdminSection title="Record period" subtitle="Choose which part of the substitution register to view." />
        <View style={styles.scopeRow}>
          {SCOPES.map((item) => {
            const selected = scope === item.key;
            return (
              <Pressable key={item.key} onPress={() => changeScope(item.key)} disabled={isLoading} accessibilityRole="button" accessibilityState={{ selected }} style={[styles.scopeChip, selected && styles.scopeChipSelected]}>
                <Text style={[styles.scopeText, selected && styles.scopeTextSelected]}>{item.label}</Text>
              </Pressable>
            );
          })}
        </View>
        <AdminNotice message="An exact date search overrides the selected period and searches the complete substitution register. Historical assignments remain read-only." />
      </AdminPanel>
      <AdminPanel>
        <AdminSection title="Search substitution records" subtitle="Search by substitute name or exact absence date." />
        <AdminField label="Substitute teacher / manual name" value={name} onChangeText={setName} placeholder="Search substitute" autoCapitalize="words" />
        <AdminField label="Absence date (YYYY-MM-DD)" value={date} onChangeText={setDate} placeholder="Optional date filter" />
        <View style={styles.buttonRow}>
          <View style={styles.buttonFlex}><AdminButton title="Search" onPress={() => { void load(name, date, scope); }} loading={isLoading} /></View>
          <View style={styles.buttonFlex}><AdminButton title="Clear filters" secondary onPress={clearFilters} disabled={isLoading} /></View>
        </View>
      </AdminPanel>

      <AdminSection title={`${SCOPES.find((item) => item.key === scope)?.label ?? 'All'} substitution records`} subtitle={`${records.length} record(s) returned`} />
      {notice ? <AdminNotice message={notice} tone={noticeTone} /> : null}
      {error ? <AdminNotice message={error} tone="error" /> : null}
      {isLoading ? (
        <View style={styles.loading}><ActivityIndicator color="#1556B8" /><Text style={styles.loadingText}>Loading substitutions...</Text></View>
      ) : records.length === 0 ? (
        <AdminPanel><AdminEmpty title="No substitution records found" detail="Try another substitute name or date." /></AdminPanel>
      ) : records.map((item) => {
        const unassigned = item.substituteName.toLowerCase().includes('not available');
        return (
          <AdminPanel key={item.id}>
            <View style={styles.recordTop}>
              <View style={styles.periodBadge}><Text style={styles.periodSmall}>PERIOD</Text><Text style={styles.period}>{item.period}</Text></View>
              <View style={styles.recordCopy}>
                <Text style={styles.recordClass}>{item.className}</Text>
                <Text style={styles.recordMeta}>{item.day} · {item.date}</Text>
                {item.absentTeacher ? <Text style={styles.absentTeacher}>Absent: {item.absentTeacher}</Text> : null}
              </View>
            </View>
            <View style={[styles.substituteBox, unassigned && styles.pendingBox]}>
              <Text style={[styles.substituteText, unassigned && styles.pendingText]}>{item.substituteName}</Text>
              <Text style={[styles.status, unassigned && styles.pendingText]}>{unassigned ? 'UNASSIGNED' : 'ASSIGNED'}</Text>
            </View>
            <View style={styles.actionRow}>
              {item.editAllowed ? (
                <View style={styles.editButton}>
                  <AdminButton title="Edit substitute" secondary onPress={() => openEdit(item)} />
                </View>
              ) : (
                <Text style={styles.pastLabel}>Past substitutions cannot be edited</Text>
              )}
            </View>
          </AdminPanel>
        );
      })}

      <Modal
        visible={editingRecord !== null}
        transparent
        animationType="slide"
        onRequestClose={closeEdit}
        statusBarTranslucent
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderCopy}>
                <Text style={styles.modalTitle}>Edit substitute</Text>
                <Text style={styles.modalSubtitle}>Change the assigned teacher for this finalized record.</Text>
              </View>
              <Pressable onPress={closeEdit} disabled={isSaving} style={styles.closeButton} accessibilityRole="button">
                <Text style={styles.closeButtonText}>×</Text>
              </Pressable>
            </View>

            {editingRecord ? (
              <View style={styles.editContext}>
                <Text style={styles.editContextClass}>{editingRecord.className}</Text>
                <Text style={styles.editContextMeta}>{editingRecord.date} · {editingRecord.day} · Period {editingRecord.period}</Text>
                {editingRecord.absentTeacher ? <Text style={styles.editContextMeta}>Absent teacher: {editingRecord.absentTeacher}</Text> : null}
              </View>
            ) : null}

            <TextInput
              value={teacherSearch}
              onChangeText={setTeacherSearch}
              placeholder="Search all teachers..."
              placeholderTextColor="#97A3B4"
              autoCapitalize="words"
              style={styles.teacherSearch}
              editable={!isSaving}
            />

            <ScrollView style={styles.teacherList} keyboardShouldPersistTaps="handled">
              {filteredTeachers.length === 0 ? (
                <Text style={styles.noTeachers}>No matching teachers found.</Text>
              ) : filteredTeachers.map((teacher) => {
                const selected = selectedTeacherId === String(teacher.id);
                return (
                  <Pressable
                    key={teacher.id}
                    onPress={() => setSelectedTeacherId(String(teacher.id))}
                    disabled={isSaving}
                    style={[styles.teacherOption, selected && styles.teacherOptionSelected]}
                  >
                    <View style={styles.teacherOptionCopy}>
                      <Text style={[styles.teacherName, selected && styles.teacherNameSelected]}>{teacher.name}</Text>
                      {editingRecord?.substituteTeacherId === teacher.id ? <Text style={styles.currentTeacher}>CURRENT SUBSTITUTE</Text> : null}
                    </View>
                    <View style={[styles.radioOuter, selected && styles.radioOuterSelected]}>
                      {selected ? <View style={styles.radioInner} /> : null}
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>

            <AdminNotice
              message="All registered teachers are listed, as in the web application. Alpha checks the selected teacher's timetable, absence, special unavailability and same-period assignments when you save."
              tone="info"
            />
            {editError ? <AdminNotice message={editError} tone="error" /> : null}

            <View style={styles.modalActions}>
              <View style={styles.modalActionButton}>
                <AdminButton title="Cancel" secondary onPress={closeEdit} disabled={isSaving} />
              </View>
              <View style={styles.modalActionButton}>
                <AdminButton title="Save changes" onPress={confirmSave} loading={isSaving} disabled={!selectedTeacherId || isSaving} />
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </AdminPage>
  );
}

const styles = StyleSheet.create({
  scopeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  scopeChip: { minWidth: 67, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 9, backgroundColor: '#F1F5FB', borderWidth: 1, borderColor: '#DFE7F2', alignItems: 'center' },
  scopeChipSelected: { backgroundColor: '#173B70', borderColor: '#173B70' },
  scopeText: { color: '#61758F', fontSize: 10, fontWeight: '800' },
  scopeTextSelected: { color: '#FFFFFF' },
  buttonRow: { flexDirection: 'row', gap: 9 },
  buttonFlex: { flex: 1 },
  loading: { alignItems: 'center', padding: 24, gap: 8 },
  loadingText: { color: '#8793A5', fontSize: 10 },
  recordTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  periodBadge: { width: 48, height: 48, borderRadius: 12, backgroundColor: '#EEF4FF', alignItems: 'center', justifyContent: 'center' },
  periodSmall: { color: '#7790B9', fontSize: 6, fontWeight: '900', letterSpacing: 0.7 },
  period: { color: '#1A4D99', fontSize: 18, fontWeight: '900', marginTop: 1 },
  recordCopy: { flex: 1 },
  recordClass: { color: '#203A61', fontSize: 13, fontWeight: '900' },
  recordMeta: { color: '#8995A6', fontSize: 9, marginTop: 4 },
  absentTeacher: { color: '#8A6C44', fontSize: 9, marginTop: 3, fontWeight: '600' },
  substituteBox: { backgroundColor: '#EDF8F2', borderRadius: 10, paddingHorizontal: 11, paddingVertical: 9, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  pendingBox: { backgroundColor: '#FFF2E9' },
  substituteText: { color: '#1D815D', fontSize: 11, fontWeight: '900', flex: 1 },
  pendingText: { color: '#A64F29' },
  status: { color: '#39866C', fontSize: 7, fontWeight: '900' },
  actionRow: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center' },
  editButton: { width: 160 },
  pastLabel: { color: '#9AA5B4', fontSize: 9, fontWeight: '600' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(8, 23, 48, 0.58)', justifyContent: 'center', padding: 16 },
  modalCard: { backgroundColor: '#FFFFFF', borderRadius: 22, padding: 17, maxHeight: '92%', gap: 12, width: '100%', maxWidth: 560, alignSelf: 'center' },
  modalHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  modalHeaderCopy: { flex: 1, gap: 4 },
  modalTitle: { color: '#102B5B', fontSize: 18, fontWeight: '900' },
  modalSubtitle: { color: '#8190A5', fontSize: 10, lineHeight: 15 },
  closeButton: { width: 34, height: 34, borderRadius: 11, backgroundColor: '#EEF3FA', alignItems: 'center', justifyContent: 'center' },
  closeButtonText: { color: '#365275', fontSize: 25, lineHeight: 27, marginTop: -2 },
  editContext: { backgroundColor: '#F3F7FD', borderRadius: 12, padding: 11, gap: 3 },
  editContextClass: { color: '#1B3B6F', fontSize: 12, fontWeight: '900' },
  editContextMeta: { color: '#71829A', fontSize: 9 },
  teacherSearch: { minHeight: 44, borderWidth: 1, borderColor: '#DCE5F1', backgroundColor: '#FBFCFE', borderRadius: 11, paddingHorizontal: 12, color: '#1A3156', fontSize: 12 },
  teacherList: { maxHeight: 230, borderWidth: 1, borderColor: '#E6ECF4', borderRadius: 12 },
  noTeachers: { color: '#8995A6', fontSize: 11, textAlign: 'center', padding: 18 },
  teacherOption: { minHeight: 53, paddingHorizontal: 12, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: '#EEF1F6', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  teacherOptionSelected: { backgroundColor: '#EEF5FF' },
  teacherOptionCopy: { flex: 1, gap: 3 },
  teacherName: { color: '#334B6C', fontSize: 11, fontWeight: '700' },
  teacherNameSelected: { color: '#1556B8', fontWeight: '900' },
  currentTeacher: { color: '#8495AD', fontSize: 7, fontWeight: '900', letterSpacing: 0.5 },
  radioOuter: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: '#C5D0DF', alignItems: 'center', justifyContent: 'center' },
  radioOuterSelected: { borderColor: '#1556B8' },
  radioInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#1556B8' },
  modalActions: { flexDirection: 'row', gap: 9 },
  modalActionButton: { flex: 1 },
});
