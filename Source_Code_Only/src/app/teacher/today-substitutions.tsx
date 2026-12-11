import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { useAuth } from '@/auth/auth-context';
import { AdminButton, AdminEmpty, AdminField, AdminNotice, AdminPage, AdminPanel, AdminSection } from '@/components/admin-ui';
import { getTeacherTodayAllSubstitutions, type TeacherTodaySubstitutionsResponse } from '@/lib/api';
import { ALPHA_THEME } from '@/theme/alpha-theme';

export default function TeacherTodaySubstitutionsScreen() {
  const { accessToken } = useAuth();
  const [staffPassword, setStaffPassword] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [data, setData] = useState<TeacherTodaySubstitutionsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const unlock = async () => {
    if (!accessToken) {
      setError('Your session is unavailable. Please sign in again.');
      return;
    }
    if (!staffPassword) {
      setError('Enter the shared staff password to continue.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const result = await getTeacherTodayAllSubstitutions(accessToken, staffPassword);
      setData(result);
      setStaffPassword('');
      setPasswordVisible(false);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not verify the staff password.');
    } finally {
      setLoading(false);
    }
  };

  const lockAgain = () => {
    setData(null);
    setStaffPassword('');
    setError(null);
  };

  return (
    <AdminPage title="Today's all substitutions" subtitle="School-wide assignments · protected by the shared staff password">
      <AdminNotice message="The web portal also protects this school-wide view with the shared staff password. Enter it to view today's assignments. The password is checked by Alpha and is not saved in the app." />
      {error ? <AdminNotice message={error} tone="error" /> : null}
      {!data ? (
        <AdminPanel>
          <AdminSection title="Staff verification" subtitle="Verify access before viewing all classes and substitute assignments." />
          <AdminField
            label="SHARED STAFF PASSWORD"
            value={staffPassword}
            onChangeText={(value) => { setStaffPassword(value); if (error) setError(null); }}
            placeholder="Enter staff password"
            secureTextEntry={!passwordVisible}
            autoCapitalize="none"
          />
          <Text onPress={() => setPasswordVisible((value) => !value)} style={styles.visibilityToggle}>
            {passwordVisible ? 'Hide password' : 'Show password'}
          </Text>
          <AdminButton title="Verify & view today's list" onPress={() => { void unlock(); }} loading={loading} disabled={loading} />
          {loading ? <ActivityIndicator color={ALPHA_THEME.blueStrong} /> : null}
        </AdminPanel>
      ) : (
        <>
          <AdminPanel>
            <AdminSection title="Today's school-wide list" subtitle={data.displayDate} />
            <Text style={styles.countText}>{data.totalCount} substitution requirement(s)</Text>
          </AdminPanel>
          {data.substitutions.length === 0 ? (
            <AdminPanel><AdminEmpty title="No substitutions recorded for today" detail="There are no school-wide substitution requirements for this date." /></AdminPanel>
          ) : data.substitutions.map((item, index) => {
            const unavailable = item.substituteName.toLowerCase().includes('not available');
            return (
              <AdminPanel key={`${item.period}-${item.className}-${index}`}>
                <View style={styles.recordRow}>
                  <View style={styles.periodBadge}>
                    <Text style={styles.periodLabel}>PERIOD</Text>
                    <Text style={styles.periodValue}>{item.period}</Text>
                  </View>
                  <View style={styles.recordCopy}>
                    <Text style={styles.className}>{item.className}</Text>
                    <Text style={styles.teacherName}>{item.substituteName}</Text>
                  </View>
                  <View style={[styles.status, unavailable ? styles.unavailable : styles.assigned]}>
                    <Text style={[styles.statusText, unavailable ? styles.unavailableText : styles.assignedText]}>{unavailable ? 'OPEN' : 'FILLED'}</Text>
                  </View>
                </View>
              </AdminPanel>
            );
          })}
          <AdminButton title="Lock this view" onPress={lockAgain} secondary />
        </>
      )}
    </AdminPage>
  );
}

const styles = StyleSheet.create({
  visibilityToggle: { color: '#1B5DB0', alignSelf: 'flex-end', fontSize: 10, fontWeight: '800', paddingVertical: 4 },
  countText: { color: '#74869E', fontSize: 10, fontWeight: '800' },
  recordRow: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  periodBadge: { width: 48, height: 52, borderRadius: 12, backgroundColor: '#EAF3FF', alignItems: 'center', justifyContent: 'center' },
  periodLabel: { color: '#7C91AB', fontSize: 7, fontWeight: '900' },
  periodValue: { color: '#1B5CAC', fontSize: 18, fontWeight: '900' },
  recordCopy: { flex: 1, gap: 4 },
  className: { color: ALPHA_THEME.navy, fontSize: 12, fontWeight: '900' },
  teacherName: { color: '#73849B', fontSize: 9, fontWeight: '600' },
  status: { borderRadius: 8, paddingHorizontal: 7, paddingVertical: 5 },
  assigned: { backgroundColor: '#EAF7F0' },
  unavailable: { backgroundColor: '#FFF0F0' },
  statusText: { fontSize: 7, fontWeight: '900' },
  assignedText: { color: '#16845F' },
  unavailableText: { color: '#BB4545' },
});
