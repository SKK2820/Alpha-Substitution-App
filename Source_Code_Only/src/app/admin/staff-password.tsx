import { useState } from 'react';
import { Text, StyleSheet } from 'react-native';

import { AdminButton, AdminField, AdminNotice, AdminPage, AdminPanel, AdminSection } from '@/components/admin-ui';
import { useAuth } from '@/auth/auth-context';
import { changeStaffPassword } from '@/lib/api';

export default function StaffPasswordScreen() {
  const { accessToken } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const submit = async () => {
    if (!accessToken) return;
    setError(null);
    setSuccess(null);
    if (!currentPassword || !newPassword || !confirmPassword) {
      setError('Complete all three password fields.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('The new passwords do not match.');
      return;
    }
    setIsSaving(true);
    try {
      const result = await changeStaffPassword(accessToken, currentPassword, newPassword, confirmPassword);
      setSuccess(result.message);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not change the shared staff password.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AdminPage title="Staff login password" subtitle="Change the shared staff password setting">
      {error ? <AdminNotice message={error} tone="error" /> : null}
      {success ? <AdminNotice message={success} tone="success" /> : null}
      <AdminNotice message="This updates the shared staff password stored in Alpha's settings table. It is separate from your administrator login password." tone="warning" />
      <AdminPanel>
        <AdminSection title="Verify and update" subtitle="The current shared staff password must be verified before changing it." />
        <AdminField label="Current staff password" value={currentPassword} onChangeText={setCurrentPassword} placeholder="Current shared staff password" secureTextEntry={!visible} />
        <AdminField label="New staff password" value={newPassword} onChangeText={setNewPassword} placeholder="Enter new staff password" secureTextEntry={!visible} />
        <AdminField label="Confirm new staff password" value={confirmPassword} onChangeText={setConfirmPassword} placeholder="Re-enter new password" secureTextEntry={!visible} />
        <Text onPress={() => setVisible((current) => !current)} style={styles.visibilityToggle}>{visible ? 'Hide passwords' : 'Show passwords'}</Text>
      </AdminPanel>
      <AdminButton title="Update shared staff password" onPress={() => { void submit(); }} loading={isSaving} />
    </AdminPage>
  );
}

const styles = StyleSheet.create({
  visibilityToggle: { color: '#1B5DB0', alignSelf: 'flex-end', fontSize: 10, fontWeight: '800', paddingVertical: 4 },
});
