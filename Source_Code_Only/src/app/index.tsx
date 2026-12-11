import { Image } from 'expo-image';
import { Redirect, useRouter, type Href } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '@/auth/auth-context';
import { SafeAreaView } from 'react-native-safe-area-context';

const SCHOOL_LOGO = require('../../assets/images/alpha-school-logo.png');

export default function WelcomeScreen() {
  const router = useRouter();
  const { user, isReady } = useAuth();

  if (!isReady) {
    return (
      <View style={styles.loadingScreen}>
        <ActivityIndicator size="large" color="#FFFFFF" />
        <Text style={styles.loadingText}>Checking your secure session...</Text>
      </View>
    );
  }

  if (user) {
    return <Redirect href={'/session' as Href} />;
  }

  return (
    <View style={styles.screen}>
      <View pointerEvents="none" style={styles.backgroundGradient} />
      <View pointerEvents="none" style={styles.topOrb} />
      <View pointerEvents="none" style={styles.bottomOrb} />
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.topLine}>
          <View style={styles.brandMark}>
            <Image source={SCHOOL_LOGO} style={styles.brandMarkImage} contentFit="contain" />
          </View>
          <View>
            <Text style={styles.brandName}>ALPHA SCHOOL</Text>
            <Text style={styles.brandLocation}>CIT NAGAR</Text>
          </View>
          <View style={styles.staffTag}>
            <Text style={styles.staffTagText}>STAFF PORTAL</Text>
          </View>
        </View>

        <View style={styles.hero}>
          <View style={styles.logoHalo}>
            <Image source={SCHOOL_LOGO} style={styles.heroLogo} contentFit="contain" />
          </View>
          <View style={styles.eyebrowRow}>
            <View style={styles.eyebrowLine} />
            <Text style={styles.eyebrow}>SUBSTITUTION MANAGEMENT</Text>
            <View style={styles.eyebrowLine} />
          </View>
          <Text style={styles.title}>Welcome to</Text>
          <Text style={styles.titleStrong}>Alpha Substitution</Text>
          <Text style={styles.titleStrong}>Management System</Text>
          <Text style={styles.description}>
            A simpler way to manage staff absences and keep substitution schedules organised.
          </Text>
        </View>

        <View style={styles.footerArea}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Get started and open login"
            onPress={() => router.push('/login')}
            style={({ pressed }) => [styles.getStartedButton, pressed && styles.buttonPressed]}>
            <Text style={styles.getStartedText}>Get Started</Text>
            <View style={styles.arrowCircle}>
              <Text style={styles.arrow}>→</Text>
            </View>
          </Pressable>
          <Text style={styles.footerText}>For authorised Alpha School staff</Text>
          <Text style={styles.footerCopyright}>© 2026 Alpha School · CIT Nagar</Text>
          <Text style={styles.footerCopyright}>© S Karthikeyan · All rights reserved · 2026</Text>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  loadingScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#021B79',
    gap: 14,
  },
  loadingText: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 13,
  },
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
    width: 270,
    height: 270,
    borderRadius: 135,
    top: -135,
    right: -105,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    backgroundColor: 'rgba(255,255,255,0.035)',
  },
  bottomOrb: {
    position: 'absolute',
    width: 310,
    height: 310,
    borderRadius: 155,
    bottom: -205,
    left: -150,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    backgroundColor: 'rgba(255,255,255,0.035)',
  },
  safeArea: {
    flex: 1,
    width: '100%',
    alignSelf: 'center',
    maxWidth: 520,
    paddingHorizontal: 25,
    paddingTop: 10,
    paddingBottom: 14,
    justifyContent: 'space-between',
  },
  topLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  brandMark: {
    width: 43,
    height: 43,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.95)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  brandMarkImage: {
    width: 39,
    height: 39,
  },
  brandName: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1.6,
  },
  brandLocation: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 2.2,
    marginTop: 3,
  },
  staffTag: {
    marginLeft: 'auto',
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  staffTagText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  hero: {
    alignItems: 'center',
    paddingHorizontal: 4,
    marginTop: 14,
    marginBottom: 18,
  },
  logoHalo: {
    width: 190,
    height: 190,
    borderRadius: 95,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    marginBottom: 24,
  },
  heroLogo: {
    width: 168,
    height: 168,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
  },
  eyebrowLine: {
    width: 23,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.48)',
  },
  eyebrow: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 2,
  },
  title: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 22,
    fontWeight: '400',
    textAlign: 'center',
    marginBottom: 4,
  },
  titleStrong: {
    color: '#FFFFFF',
    fontSize: 29,
    lineHeight: 36,
    fontWeight: '800',
    letterSpacing: -0.7,
    textAlign: 'center',
  },
  description: {
    color: 'rgba(255,255,255,0.76)',
    fontSize: 14,
    lineHeight: 22,
    maxWidth: 330,
    textAlign: 'center',
    marginTop: 15,
  },
  footerArea: {
    width: '100%',
    alignItems: 'center',
    gap: 12,
  },
  getStartedButton: {
    minHeight: 60,
    width: '100%',
    maxWidth: 390,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    shadowColor: '#00134F',
    shadowOffset: { width: 0, height: 9 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 5,
  },
  buttonPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.99 }],
  },
  getStartedText: {
    color: '#073A91',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  arrowCircle: {
    position: 'absolute',
    right: 12,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#EAF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrow: {
    color: '#0758C5',
    fontSize: 23,
    lineHeight: 27,
    fontWeight: '600',
  },
  footerText: {
    color: 'rgba(255,255,255,0.76)',
    fontSize: 12,
    fontWeight: '500',
  },
  footerCopyright: {
    color: 'rgba(255,255,255,0.48)',
    fontSize: 10,
    marginTop: 1,
  },
});
