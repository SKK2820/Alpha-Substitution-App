import { useState } from 'react';
import { Text, View, StyleSheet } from 'react-native';

import { AdminButton, AdminField, AdminNotice, AdminPage, AdminPanel, AdminSection } from '@/components/admin-ui';
import { useAuth } from '@/auth/auth-context';
import { changeOwnPassword } from '@/lib/api';

export default function ChangePasswordScreen() {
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
      const result = await changeOwnPassword(accessToken, currentPassword, newPassword, confirmPassword);
      setSuccess(result.message);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not change your password.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AdminPage title="Change login password" subtitle="Update the password for your signed-in account">
      {error ? <AdminNotice message={error} tone="error" /> : null}
      {success ? <AdminNotice message={success} tone="success" /> : null}
      <AdminPanel>
        <AdminSection title="Account security" subtitle="Your current password is verified against your existing Alpha account before the new password is saved." />
        <AdminField label="Current password" value={currentPassword} onChangeText={setCurrentPassword} placeholder="Enter current password" secureTextEntry={!visible} autoCapitalize="none" />
        <AdminField label="New password" value={newPassword} onChangeText={setNewPassword} placeholder="Enter new password" secureTextEntry={!visible} autoCapitalize="none" />
        <AdminField label="Confirm new password" value={confirmPassword} onChangeText={setConfirmPassword} placeholder="Re-enter new password" secureTextEntry={!visible} autoCapitalize="none" />
        <Text onPress={() => setVisible((current) => !current)} style={styles.visibilityToggle}>{visible ? 'Hide passwords' : 'Show passwords'}</Text>
      </AdminPanel>
      <AdminNotice message="Changing this password updates your existing Alpha login account. It does not change the shared staff onboarding password." />
      <AdminButton title="Update my password" onPress={() => { void submit(); }} loading={isSaving} />
    </AdminPage>
  );
}

const styles = StyleSheet.create({
  visibilityToggle: { color: '#1B5DB0', alignSelf: 'flex-end', fontSize: 10, fontWeight: '800', paddingVertical: 4 },
});
