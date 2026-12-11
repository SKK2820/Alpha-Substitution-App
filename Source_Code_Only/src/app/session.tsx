import { Image } from 'expo-image';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, type Href } from 'expo-router';

import { useAuth } from '@/auth/auth-context';
import { AlphaAmbientBackdrop } from '@/components/admin-ui';
import { ALPHA_THEME } from '@/theme/alpha-theme';
import {
  ApiError,
  getDashboard,
  type AdminDashboardData,
  type DashboardData,
  type TeacherDashboardData,
} from '@/lib/api';

const SCHOOL_LOGO = require('../../assets/images/alpha-school-logo.png');

function formatDate(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]} ${new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])).toLocaleString('en-IN', { month: 'short' })} ${parts[0]}`;
}

function StatCard({
  label,
  value,
  detail,
  accent,
}: {
  label: string;
  value: number;
  detail: string;
  accent: string;
}) {
  return (
    <View style={styles.statCard}>
      <View style={[styles.statAccent, { backgroundColor: accent }]} />
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statDetail}>{detail}</Text>
    </View>
  );
}

function SectionHeading({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <View style={styles.sectionHeading}>
      <View style={styles.sectionHeadingRow}>
        <View style={styles.sectionMarker} />
        <Text style={styles.sectionTitle}>{title}</Text>
      </View>
      {subtitle ? <Text style={styles.sectionSubtitle}>{subtitle}</Text> : null}
    </View>
  );
}

function AdminAction({
  symbol,
  title,
  subtitle,
  onPress,
  accent,
}: {
  symbol: string;
  title: string;
  subtitle: string;
  onPress: () => void;
  accent: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.adminAction, pressed && styles.pressed]}>
      <View style={[styles.adminActionIcon, { backgroundColor: `${accent}16` }]}>
        <Text style={[styles.adminActionSymbol, { color: accent }]}>{symbol}</Text>
      </View>
      <View style={styles.adminActionCopy}>
        <Text style={styles.adminActionTitle}>{title}</Text>
        <Text style={styles.adminActionSubtitle}>{subtitle}</Text>
      </View>
      <Text style={styles.adminActionArrow}>›</Text>
    </Pressable>
  );
}

function AdminDashboard({ data }: { data: AdminDashboardData }) {
  const router = useRouter();
  return (
    <>
      <View style={styles.heroCard}>
        <View pointerEvents="none" style={styles.heroOrbLarge} />
        <View pointerEvents="none" style={styles.heroOrbSmall} />
        <View style={styles.heroTopRow}>
          <View style={styles.heroRolePill}>
            <Text style={styles.heroRoleText}>ADMINISTRATOR WORKSPACE</Text>
          </View>
          <View style={styles.liveDot} />
          <Text style={styles.liveText}>LIVE DATA</Text>
        </View>
        <Text style={styles.heroGreeting}>Good day,</Text>
        <Text style={styles.heroName}>{data.username}</Text>
        <Text style={styles.heroDescription}>
          Here's your school-wide substitution overview for today.
        </Text>
        <View style={styles.datePill}>
          <Text style={styles.datePillText}>{data.displayDate}</Text>
        </View>
      </View>

      <SectionHeading title="Today's overview" subtitle="Live figures from the Alpha database" />
      <View style={styles.statsGrid}>
        <StatCard
          label="Total teachers"
          value={data.stats.totalTeachers}
          detail="Registered staff"
          accent="#3678E8"
        />
        <StatCard
          label="Today's absences"
          value={data.stats.absencesToday}
          detail="Recorded for today"
          accent="#D97706"
        />
        <StatCard
          label="Substitutions"
          value={data.stats.substitutionsToday}
          detail="Requirements created"
          accent="#0D9488"
        />
        <StatCard
          label="Unavailable"
          value={data.stats.unavailableToday}
          detail="Still unassigned"
          accent="#DC5252"
        />
      </View>

      {data.stats.unavailableToday > 0 ? (
        <View style={styles.attentionCard}>
          <View style={styles.attentionIcon}>
            <Text style={styles.attentionIconText}>!</Text>
          </View>
          <View style={styles.attentionCopy}>
            <Text style={styles.attentionTitle}>Substitutions need attention</Text>
            <Text style={styles.attentionText}>
              {data.stats.unavailableToday} requirement(s) currently have no substitute assigned.
            </Text>
          </View>
        </View>
      ) : null}

      <SectionHeading
        title="Management shortcuts"
        subtitle="Open the main tools from your Alpha web dashboard"
      />
      <View style={styles.adminActionsGrid}>
        <AdminAction
          symbol="＋"
          title="Record Absence & Generate Suggestions"
          subtitle="Select absent staff and generate suggestions"
          accent="#D97706"
          onPress={() => router.push('/admin/record-absence' as Href)}
        />
        <AdminAction
          symbol="＋"
          title="Add Teacher"
          subtitle="Create a staff profile and timetable"
          accent="#2473D4"
          onPress={() => router.push('/admin/teacher-editor' as Href)}
        />
        <AdminAction
          symbol="T"
          title="View / Edit Teachers"
          subtitle="Manage teacher details and timetables"
          accent="#7C5CE7"
          onPress={() => router.push('/admin/teachers' as Href)}
        />
        <AdminAction
          symbol="A"
          title="View Absences"
          subtitle="Search staff absence records"
          accent="#D97706"
          onPress={() => router.push('/admin/absences' as Href)}
        />
        <AdminAction
          symbol="S"
          title="View Substitutions"
          subtitle="Search finalized substitution records"
          accent="#0D9488"
          onPress={() => router.push('/admin/substitutions' as Href)}
        />
        <AdminAction
          symbol="R"
          title="Reports & Exports"
          subtitle="Share absence and substitution reports"
          accent="#B35B32"
          onPress={() => router.push('/admin/reports' as Href)}
        />
        <AdminAction
          symbol="↻"
          title="Change admin login password"
          subtitle="Update your administrator account password"
          accent="#315D9D"
          onPress={() => router.push('/change-password' as Href)}
        />
        <AdminAction
          symbol="♧"
          title="Staff login password"
          subtitle="Change the shared staff password setting"
          accent="#B35B32"
          onPress={() => router.push('/admin/staff-password' as Href)}
        />
      </View>
    </>
  );
}

function TeacherDashboard({ data }: { data: TeacherDashboardData }) {
  const router = useRouter();
  return (
    <>
      <View style={styles.heroCard}>
        <View pointerEvents="none" style={styles.heroOrbLarge} />
        <View pointerEvents="none" style={styles.heroOrbSmall} />
        <View style={styles.heroTopRow}>
          <View style={styles.heroRolePill}>
            <Text style={styles.heroRoleText}>TEACHER WORKSPACE</Text>
          </View>
          <View style={styles.liveDot} />
          <Text style={styles.liveText}>LIVE DATA</Text>
        </View>
        <Text style={styles.heroGreeting}>Welcome,</Text>
        <Text style={styles.heroName}>{data.teacher.name}</Text>
        <Text style={styles.heroDescription}>{data.teacher.subject}</Text>
        <View style={styles.datePill}>
          <Text style={styles.datePillText}>{data.displayDate}</Text>
        </View>
      </View>

      <SectionHeading title="Your overview" subtitle="Your personal records in Alpha" />
      <View style={styles.statsGrid}>
        <StatCard
          label="Today's substitutions"
          value={data.stats.todaySubstitutions}
          detail="Assigned for today"
          accent="#0D9488"
        />
        <StatCard
          label="Upcoming substitutions"
          value={data.stats.upcomingSubstitutions}
          detail="Today and future dates"
          accent="#3678E8"
        />
        <StatCard
          label="Total substitutions"
          value={data.stats.totalSubstitutions}
          detail="Your assigned records"
          accent="#7C5CE7"
        />
        <StatCard
          label="My absences"
          value={data.stats.totalAbsences}
          detail="Recorded absence entries"
          accent="#D97706"
        />
      </View>

      <SectionHeading title="Your teacher tools" subtitle="Open your personal timetable and records" />
      <View style={styles.adminActionsGrid}>
        <AdminAction
          symbol="▦"
          title="My timetable"
          subtitle="View your Monday–Friday, nine-period schedule"
          accent="#2473D4"
          onPress={() => router.push('/teacher/timetable' as Href)}
        />
        <AdminAction
          symbol="↔"
          title="My substitutions"
          subtitle="View all periods assigned to you"
          accent="#0D9488"
          onPress={() => router.push('/teacher/substitutions' as Href)}
        />
        <AdminAction
          symbol="A"
          title="My absences"
          subtitle="View your recorded absence history"
          accent="#D97706"
          onPress={() => router.push('/teacher/absences' as Href)}
        />
        <AdminAction
          symbol="🔒"
          title="Today's all substitutions"
          subtitle="School-wide list · shared staff password required"
          accent="#7C5CE7"
          onPress={() => router.push('/teacher/today-substitutions' as Href)}
        />
      </View>

      <SectionHeading title="Recent substitutions" subtitle="Your latest assigned periods" />
      <View style={styles.listCard}>
        {data.recentSubstitutions.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>No substitution assignments yet</Text>
            <Text style={styles.emptyText}>Your assigned substitution periods will appear here.</Text>
          </View>
        ) : (
          data.recentSubstitutions.map((item, index) => (
            <View key={`${item.date}-${item.period}-${index}`} style={[styles.assignmentRow, index > 0 && styles.rowDivider]}>
              <View style={styles.periodBadge}>
                <Text style={styles.periodBadgeLabel}>PERIOD</Text>
                <Text style={styles.periodBadgeValue}>{item.period}</Text>
              </View>
              <View style={styles.assignmentMain}>
                <Text style={styles.assignmentClass} numberOfLines={1}>{item.className}</Text>
                <Text style={styles.assignmentSubstitute}>{item.day} · {formatDate(item.date)}</Text>
              </View>
            </View>
          ))
        )}
      </View>

      <SectionHeading title="Recent absences" subtitle="Your recorded absence history" />
      <View style={styles.listCard}>
        {data.recentAbsences.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>No absence records</Text>
            <Text style={styles.emptyText}>Your absence history will appear here.</Text>
          </View>
        ) : (
          data.recentAbsences.map((item, index) => (
            <View key={`${item.date}-${index}`} style={[styles.absenceRow, index > 0 && styles.rowDivider]}>
              <View style={styles.absenceIcon}><Text style={styles.absenceIconText}>A</Text></View>
              <View style={styles.assignmentMain}>
                <Text style={styles.assignmentClass}>{formatDate(item.date)}</Text>
                <Text style={styles.assignmentSubstitute}>{item.day}</Text>
              </View>
            </View>
          ))
        )}
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/change-password' as Href)}
        style={styles.teacherPasswordButton}>
        <Text style={styles.teacherPasswordText}>Change my login password</Text>
        <Text style={styles.teacherPasswordArrow}>›</Text>
      </Pressable>
    </>
  );
}

export default function SessionScreen() {
  const router = useRouter();
  const { accessToken, signOut } = useAuth();
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    if (!accessToken) {
      setIsLoading(false);
      setErrorMessage('Your mobile session is missing. Please sign in again.');
      router.replace('/' as Href);
      return;
    }

    setErrorMessage(null);
    try {
      const result = await getDashboard(accessToken);
      setDashboard(result);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        await signOut();
        router.replace('/' as Href);
        return;
      }
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'The dashboard could not be loaded. Please try again.',
      );
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [accessToken, router, signOut]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    void loadDashboard();
  }, [loadDashboard]);

  const handleSignOut = async () => {
    setIsSigningOut(true);
    try {
      await signOut();
    } finally {
      router.replace('/' as Href);
      setIsSigningOut(false);
    }
  };

  return (
    <View style={styles.screen}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <AlphaAmbientBackdrop />
        <View style={styles.topBar}>
          <View style={styles.brandGroup}>
            <View style={styles.logoFrame}>
              <Image source={SCHOOL_LOGO} style={styles.logo} contentFit="contain" />
            </View>
            <View>
              <Text style={styles.brandName}>ALPHA SCHOOL</Text>
              <Text style={styles.brandLocation}>CIT NAGAR · STAFF PORTAL</Text>
            </View>
          </View>
          <View style={styles.headerActions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open notifications"
              onPress={() => router.push('/notifications' as Href)}
              style={({ pressed }) => [styles.notificationsButton, pressed && styles.pressed]}>
              <Text style={styles.notificationsText}>Notifications</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Sign out"
            onPress={handleSignOut}
            disabled={isSigningOut}
            style={({ pressed }) => [styles.signOutButton, pressed && styles.pressed]}>
              {isSigningOut ? <ActivityIndicator size="small" color="#FFFFFF" /> : <Text style={styles.signOutText}>Sign out</Text>}
            </Pressable>
          </View>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              tintColor="#1D5FCC"
              colors={['#1D5FCC']}
            />
          }>
          {isLoading && !dashboard ? (
            <View style={styles.loadingPanel}>
              <ActivityIndicator size="large" color="#1D5FCC" />
              <Text style={styles.loadingText}>Loading your Alpha dashboard...</Text>
            </View>
          ) : null}

          {errorMessage ? (
            <View style={styles.errorPanel}>
              <Text style={styles.errorTitle}>Dashboard unavailable</Text>
              <Text style={styles.errorText}>{errorMessage}</Text>
              <Pressable onPress={handleRefresh} style={styles.retryButton}>
                <Text style={styles.retryButtonText}>Try again</Text>
              </Pressable>
            </View>
          ) : null}

          {dashboard?.role === 'admin' ? <AdminDashboard data={dashboard} /> : null}
          {dashboard?.role === 'teacher' ? <TeacherDashboard data={dashboard} /> : null}

          <Text style={styles.footer}>© Alpha Substitution Management System</Text>
          <Text style={styles.footer}>© S Karthikeyan · All rights reserved · 2026</Text>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: ALPHA_THEME.canvas,
    experimental_backgroundImage: `linear-gradient(155deg, ${ALPHA_THEME.canvasTop} 0%, ${ALPHA_THEME.canvas} 55%, ${ALPHA_THEME.canvasBottom} 100%)`,
  },
  safeArea: {
    flex: 1,
    width: '100%',
    maxWidth: 620,
    alignSelf: 'center',
    backgroundColor: 'transparent',
  },
  topBar: {
    minHeight: 76,
    paddingHorizontal: 20,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: ALPHA_THEME.navy,
    borderBottomWidth: 1,
    borderBottomColor: '#244B7D',
    shadowColor: '#0E2B54',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 3,
    zIndex: 1,
  },
  brandGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  logoFrame: {
    width: 45,
    height: 45,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.94)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  logo: {
    width: 41,
    height: 41,
  },
  brandName: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  brandLocation: {
    color: '#C5D8F0',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.1,
    marginTop: 3,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  notificationsButton: {
    minHeight: 38,
    paddingHorizontal: 10,
    borderRadius: 11,
    backgroundColor: 'rgba(91, 167, 218, 0.24)',
    borderWidth: 1,
    borderColor: 'rgba(157, 204, 241, 0.42)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  notificationsText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  signOutButton: {
    minHeight: 38,
    paddingHorizontal: 13,
    borderRadius: 11,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.20)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  signOutText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.82,
    transform: [{ scale: 0.985 }],
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 19,
    paddingBottom: 32,
  },
  heroCard: {
    borderRadius: 23,
    padding: 21,
    backgroundColor: ALPHA_THEME.navy,
    experimental_backgroundImage: 'linear-gradient(135deg, #173B70 0%, #1E5CAA 58%, #287DD0 100%)',
    overflow: 'hidden',
    marginBottom: 24,
    shadowColor: '#174A83',
    shadowOffset: { width: 0, height: 9 },
    shadowOpacity: 0.20,
    shadowRadius: 17,
    elevation: 5,
  },
  heroOrbLarge: {
    position: 'absolute',
    width: 210,
    height: 210,
    borderRadius: 105,
    top: -125,
    right: -75,
    backgroundColor: 'rgba(255,255,255,0.055)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
  },
  heroOrbSmall: {
    position: 'absolute',
    width: 125,
    height: 125,
    borderRadius: 63,
    bottom: -82,
    right: 66,
    backgroundColor: 'rgba(255,255,255,0.035)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  heroRolePill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.13)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  heroRoleText: {
    color: '#D9E8FF',
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 1,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#65D6B0',
    marginLeft: 'auto',
    marginRight: 6,
  },
  liveText: {
    color: '#C2D3EC',
    fontSize: 8,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  heroGreeting: {
    color: '#C5D7F0',
    fontSize: 17,
    fontWeight: '500',
  },
  heroName: {
    color: '#FFFFFF',
    fontSize: 29,
    lineHeight: 36,
    fontWeight: '900',
    letterSpacing: -0.7,
    marginTop: 2,
  },
  heroDescription: {
    color: '#D0DDF0',
    fontSize: 12,
    lineHeight: 19,
    marginTop: 6,
  },
  datePill: {
    alignSelf: 'flex-start',
    marginTop: 17,
    borderRadius: 9,
    paddingHorizontal: 10,
    paddingVertical: 7,
    backgroundColor: 'rgba(255,255,255,0.10)',
  },
  datePillText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  sectionHeading: {
    marginBottom: 12,
  },
  sectionHeadingRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  sectionMarker: { width: 7, height: 7, borderRadius: 3.5, backgroundColor: ALPHA_THEME.blue, shadowColor: ALPHA_THEME.blue, shadowOpacity: 0.2, shadowRadius: 4, elevation: 1 },
  sectionTitle: {
    color: ALPHA_THEME.navy,
    fontSize: 17,
    fontWeight: '900',
    letterSpacing: -0.3,
  },
  sectionSubtitle: {
    color: '#8490A2',
    fontSize: 10,
    marginTop: 3,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 11,
    marginBottom: 23,
  },
  adminActionsGrid: {
    gap: 10,
    marginBottom: 22,
  },
  adminAction: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 13,
    paddingVertical: 11,
    borderRadius: 15,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DDE7F3',
    shadowColor: '#244C78',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.07,
    shadowRadius: 11,
    elevation: 2,
  },
  adminActionIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  adminActionSymbol: {
    fontSize: 22,
    lineHeight: 26,
    fontWeight: '900',
  },
  adminActionCopy: {
    flex: 1,
    minWidth: 0,
  },
  adminActionTitle: {
    color: '#203A61',
    fontSize: 12,
    fontWeight: '900',
  },
  adminActionSubtitle: {
    color: '#8995A6',
    fontSize: 9,
    lineHeight: 14,
    marginTop: 3,
  },
  adminActionArrow: {
    color: '#9AA6B7',
    fontSize: 26,
    lineHeight: 28,
    fontWeight: '400',
  },
  teacherPasswordButton: {
    minHeight: 48,
    borderRadius: 13,
    backgroundColor: '#E5EFFC',
    borderWidth: 1,
    borderColor: '#D6E4F5',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 15,
    marginTop: 3,
    marginBottom: 15,
  },
  teacherPasswordText: {
    color: '#24436F',
    fontSize: 11,
    fontWeight: '800',
  },
  teacherPasswordArrow: {
    color: '#5576A7',
    fontSize: 23,
    lineHeight: 25,
  },
  statCard: {
    width: '48%',
    flexGrow: 1,
    minWidth: 132,
    minHeight: 120,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 15,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: '#DDE7F3',
    shadowColor: '#244C78',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.075,
    shadowRadius: 12,
    elevation: 2,
  },
  statAccent: {
    width: 25,
    height: 4,
    borderRadius: 2,
    marginBottom: 11,
  },
  statLabel: {
    color: '#7D899A',
    fontSize: 10,
    fontWeight: '700',
  },
  statValue: {
    color: '#142C52',
    fontSize: 29,
    fontWeight: '900',
    lineHeight: 34,
    marginTop: 3,
  },
  statDetail: {
    color: '#9AA4B2',
    fontSize: 9,
    marginTop: 3,
  },
  attentionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 15,
    backgroundColor: '#FFF7E9',
    borderWidth: 1,
    borderColor: '#F7E1B9',
    marginBottom: 23,
  },
  attentionIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FCE5B9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  attentionIconText: {
    color: '#A85A08',
    fontSize: 18,
    fontWeight: '900',
  },
  attentionCopy: {
    flex: 1,
  },
  attentionTitle: {
    color: '#854B0B',
    fontSize: 11,
    fontWeight: '900',
  },
  attentionText: {
    color: '#98621E',
    fontSize: 10,
    lineHeight: 15,
    marginTop: 2,
  },
  listCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#DDE7F3',
    paddingHorizontal: 14,
    marginBottom: 23,
    shadowColor: '#244C78',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.065,
    shadowRadius: 12,
    elevation: 2,
  },
  assignmentRow: {
    minHeight: 66,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 11,
  },
  rowDivider: {
    borderTopWidth: 1,
    borderTopColor: '#EEF1F6',
  },
  periodBadge: {
    width: 48,
    height: 45,
    borderRadius: 11,
    backgroundColor: '#EEF4FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  periodBadgeLabel: {
    color: '#7790B9',
    fontSize: 6,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  periodBadgeValue: {
    color: '#1A4D99',
    fontSize: 16,
    fontWeight: '900',
    marginTop: 1,
  },
  assignmentMain: {
    flex: 1,
    minWidth: 0,
  },
  assignmentClass: {
    color: '#203A61',
    fontSize: 12,
    fontWeight: '800',
  },
  assignmentSubstitute: {
    color: '#8A96A7',
    fontSize: 9,
    marginTop: 4,
  },
  assignedPill: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 20,
    backgroundColor: '#E8F7F1',
  },
  assignedPillText: {
    color: '#16815D',
    fontSize: 8,
    fontWeight: '800',
  },
  unassignedPill: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 20,
    backgroundColor: '#FFF1E6',
  },
  unassignedPillText: {
    color: '#B35A24',
    fontSize: 8,
    fontWeight: '800',
  },
  emptyState: {
    paddingHorizontal: 6,
    paddingVertical: 24,
    alignItems: 'center',
  },
  emptyTitle: {
    color: '#304667',
    fontSize: 12,
    fontWeight: '800',
    textAlign: 'center',
  },
  emptyText: {
    color: '#8B97A8',
    fontSize: 10,
    lineHeight: 16,
    marginTop: 5,
    textAlign: 'center',
  },
  listFootnote: {
    color: '#8A96A7',
    fontSize: 9,
    paddingBottom: 12,
    textAlign: 'center',
  },
  absenceRow: {
    minHeight: 62,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  absenceIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#FFF4E7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  absenceIconText: {
    color: '#B86A1C',
    fontSize: 13,
    fontWeight: '900',
  },
  loadingPanel: {
    minHeight: 250,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 13,
  },
  loadingText: {
    color: '#6F7D91',
    fontSize: 12,
  },
  errorPanel: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#F0CECE',
    padding: 18,
    marginBottom: 20,
    shadowColor: '#9D3535',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  errorTitle: {
    color: '#9F3434',
    fontSize: 14,
    fontWeight: '900',
  },
  errorText: {
    color: '#8C5555',
    fontSize: 11,
    lineHeight: 17,
    marginTop: 6,
  },
  retryButton: {
    alignSelf: 'flex-start',
    marginTop: 13,
    borderRadius: 10,
    backgroundColor: '#163D7C',
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  footer: {
    color: '#9AA5B4',
    fontSize: 9,
    textAlign: 'center',
    paddingTop: 3,
    paddingBottom: 8,
  },
});
