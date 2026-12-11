import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type KeyboardTypeOptions,
  type TextInputProps,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ALPHA_THEME } from '@/theme/alpha-theme';

/** Subtle layered shapes that add depth without competing with dashboard content. */
export function AlphaAmbientBackdrop() {
  return (
    <View pointerEvents="none" style={styles.ambientLayer}>
      <View style={styles.ambientOrbTop} />
      <View style={styles.ambientOrbSide} />
      <View style={styles.ambientOrbBottom} />
    </View>
  );
}

export function AdminPage({
  title,
  subtitle,
  children,
  scroll = true,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  scroll?: boolean;
}) {
  const router = useRouter();
  const content = <View style={styles.content}>{children}</View>;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <AlphaAmbientBackdrop />
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [styles.backButton, pressed && styles.controlPressed]}
          accessibilityRole="button"
          accessibilityLabel="Go back">
          <Text style={styles.backArrow}>‹</Text>
        </Pressable>
        <View style={styles.headerCopy}>
          <Text style={styles.headerTitle}>{title}</Text>
          {subtitle ? <Text style={styles.headerSubtitle}>{subtitle}</Text> : null}
        </View>
        <View style={styles.headerMark}>
          <Text style={styles.headerMarkText}>A</Text>
        </View>
      </View>
      {scroll ? (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}>
          {content}
        </ScrollView>
      ) : content}
    </SafeAreaView>
  );
}

export function AdminPanel({ children, style }: { children: ReactNode; style?: object }) {
  return <View style={[styles.panel, style]}>{children}</View>;
}

export function AdminButton({
  title,
  onPress,
  loading = false,
  disabled = false,
  secondary = false,
  danger = false,
}: {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  secondary?: boolean;
  danger?: boolean;
}) {
  const backgroundColor = danger
    ? ALPHA_THEME.danger
    : secondary
      ? ALPHA_THEME.blueTint
      : ALPHA_THEME.blueStrong;
  const color = secondary ? '#214B7A' : '#FFFFFF';
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor },
        (pressed || disabled) && styles.buttonPressed,
        pressed && !disabled && styles.buttonPressedMotion,
      ]}>
      {loading ? (
        <ActivityIndicator color={color} size="small" />
      ) : (
        <Text style={[styles.buttonText, { color }]}>{title}</Text>
      )}
    </Pressable>
  );
}

export function AdminField({
  label,
  value,
  onChangeText,
  placeholder,
  secureTextEntry,
  keyboardType,
  autoCapitalize = 'none',
  multiline = false,
  maxLength,
  editable = true,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  secureTextEntry?: boolean;
  keyboardType?: KeyboardTypeOptions;
  autoCapitalize?: TextInputProps['autoCapitalize'];
  multiline?: boolean;
  maxLength?: number;
  editable?: boolean;
}) {
  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#98A8BC"
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        multiline={multiline}
        maxLength={maxLength}
        editable={editable}
        selectionColor={ALPHA_THEME.blue}
        style={[styles.input, multiline && styles.multiline, !editable && styles.readOnly]}
      />
    </View>
  );
}

export function AdminSection({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeadingRow}>
        <View style={styles.sectionMarker} />
        <Text style={styles.sectionTitle}>{title}</Text>
      </View>
      {subtitle ? <Text style={styles.sectionSubtitle}>{subtitle}</Text> : null}
    </View>
  );
}

export function AdminNotice({
  message,
  tone = 'info',
}: {
  message: string;
  tone?: 'info' | 'error' | 'success' | 'warning';
}) {
  const toneStyle =
    tone === 'error'
      ? styles.noticeError
      : tone === 'success'
        ? styles.noticeSuccess
        : tone === 'warning'
          ? styles.noticeWarning
          : styles.noticeInfo;
  return (
    <View style={[styles.notice, toneStyle]}>
      <Text style={styles.noticeText}>{message}</Text>
    </View>
  );
}

export function AdminEmpty({ title, detail }: { title: string; detail?: string }) {
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyTitle}>{title}</Text>
      {detail ? <Text style={styles.emptyDetail}>{detail}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: ALPHA_THEME.canvas,
    experimental_backgroundImage: `linear-gradient(155deg, ${ALPHA_THEME.canvasTop} 0%, ${ALPHA_THEME.canvas} 52%, ${ALPHA_THEME.canvasBottom} 100%)`,
  },
  ambientLayer: {
    ...StyleSheet.absoluteFill,
    overflow: 'hidden',
  },
  ambientOrbTop: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 150,
    top: -185,
    right: -115,
    backgroundColor: 'rgba(65, 133, 207, 0.075)',
    borderWidth: 1,
    borderColor: 'rgba(65, 133, 207, 0.08)',
  },
  ambientOrbSide: {
    position: 'absolute',
    width: 210,
    height: 210,
    borderRadius: 105,
    top: '38%',
    left: -158,
    backgroundColor: 'rgba(91, 158, 218, 0.045)',
    borderWidth: 1,
    borderColor: 'rgba(91, 158, 218, 0.06)',
  },
  ambientOrbBottom: {
    position: 'absolute',
    width: 260,
    height: 260,
    borderRadius: 130,
    bottom: -205,
    right: -145,
    backgroundColor: 'rgba(113, 153, 211, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(113, 153, 211, 0.07)',
  },
  header: {
    minHeight: 76,
    backgroundColor: ALPHA_THEME.navy,
    borderBottomWidth: 1,
    borderBottomColor: '#244B7D',
    paddingHorizontal: 16,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    shadowColor: '#0E2B54',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 3,
    zIndex: 1,
  },
  backButton: {
    width: 39,
    height: 39,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.13)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backArrow: { color: '#FFFFFF', fontSize: 31, lineHeight: 34, marginTop: -4 },
  headerCopy: { flex: 1 },
  headerTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: '900' },
  headerSubtitle: { color: '#C5D8F0', fontSize: 10, marginTop: 3 },
  headerMark: {
    width: 35,
    height: 35,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerMarkText: { color: '#FFFFFF', fontSize: 17, fontWeight: '900' },
  scroll: { flex: 1, backgroundColor: 'transparent' },
  scrollContent: { paddingHorizontal: 17, paddingTop: 19, paddingBottom: 40 },
  content: { width: '100%', maxWidth: 680, alignSelf: 'center', gap: 15 },
  panel: {
    backgroundColor: ALPHA_THEME.surface,
    borderWidth: 1,
    borderColor: ALPHA_THEME.border,
    borderRadius: 19,
    padding: 16,
    gap: 12,
    shadowColor: '#234B79',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.065,
    shadowRadius: 13,
    elevation: 2,
  },
  button: {
    minHeight: 48,
    paddingHorizontal: 16,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#174C91',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 7,
    elevation: 2,
  },
  buttonPressed: { opacity: 0.68 },
  buttonPressedMotion: { transform: [{ scale: 0.985 }] },
  controlPressed: { opacity: 0.8, transform: [{ scale: 0.97 }] },
  buttonText: { fontSize: 12, fontWeight: '900', letterSpacing: 0.15 },
  fieldGroup: { gap: 7 },
  fieldLabel: { color: '#3C5679', fontSize: 10, fontWeight: '800', letterSpacing: 0.15 },
  input: {
    minHeight: 47,
    paddingHorizontal: 13,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#D8E3F0',
    color: '#1A3156',
    fontSize: 13,
    backgroundColor: '#FBFDFF',
  },
  multiline: { minHeight: 90, textAlignVertical: 'top', paddingTop: 12 },
  readOnly: { backgroundColor: '#EFF3F8', color: '#8793A5' },
  section: { gap: 5, marginTop: 5 },
  sectionHeadingRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionMarker: { width: 7, height: 7, borderRadius: 3.5, backgroundColor: ALPHA_THEME.blue, shadowColor: ALPHA_THEME.blue, shadowOpacity: 0.2, shadowRadius: 4, elevation: 1 },
  sectionTitle: { color: ALPHA_THEME.navy, fontSize: 15, fontWeight: '900', letterSpacing: -0.15 },
  sectionSubtitle: { color: '#7B8DA4', fontSize: 10, lineHeight: 15 },
  notice: { borderRadius: 13, padding: 13, borderWidth: 1 },
  noticeInfo: { backgroundColor: '#EEF5FF', borderColor: '#D5E5FA' },
  noticeError: { backgroundColor: ALPHA_THEME.dangerTint, borderColor: '#F0CCCC' },
  noticeSuccess: { backgroundColor: ALPHA_THEME.successTint, borderColor: '#D0EBDD' },
  noticeWarning: { backgroundColor: ALPHA_THEME.warningTint, borderColor: '#F0DEBD' },
  noticeText: { color: '#39516F', fontSize: 11, lineHeight: 17, fontWeight: '600' },
  empty: { paddingVertical: 27, paddingHorizontal: 10, alignItems: 'center', gap: 6 },
  emptyTitle: { color: '#344B6D', fontSize: 12, fontWeight: '900' },
  emptyDetail: { color: '#8995A6', fontSize: 10, lineHeight: 16, textAlign: 'center' },
});
