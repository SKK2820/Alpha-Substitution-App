import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, Text, TextInput, View, StyleSheet } from 'react-native';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';

import { AdminButton, AdminField, AdminNotice, AdminPage, AdminPanel, AdminSection } from '@/components/admin-ui';
import { useAuth } from '@/auth/auth-context';
import {
  addAdminTeacher,
  getAdminTeacher,
  getAdminTeachers,
  updateAdminTeacher,
  type TeacherTimetableDay,
} from '@/lib/api';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const EMPTY_TIMETABLE: Record<string, string[]> = Object.fromEntries(DAYS.map((day) => [day, Array(9).fill('')])) as Record<string, string[]>;

export default function TeacherEditorScreen() {
  const params = useLocalSearchParams<{ teacherId?: string }>();
  const teacherId = params.teacherId ? Number(params.teacherId) : null;
  const isEdit = teacherId !== null && Number.isInteger(teacherId) && teacherId > 0;
  const router = useRouter();
  const { accessToken } = useAuth();

  const [name, setName] = useState('');
  const [subject, setSubject] = useState('');
  const [contact, setContact] = useState('');
  const [classOptions, setClassOptions] = useState<string[]>([]);
  const [selectedClasses, setSelectedClasses] = useState<string[]>([]);
  const [timetable, setTimetable] = useState<Record<string, string[]>>(EMPTY_TIMETABLE);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!accessToken) return;
      setIsLoading(true);
      setError(null);
      try {
        const directory = await getAdminTeachers(accessToken);
        if (!active) return;
        setClassOptions(directory.classes);
        if (isEdit && teacherId !== null) {
          const detail = await getAdminTeacher(accessToken, teacherId);
          if (!active) return;
          setName(detail.teacher.name);
          setSubject(detail.teacher.subject);
          setContact(detail.teacher.contact);
          setSelectedClasses(detail.classes);
          const next = { ...EMPTY_TIMETABLE };
          detail.timetable.forEach((row) => { next[row.day] = [...row.periods]; });
          setTimetable(next);
        }
      } catch (reason) {
        if (active) setError(reason instanceof Error ? reason.message : 'Could not load teacher details.');
      } finally {
        if (active) setIsLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, [accessToken, isEdit, teacherId]);

  const timetablePayload = useMemo<TeacherTimetableDay[]>(() =>
    DAYS.map((day) => ({ day, periods: timetable[day] ?? Array(9).fill('') })),
  [timetable]);

  const toggleClass = (className: string) => {
    setSelectedClasses((current) => current.includes(className)
      ? current.filter((item) => item !== className)
      : [...current, className]);
  };

  const setPeriod = (day: string, index: number, value: string) => {
    setTimetable((current) => {
      const updated = [...(current[day] ?? Array(9).fill(''))];
      updated[index] = value;
      return { ...current, [day]: updated };
    });
  };

  const setAllFreeForDay = (day: string) => {
    setTimetable((current) => ({ ...current, [day]: Array(9).fill('Free') }));
  };

  const save = async () => {
    if (!accessToken) return;
    if (!name.trim() || !subject.trim()) {
      setError('Teacher name and subject are required.');
      return;
    }
    setIsSaving(true);
    setError(null);
    setSuccessMessage(null);
    try {
      const payload = {
        name: name.trim(),
        subject: subject.trim(),
        contact: contact.trim(),
        classes: selectedClasses,
        timetable: timetablePayload,
      };
      if (isEdit && teacherId !== null) {
        const result = await updateAdminTeacher(accessToken, teacherId, payload);
        Alert.alert('Teacher updated', result.message, [{ text: 'OK', onPress: () => router.replace('/admin/teachers' as Href) }]);
      } else {
        const result = await addAdminTeacher(accessToken, payload);
        Alert.alert(
          'Teacher added successfully',
          `${result.message}\n\nLogin username: ${result.initialUsername}\nInitial login password: ${result.initialPassword}\n\nAsk the teacher to change this password after signing in.`,
          [{ text: 'OK', onPress: () => router.replace('/admin/teachers' as Href) }],
        );
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not save teacher information.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AdminPage title={isEdit ? 'Edit teacher' : 'Add teacher'} subtitle="Teacher profile, capable classes and weekly timetable">
      {error ? <AdminNotice message={error} tone="error" /> : null}
      {successMessage ? <AdminNotice message={successMessage} tone="success" /> : null}
      {isLoading ? (
        <View style={styles.loading}><ActivityIndicator color="#1556B8" /><Text style={styles.loadingText}>Loading teacher profile...</Text></View>
      ) : (
        <>
          <AdminPanel>
            <AdminSection title="Teacher information" />
            <AdminField label="Full name" value={name} onChangeText={setName} placeholder="Teacher name" autoCapitalize="words" />
            <AdminField label="Subject" value={subject} onChangeText={setSubject} placeholder="Subject" autoCapitalize="words" />
            <AdminField label="Contact" value={contact} onChangeText={setContact} placeholder="Phone / contact details" keyboardType="phone-pad" />
          </AdminPanel>

          <AdminPanel>
            <AdminSection title="Classes teacher can handle" subtitle={`${selectedClasses.length} class(es) selected. These selections are used by Alpha's existing eligibility rules.`} />
            <View style={styles.classGrid}>
              {classOptions.map((className) => {
                const selected = selectedClasses.includes(className);
                return (
                  <Pressable key={className} onPress={() => toggleClass(className)} style={[styles.classChip, selected && styles.classChipSelected]}>
                    <Text style={[styles.classChipText, selected && styles.classChipTextSelected]}>{selected ? '✓ ' : ''}{className}</Text>
                  </Pressable>
                );
              })}
            </View>
          </AdminPanel>

          <AdminSection title="Weekly timetable" subtitle="Enter the exact class or activity in each period. Use 'Free' where the teacher has a free period, as in the current web form." />
          {DAYS.map((day) => (
            <AdminPanel key={day}>
              <View style={styles.dayHeader}>
                <Text style={styles.dayTitle}>{day}</Text>
                <Pressable onPress={() => setAllFreeForDay(day)} style={styles.freeDayButton}><Text style={styles.freeDayText}>Set all Free</Text></Pressable>
              </View>
              <View style={styles.periodGrid}>
                {(timetable[day] ?? Array(9).fill('')).map((value, index) => (
                  <View key={`${day}-${index}`} style={styles.periodField}>
                    <Text style={styles.periodLabel}>P{index + 1}</Text>
                    <TextInput
                      value={value}
                      onChangeText={(text) => setPeriod(day, index, text)}
                      placeholder="Class / Free"
                      placeholderTextColor="#A0ABBA"
                      autoCapitalize="characters"
                      style={styles.periodInput}
                      maxLength={80}
                    />
                  </View>
                ))}
              </View>
            </AdminPanel>
          ))}

          <AdminButton title={isEdit ? 'Save teacher changes' : 'Add teacher'} onPress={() => { void save(); }} loading={isSaving} />
          <AdminButton title="Cancel" secondary onPress={() => router.back()} disabled={isSaving} />
        </>
      )}
    </AdminPage>
  );
}

const styles = StyleSheet.create({
  loading: { alignItems: 'center', padding: 30, gap: 9 },
  loadingText: { color: '#8793A5', fontSize: 10 },
  classGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  classChip: { minWidth: '22%', borderRadius: 9, paddingHorizontal: 9, paddingVertical: 8, backgroundColor: '#F2F5FA', borderWidth: 1, borderColor: '#E1E7F0', alignItems: 'center' },
  classChipSelected: { backgroundColor: '#E8F1FF', borderColor: '#9ABBEA' },
  classChipText: { color: '#61738D', fontSize: 9, fontWeight: '800' },
  classChipTextSelected: { color: '#1A5BAF' },
  dayHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  dayTitle: { color: '#203A61', fontSize: 13, fontWeight: '900' },
  freeDayButton: { borderRadius: 8, paddingHorizontal: 9, paddingVertical: 6, backgroundColor: '#EDF8F2' },
  freeDayText: { color: '#27815F', fontSize: 8, fontWeight: '900' },
  periodGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  periodField: { width: '31%', gap: 4 },
  periodLabel: { color: '#8B98AA', fontSize: 8, fontWeight: '900' },
  periodInput: { minHeight: 40, borderRadius: 8, borderWidth: 1, borderColor: '#DFE6F0', backgroundColor: '#FBFCFE', paddingHorizontal: 8, color: '#1A3156', fontSize: 10 },
});
