import { Image } from 'expo-image';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, type Href } from 'expo-router';
import { ApiError } from '@/lib/api';
import { useAuth } from '@/auth/auth-context';

const SCHOOL_LOGO = require('../../assets/images/alpha-school-logo.png');

export default function LoginScreen() {
  const router = useRouter();
  const { signIn, isSigningIn } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);


  const handleLogin = async () => {
    if (!username.trim() || !password) {
      Alert.alert('Missing details', 'Please enter both your username and password.');
      return;
    }

    setErrorMessage(null);
    try {
      await signIn(username.trim(), password);
      setPassword('');
      router.replace('/session' as Href);
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : error instanceof Error
            ? error.message
            : 'Sign-in failed. Please try again.';
      setErrorMessage(message);
    }
  };

  return (
    <View style={styles.screen}>
      <View pointerEvents="none" style={styles.backgroundGradient} />
      <View pointerEvents="none" style={styles.topOrb} />
      <View pointerEvents="none" style={styles.bottomOrb} />
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          style={styles.keyboardArea}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            <View style={styles.card}>
              <View style={styles.logoContainer}>
                <Image source={SCHOOL_LOGO} style={styles.logo} contentFit="contain" />
              </View>
              <Text style={styles.schoolName}>Alpha School CIT Nagar</Text>
              <Text style={styles.productName}>Alpha Substitution Management System</Text>

              <View style={styles.divider} />

              <Text style={styles.loginTitle}>Login</Text>
              <Text style={styles.loginSubtitle}>Sign in with your staff credentials</Text>

              {errorMessage ? (
                <View style={styles.errorBox} accessibilityRole="alert">
                  <Text style={styles.errorText}>{errorMessage}</Text>
                </View>
              ) : null}

              <View style={styles.form}>
                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Username</Text>
                  <TextInput
                    accessibilityLabel="Username"
                    value={username}
                    onChangeText={(value) => {
                      setUsername(value);
                      if (errorMessage) setErrorMessage(null);
                    }}
                    placeholder="Enter your username"
                    placeholderTextColor="#8995A8"
                    autoCapitalize="none"
                    autoCorrect={false}
                    returnKeyType="next"
                    textContentType="username"
                    style={styles.input}
                  />
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Password</Text>
                  <View style={styles.passwordInputContainer}>
                    <TextInput
                      accessibilityLabel="Password"
                      value={password}
                      onChangeText={(value) => {
                        setPassword(value);
                        if (errorMessage) setErrorMessage(null);
                      }}
                      placeholder="Enter your password"
                      placeholderTextColor="#8995A8"
                      secureTextEntry={!passwordVisible}
                      autoCapitalize="none"
                      autoCorrect={false}
                      returnKeyType="done"
                      textContentType="password"
                      onSubmitEditing={handleLogin}
                      style={styles.passwordInput}
                    />
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={passwordVisible ? 'Hide password' : 'Show password'}
                      onPress={() => setPasswordVisible((visible) => !visible)}
                      hitSlop={10}
                      style={styles.visibilityButton}>
                      <Text style={styles.visibilityText}>{passwordVisible ? 'Hide' : 'Show'}</Text>
                    </Pressable>
                  </View>
                </View>

                <Pressable
                  accessibilityRole="button"
                  onPress={handleLogin}
                  disabled={isSigningIn}
                  style={({ pressed }) => [
                    styles.loginButton,
                    pressed && !isSigningIn && styles.buttonPressed,
                    isSigningIn && styles.loginButtonDisabled,
                  ]}>
                  {isSigningIn ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <>
                      <Text style={styles.loginButtonText}>Login</Text>
                      <Text style={styles.loginButtonArrow}>→</Text>
                    </>
                  )}
                </Pressable>
              </View>
            </View>

            <Text style={styles.copyright}>© Alpha Substitution Management System</Text>
            <Text style={styles.copyright}>© S Karthikeyan · All rights reserved · 2026</Text>
            <Pressable onPress={() => router.back()} style={styles.backButton} hitSlop={8}>
              <Text style={styles.backButtonText}>←  Back to Welcome</Text>
            </Pressable>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#021B79',
  },
  backgroundGradient: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    experimental_backgroundImage:
      'linear-gradient(145deg, #021B79 0%, #033B9B 54%, #0575E6 100%)',
  },
  topOrb: {
    position: 'absolute',
    width: 260,
    height: 260,
    borderRadius: 130,
    top: -145,
    right: -105,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    backgroundColor: 'rgba(255,255,255,0.035)',
  },
  bottomOrb: {
    position: 'absolute',
    width: 290,
    height: 290,
    borderRadius: 145,
    bottom: -200,
    left: -145,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    backgroundColor: 'rgba(255,255,255,0.035)',
  },
  safeArea: {
    flex: 1,
    width: '100%',
    alignSelf: 'center',
    maxWidth: 520,
  },
  keyboardArea: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 22,
    paddingVertical: 22,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 22,
    paddingHorizontal: 25,
    paddingTop: 25,
    paddingBottom: 27,
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.97)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.72)',
    shadowColor: '#00134F',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.22,
    shadowRadius: 24,
    elevation: 9,
  },
  logoContainer: {
    width: 104,
    height: 104,
    borderRadius: 18,
    backgroundColor: '#F4F7FC',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginBottom: 12,
  },
  logo: {
    width: 100,
    height: 100,
  },
  schoolName: {
    color: '#092A67',
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: -0.2,
  },
  productName: {
    color: '#64748B',
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '500',
    textAlign: 'center',
    marginTop: 5,
    maxWidth: 280,
  },
  divider: {
    width: '100%',
    height: 1,
    backgroundColor: '#E6EBF3',
    marginTop: 23,
    marginBottom: 20,
  },
  loginTitle: {
    alignSelf: 'flex-start',
    color: '#102B59',
    fontSize: 27,
    fontWeight: '800',
  },
  loginSubtitle: {
    alignSelf: 'flex-start',
    color: '#718096',
    fontSize: 13,
    marginTop: 4,
    marginBottom: 22,
  },
  form: {
    width: '100%',
    gap: 17,
  },
  errorBox: {
    width: '100%',
    borderRadius: 11,
    borderWidth: 1,
    borderColor: '#FECACA',
    backgroundColor: '#FEF2F2',
    paddingHorizontal: 13,
    paddingVertical: 11,
    marginBottom: 15,
  },
  errorText: {
    color: '#B91C1C',
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '600',
  },
  fieldGroup: {
    gap: 8,
  },
  label: {
    color: '#263B5B',
    fontSize: 13,
    fontWeight: '700',
  },
  input: {
    minHeight: 53,
    width: '100%',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#D9E2F0',
    backgroundColor: '#F8FAFD',
    paddingHorizontal: 15,
    color: '#142B4E',
    fontSize: 14,
  },
  passwordInputContainer: {
    minHeight: 53,
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#D9E2F0',
    backgroundColor: '#F8FAFD',
  },
  passwordInput: {
    minHeight: 51,
    flex: 1,
    paddingLeft: 15,
    paddingRight: 8,
    color: '#142B4E',
    fontSize: 14,
  },
  visibilityButton: {
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  visibilityText: {
    color: '#0758C5',
    fontSize: 12,
    fontWeight: '700',
  },
  loginButton: {
    minHeight: 55,
    borderRadius: 13,
    backgroundColor: '#0758C5',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 5,
    shadowColor: '#0758C5',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 10,
    elevation: 3,
  },
  buttonPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.99 }],
  },
  loginButtonDisabled: {
    opacity: 0.72,
  },
  loginButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  loginButtonArrow: {
    position: 'absolute',
    right: 18,
    top: 12,
    color: '#FFFFFF',
    fontSize: 24,
    lineHeight: 29,
  },
  copyright: {
    color: 'rgba(255,255,255,0.74)',
    fontSize: 10,
    textAlign: 'center',
    marginTop: 18,
  },
  backButton: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    marginTop: 2,
  },
  backButtonText: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 12,
    fontWeight: '600',
  },
});
