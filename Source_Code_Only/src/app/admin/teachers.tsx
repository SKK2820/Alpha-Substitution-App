import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, Text, TextInput, View, StyleSheet } from 'react-native';
import { useRouter, type Href } from 'expo-router';

import { AdminButton, AdminEmpty, AdminNotice, AdminPage, AdminPanel, AdminSection } from '@/components/admin-ui';
import { useAuth } from '@/auth/auth-context';
import { deleteAdminTeacher, getAdminTeachers, type AdminTeacher } from '@/lib/api';

export default function AdminTeachersScreen() {
  const router = useRouter();
  const { accessToken } = useAuth();
  const [teachers, setTeachers] = useState<AdminTeacher[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadTeachers = useCallback(async () => {
    if (!accessToken) return;
    setIsLoading(true);
    setError(null);
    try {
      const result = await getAdminTeachers(accessToken);
      setTeachers(result.teachers);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not load teachers.');
    } finally {
      setIsLoading(false);
    }
  }, [accessToken]);

  useEffect(() => { void loadTeachers(); }, [loadTeachers]);


  const performDelete = async (teacher: AdminTeacher) => {
    if (!accessToken) return;
    setDeletingId(teacher.id);
    setError(null);
    setNotice(null);
    try {
      const result = await deleteAdminTeacher(accessToken, teacher.id);
      setTeachers((current) => current.filter((item) => item.id !== teacher.id));
      setNotice(result.message);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not delete this teacher.');
    } finally {
      setDeletingId(null);
    }
  };

  const confirmDelete = (teacher: AdminTeacher) => {
    Alert.alert(
      'Delete teacher permanently?',
      `Delete ${teacher.name}? This uses Alpha's existing web delete operation: the teacher profile and timetable are removed, their absence records are deleted, and substitution assignments associated with them as a substitute are removed. Pending mobile substitution drafts are cleared. This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete teacher', style: 'destructive', onPress: () => { void performDelete(teacher); } },
      ],
    );
  };

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return teachers;
    return teachers.filter((teacher) =>
      `${teacher.name} ${teacher.subject} ${teacher.contact}`.toLowerCase().includes(query),
    );
  }, [search, teachers]);

  return (
    <AdminPage title="Teachers & timetables" subtitle={`${teachers.length} registered teacher(s)`}>
      <AdminButton title="＋  Add new teacher" onPress={() => router.push('/admin/teacher-editor' as Href)} />
      <AdminPanel>
        <AdminSection title="Teacher directory" subtitle="Open a teacher to view or edit their details, classes and weekly timetable." />
        <TextInput value={search} onChangeText={setSearch} placeholder="Search name, subject or contact" placeholderTextColor="#99A5B7" style={styles.searchInput} />
      </AdminPanel>
      {error ? <AdminNotice message={error} tone="error" /> : null}
      {notice ? <AdminNotice message={notice} tone="success" /> : null}
      {isLoading ? (
        <View style={styles.loading}><ActivityIndicator color="#1556B8" /><Text style={styles.loadingText}>Loading teacher directory...</Text></View>
      ) : filtered.length === 0 ? (
        <AdminPanel><AdminEmpty title="No teachers found" detail="Try another search or add a teacher profile." /></AdminPanel>
      ) : filtered.map((teacher) => (
        <AdminPanel key={teacher.id}>
          <View style={styles.teacherRow}>
            <View style={styles.avatar}><Text style={styles.avatarText}>{teacher.name.trim().slice(0, 1).toUpperCase()}</Text></View>
            <View style={styles.teacherCopy}>
              <Text style={styles.teacherName}>{teacher.name}</Text>
              <Text style={styles.teacherSubject}>{teacher.subject || 'Subject not specified'}</Text>
              {teacher.contact ? <Text style={styles.teacherContact}>{teacher.contact}</Text> : null}
            </View>
          </View>
          <View style={styles.actionsRow}>
            <View style={styles.editButton}>
              <AdminButton title="View / edit" secondary onPress={() => router.push(`/admin/teacher-editor?teacherId=${teacher.id}` as Href)} disabled={deletingId !== null} />
            </View>
            <View style={styles.deleteButton}>
              <AdminButton title={deletingId === teacher.id ? 'Deleting...' : 'Delete'} danger onPress={() => confirmDelete(teacher)} loading={deletingId === teacher.id} disabled={deletingId !== null && deletingId !== teacher.id} />
            </View>
          </View>
        </AdminPanel>
      ))}
      <Pressable onPress={() => { void loadTeachers(); }} style={styles.refreshLink}><Text style={styles.refreshText}>↻  Refresh teacher list</Text></Pressable>
    </AdminPage>
  );
}

const styles = StyleSheet.create({
  actionsRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  editButton: { flex: 1 },
  deleteButton: { width: 100 },
  searchInput: { minHeight: 45, borderRadius: 11, borderWidth: 1, borderColor: '#DFE6F0', backgroundColor: '#FBFCFE', paddingHorizontal: 13, color: '#1A3156', fontSize: 12 },
  loading: { alignItems: 'center', padding: 24, gap: 8 },
  loadingText: { color: '#8793A5', fontSize: 10 },
  teacherRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 45, height: 45, borderRadius: 14, backgroundColor: '#EDF3FF', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#1E5AAD', fontSize: 18, fontWeight: '900' },
  teacherCopy: { flex: 1 },
  teacherName: { color: '#203A61', fontSize: 13, fontWeight: '900' },
  teacherSubject: { color: '#687B95', fontSize: 10, marginTop: 3 },
  teacherContact: { color: '#9AA6B7', fontSize: 9, marginTop: 3 },
  refreshLink: { alignItems: 'center', padding: 10 },
  refreshText: { color: '#1C5CB0', fontSize: 10, fontWeight: '800' },
});
