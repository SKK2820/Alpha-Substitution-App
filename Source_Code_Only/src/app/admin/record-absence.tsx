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
import { useRouter, type Href } from 'expo-router';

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
  ApiError,
  finalizeAdminSubstitutions,
  getAdminTeachers,
  previewAdminSubstitutions,
  recordAbsencesAndGetSuggestions,
  type AdminTeacher,
  type AbsenceSuggestionResponse,
  type MobileSubstitutionRequirement,
  type SubstitutionPreviewResponse,
  type SubstitutionSelection,
} from '@/lib/api';

type SelectionState =
  | { selectionType: 'teacher'; teacherId: number }
  | { selectionType: 'none' }
  | { selectionType: 'manual'; manualName: string };

type Stage = 'select' | 'suggestions' | 'preview' | 'done';

function todayIso(): string {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function initialSelections(requirements: MobileSubstitutionRequirement[]): Record<number, SelectionState> {
  const result: Record<number, SelectionState> = {};
  for (const item of requirements) {
    const first = item.candidates[0];
    result[item.requirementId] = first
      ? { selectionType: 'teacher', teacherId: first.teacherId }
      : { selectionType: 'none' };
  }
  return result;
}

function selectedLabel(
  requirement: MobileSubstitutionRequirement,
  selection: SelectionState | undefined,
): string {
  if (!selection || selection.selectionType === 'none') return 'Substitute Not Available';
  if (selection.selectionType === 'manual') return selection.manualName.trim() || 'Manual entry — name required';
  return requirement.candidates.find((candidate) => candidate.teacherId === selection.teacherId)?.name ?? 'Selected teacher';
}

type SelectionConflict = {
  teacherName: string;
  earlierClassName: string;
  period: number;
};

/**
 * Mirrors the original web suggestion page's duplicate key exactly:
 * database teachers are compared by teacher ID + period; manual entries by
 * case-insensitive name + period. The first card keeps the assignment, while
 * each later occurrence is marked as the conflicting card.
 */
function findSelectionConflicts(
  requirements: MobileSubstitutionRequirement[],
  selections: Record<number, SelectionState>,
): Record<number, SelectionConflict> {
  const assigned = new Map<string, { className: string; teacherName: string; period: number }>();
  const conflicts: Record<number, SelectionConflict> = {};

  for (const requirement of requirements) {
    const selected = selections[requirement.requirementId];
    if (!selected || selected.selectionType === 'none') continue;

    let duplicateKey: string | null = null;
    let teacherName = '';

    if (selected.selectionType === 'teacher') {
      const candidate = requirement.candidates.find((item) => item.teacherId === selected.teacherId);
      if (!candidate) continue;
      teacherName = candidate.name;
      duplicateKey = `ID:${selected.teacherId}|PERIOD:${requirement.period}`;
    } else {
      teacherName = selected.manualName.trim();
      if (!teacherName) continue;
      duplicateKey = `NAME:${teacherName.toLocaleLowerCase().trim()}|PERIOD:${requirement.period}`;
    }

    const earlier = assigned.get(duplicateKey);
    if (earlier) {
      conflicts[requirement.requirementId] = {
        teacherName,
        earlierClassName: earlier.className,
        period: requirement.period,
      };
    } else {
      assigned.set(duplicateKey, {
        className: requirement.groupLabel || requirement.className,
        teacherName,
        period: requirement.period,
      });
    }
  }

  return conflicts;
}

export default function RecordAbsenceScreen() {
  const router = useRouter();
  const { accessToken } = useAuth();
  const [teachers, setTeachers] = useState<AdminTeacher[]>([]);
  const [selectedTeacherIds, setSelectedTeacherIds] = useState<number[]>([]);
  const [date, setDate] = useState(todayIso());
  const [stage, setStage] = useState<Stage>('select');
  const [suggestionResult, setSuggestionResult] = useState<AbsenceSuggestionResponse | null>(null);
  const [selections, setSelections] = useState<Record<number, SelectionState>>({});
  const [preview, setPreview] = useState<SubstitutionPreviewResponse | null>(null);
  const [activeRequirement, setActiveRequirement] = useState<MobileSubstitutionRequirement | null>(null);
  const [choiceModalVisible, setChoiceModalVisible] = useState(false);
  const [isLoadingTeachers, setIsLoadingTeachers] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isFinalizing, setIsFinalizing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const selectionConflicts = useMemo(() => {
    return findSelectionConflicts(suggestionResult?.suggestions ?? [], selections);
  }, [suggestionResult, selections]);
  const conflictCount = Object.keys(selectionConflicts).length;

  const loadTeachers = useCallback(async () => {
    if (!accessToken) return;
    setIsLoadingTeachers(true);
    setError(null);
    try {
      const result = await getAdminTeachers(accessToken);
      setTeachers(result.teachers);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not load the teacher list.');
    } finally {
      setIsLoadingTeachers(false);
    }
  }, [accessToken]);

  useEffect(() => {
    void loadTeachers();
  }, [loadTeachers]);

  const toggleTeacher = (teacherId: number) => {
    setSelectedTeacherIds((current) =>
      current.includes(teacherId)
        ? current.filter((id) => id !== teacherId)
        : [...current, teacherId],
    );
  };

  const generateSuggestions = async () => {
    if (!accessToken) return;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setError('Enter the absence date in YYYY-MM-DD format.');
      return;
    }
    if (selectedTeacherIds.length === 0) {
      setError('Select at least one teacher to record absent.');
      return;
    }
    setIsGenerating(true);
    setError(null);
    setNotice(null);
    try {
      const result = await recordAbsencesAndGetSuggestions(accessToken, date, selectedTeacherIds);
      setSuggestionResult(result);
      setSelections(initialSelections(result.suggestions));
      setPreview(null);
      if (result.createdAbsences.length === 0) {
        setNotice(result.message ?? 'The selected teachers already have absence records for this date.');
        setStage('select');
      } else {
        if (result.duplicateTeachers.length > 0) {
          setNotice(`${result.createdAbsences.length} absence(s) recorded. Already absent and skipped: ${result.duplicateTeachers.join(', ')}.`);
        }
        setStage('suggestions');
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not record the absences or generate suggestions.');
    } finally {
      setIsGenerating(false);
    }
  };

  const openChoiceModal = (requirement: MobileSubstitutionRequirement) => {
    setActiveRequirement(requirement);
    setChoiceModalVisible(true);
  };

  const chooseTeacher = (teacherId: number) => {
    if (!activeRequirement) return;
    setSelections((current) => ({
      ...current,
      [activeRequirement.requirementId]: { selectionType: 'teacher', teacherId },
    }));
    setChoiceModalVisible(false);
  };

  const chooseNone = () => {
    if (!activeRequirement) return;
    setSelections((current) => ({
      ...current,
      [activeRequirement.requirementId]: { selectionType: 'none' },
    }));
    setChoiceModalVisible(false);
  };

  const chooseManual = () => {
    if (!activeRequirement) return;
    setSelections((current) => ({
      ...current,
      [activeRequirement.requirementId]: { selectionType: 'manual', manualName: '' },
    }));
    setChoiceModalVisible(false);
  };

  const updateManualName = (requirementId: number, manualName: string) => {
    setSelections((current) => ({
      ...current,
      [requirementId]: { selectionType: 'manual', manualName },
    }));
  };

  const selectionPayload = useMemo<SubstitutionSelection[]>(() => {
    return (suggestionResult?.suggestions ?? []).map((item) => {
      const selected = selections[item.requirementId] ?? { selectionType: 'none' as const };
      if (selected.selectionType === 'teacher') {
        return { requirementId: item.requirementId, selectionType: 'teacher', teacherId: selected.teacherId };
      }
      if (selected.selectionType === 'manual') {
        return { requirementId: item.requirementId, selectionType: 'manual', manualName: selected.manualName };
      }
      return { requirementId: item.requirementId, selectionType: 'none' };
    });
  }, [suggestionResult, selections]);

  const preparePreview = async () => {
    if (!accessToken) return;
    if (conflictCount > 0) {
      setError('Resolve all red substitution-conflict cards before preparing the preview.');
      return;
    }
    const missingManual = suggestionResult?.suggestions.find((item) => {
      const selected = selections[item.requirementId];
      return selected?.selectionType === 'manual' && !selected.manualName.trim();
    });
    if (missingManual) {
      setError(`Enter a manual substitute name for Period ${missingManual.period} (${missingManual.groupLabel || missingManual.className}).`);
      return;
    }
    setIsPreviewing(true);
    setError(null);
    try {
      const result = await previewAdminSubstitutions(accessToken, selectionPayload);
      setPreview(result);
      setStage('preview');
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : reason instanceof Error ? reason.message : 'Could not prepare the preview.');
    } finally {
      setIsPreviewing(false);
    }
  };

  const finalize = async () => {
    if (!accessToken) return;
    setIsFinalizing(true);
    setError(null);
    try {
      await finalizeAdminSubstitutions(accessToken);
      setStage('done');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not finalize substitutions.');
    } finally {
      setIsFinalizing(false);
    }
  };

  const confirmFinalize = () => {
    Alert.alert(
      'Finalize substitution timetable?',
      'This will save the previewed substitutions to Alpha. Please check the selected teachers and periods before continuing.',
      [
        { text: 'Review again', style: 'cancel' },
        { text: 'Finalize', style: 'default', onPress: () => { void finalize(); } },
      ],
    );
  };

  return (
    <AdminPage
      title="Record absence"
      subtitle="Record staff absences and complete the substitution workflow">
      <View style={styles.stepTrack}>
        {(['select', 'suggestions', 'preview', 'done'] as Stage[]).map((item, index) => {
          const activeIndex = ['select', 'suggestions', 'preview', 'done'].indexOf(stage);
          return (
            <View key={item} style={styles.stepItem}>
              <View style={[styles.stepDot, index <= activeIndex && styles.stepDotActive]}>
                <Text style={[styles.stepNumber, index <= activeIndex && styles.stepNumberActive]}>{index + 1}</Text>
              </View>
              <Text style={[styles.stepLabel, index === activeIndex && styles.stepLabelActive]}>
                {['Absences', 'Suggestions', 'Preview', 'Finalize'][index]}
              </Text>
            </View>
          );
        })}
      </View>

      {error ? <AdminNotice message={error} tone="error" /> : null}
      {notice ? <AdminNotice message={notice} tone="warning" /> : null}

      {stage === 'select' ? (
        <>
          <AdminPanel>
            <AdminSection title="Absence details" subtitle="Choose the date and one or more teachers, just as in the web application." />
            <AdminField label="Absence date (YYYY-MM-DD)" value={date} onChangeText={setDate} placeholder="2026-12-10" />
          </AdminPanel>
          <AdminPanel>
            <AdminSection title="Select absent teachers" subtitle={`${selectedTeacherIds.length} selected`} />
            {isLoadingTeachers ? (
              <View style={styles.loading}><ActivityIndicator color="#1556B8" /><Text style={styles.helper}>Loading teachers...</Text></View>
            ) : teachers.length === 0 ? (
              <AdminEmpty title="No teachers found" detail="Add teacher profiles before recording absences." />
            ) : (
              teachers.map((teacher) => {
                const checked = selectedTeacherIds.includes(teacher.id);
                return (
                  <Pressable key={teacher.id} onPress={() => toggleTeacher(teacher.id)} style={styles.teacherPickRow}>
                    <View style={[styles.checkbox, checked && styles.checkboxChecked]}>
                      {checked ? <Text style={styles.checkboxTick}>✓</Text> : null}
                    </View>
                    <View style={styles.teacherPickCopy}>
                      <Text style={styles.teacherName}>{teacher.name}</Text>
                      <Text style={styles.teacherMeta}>{teacher.subject || 'Subject not specified'}</Text>
                    </View>
                    <Text style={styles.teacherPickContact}>{teacher.contact}</Text>
                  </Pressable>
                );
              })
            )}
          </AdminPanel>
          <AdminButton title="Record absences and generate suggestions" onPress={() => { void generateSuggestions(); }} loading={isGenerating} disabled={isLoadingTeachers || teachers.length === 0} />
        </>
      ) : null}

      {stage === 'suggestions' && suggestionResult ? (
        <>
          <AdminNotice
            message={`${suggestionResult.createdAbsences.length} absence(s) recorded for ${suggestionResult.day}, ${suggestionResult.date}. Alpha generated ${suggestionResult.requirementCount} substitution requirement(s).`}
            tone="success"
          />
          <AdminSection title="Substitution suggestions" subtitle="Candidate names and their ranking come directly from Alpha's existing substitution engine. Conflicts are checked live as selections change." />
          {conflictCount > 0 ? (
            <AdminNotice
              message={`${conflictCount} duplicate assignment conflict(s) detected. The later conflicting cards are marked red. Change those selections before previewing.`}
              tone="error"
            />
          ) : null}
          {suggestionResult.suggestions.length === 0 ? (
            <AdminPanel><AdminEmpty title="No substitution requirements generated" detail="The selected absent teachers have no timetable periods requiring a substitute for this date." /></AdminPanel>
          ) : suggestionResult.suggestions.map((requirement) => {
            const selected = selections[requirement.requirementId];
            const selectedName = selectedLabel(requirement, selected);
            const conflict = selectionConflicts[requirement.requirementId];
            return (
              <AdminPanel key={requirement.requirementId} style={conflict ? styles.conflictPanel : undefined}>
                <View style={styles.requirementTop}>
                  <View style={styles.periodTag}><Text style={styles.periodTagText}>PERIOD {requirement.period}</Text></View>
                  <Text style={styles.requirementAbsent} numberOfLines={2}>{requirement.absentTeacher}</Text>
                </View>
                <Text style={styles.requirementClass}>{requirement.groupLabel || requirement.className}</Text>
                {requirement.groupLabel && requirement.groupLabel !== requirement.className ? (
                  <Text style={styles.baseClass}>Base section: {requirement.className}</Text>
                ) : null}
                <View style={[styles.selectedBox, conflict && styles.conflictSelectedBox]}>
                  <Text style={styles.selectedCaption}>SELECTED SUBSTITUTE</Text>
                  <Text style={[styles.selectedName, conflict && styles.conflictSelectedName]}>{selectedName}</Text>
                </View>
                {conflict ? (
                  <View style={styles.conflictNotice}>
                    <Text style={styles.conflictNoticeTitle}>⚠ SUBSTITUTION CONFLICT</Text>
                    <Text style={styles.conflictNoticeText}>
                      {conflict.teacherName} is already assigned to {conflict.earlierClassName} during Period {conflict.period}. Choose another substitute.
                    </Text>
                  </View>
                ) : null}
                {selected?.selectionType === 'manual' ? (
                  <>
                    <AdminField
                      label="Manual substitute name"
                      value={selected.manualName}
                      onChangeText={(value) => updateManualName(requirement.requirementId, value)}
                      placeholder="Enter teacher name"
                      maxLength={150}
                      autoCapitalize="words"
                    />
                    {requirement.freeTeachers.length > 0 ? (
                      <View style={styles.freeTeacherWrap}>
                        <Text style={styles.freeTeacherLabel}>Available teachers on this period (manual suggestions)</Text>
                        <View style={styles.freeTeacherList}>
                          {requirement.freeTeachers.slice(0, 8).map((teacher) => (
                            <Pressable key={teacher.teacherId} onPress={() => updateManualName(requirement.requirementId, teacher.name)} style={styles.freeTeacherChip}>
                              <Text style={styles.freeTeacherChipText}>{teacher.name}</Text>
                            </Pressable>
                          ))}
                        </View>
                      </View>
                    ) : null}
                  </>
                ) : null}
                <AdminButton title="Change substitute" secondary onPress={() => openChoiceModal(requirement)} />
                {selected?.selectionType === 'teacher' ? (
                  <View style={styles.warningRow}>
                    {requirement.candidates.find((candidate) => candidate.teacherId === selected.teacherId)?.continuousWarning ? <Text style={styles.warningText}>⚠ Consecutive-period warning</Text> : null}
                    {requirement.candidates.find((candidate) => candidate.teacherId === selected.teacherId)?.dailyLimitWarning ? <Text style={styles.warningText}>⚠ Daily-limit warning</Text> : null}
                  </View>
                ) : null}
              </AdminPanel>
            );
          })}
          <AdminButton title="Preview substitution timetable" onPress={() => { void preparePreview(); }} loading={isPreviewing} disabled={suggestionResult.suggestions.length === 0 || conflictCount > 0} />
          {conflictCount > 0 ? <Text style={styles.previewBlockedText}>Resolve the red cards to enable Preview.</Text> : null}
          <AdminButton title="Back to dashboard" secondary onPress={() => router.replace('/session' as Href)} />
        </>
      ) : null}

      {stage === 'preview' && preview ? (
        <>
          <AdminNotice
            message={`Review ${preview.requirementCount} requirement(s). ${preview.unassignedCount} currently have no substitute assigned. Nothing has been finalized yet.`}
            tone={preview.unassignedCount > 0 ? 'warning' : 'success'}
          />
          <AdminSection title="Final substitution preview" subtitle="This is the timetable Alpha will save if you finalize." />
          {preview.substitutions.map((item) => (
            <AdminPanel key={item.requirementId}>
              <View style={styles.requirementTop}>
                <View style={styles.periodTag}><Text style={styles.periodTagText}>PERIOD {item.period}</Text></View>
                <Text style={styles.requirementAbsent}>{item.absentTeacher}</Text>
              </View>
              <Text style={styles.requirementClass}>{item.className}</Text>
              {item.groupLabel && item.groupLabel !== item.baseClassName ? <Text style={styles.baseClass}>Base section: {item.baseClassName}</Text> : null}
              <Text style={[styles.previewTeacher, item.teacherName === 'Substitute Not Available' && styles.unassignedText]}>{item.teacherName}</Text>
            </AdminPanel>
          ))}
          <AdminButton title="Finalize timetable" onPress={confirmFinalize} loading={isFinalizing} />
          <AdminButton title="Back to suggestions" secondary onPress={() => setStage('suggestions')} />
        </>
      ) : null}

      {stage === 'done' ? (
        <AdminPanel style={styles.donePanel}>
          <View style={styles.doneIcon}><Text style={styles.doneIconText}>✓</Text></View>
          <Text style={styles.doneTitle}>Substitution timetable finalized</Text>
          <Text style={styles.doneDescription}>Alpha has saved the assignments using its existing batch-insert routine.</Text>
          <AdminButton title="Return to dashboard" onPress={() => router.replace('/session' as Href)} />
          <AdminButton title="View substitutions" secondary onPress={() => router.replace('/admin/substitutions' as Href)} />
        </AdminPanel>
      ) : null}

      <Modal visible={choiceModalVisible} transparent animationType="slide" onRequestClose={() => setChoiceModalVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>Choose substitute</Text>
                {activeRequirement ? <Text style={styles.modalSubtitle}>Period {activeRequirement.period} · {activeRequirement.groupLabel || activeRequirement.className}</Text> : null}
              </View>
              <Pressable onPress={() => setChoiceModalVisible(false)}><Text style={styles.modalClose}>×</Text></Pressable>
            </View>
            <ScrollView style={styles.modalOptions} showsVerticalScrollIndicator={false}>
              {activeRequirement?.candidates.map((candidate) => (
                <Pressable key={candidate.teacherId} onPress={() => chooseTeacher(candidate.teacherId)} style={styles.candidateOption}>
                  <View style={styles.candidateOptionCopy}>
                    <Text style={styles.candidateName}>{candidate.name}</Text>
                    <Text style={styles.candidateMeta}>{candidate.recommended ? 'Recommended first choice' : `Score ${candidate.score}`}</Text>
                    {candidate.continuousWarning || candidate.dailyLimitWarning ? (
                      <Text style={styles.candidateWarning}>{[candidate.continuousWarning ? 'Consecutive periods' : '', candidate.dailyLimitWarning ? 'Daily limit' : ''].filter(Boolean).join(' · ')}</Text>
                    ) : null}
                  </View>
                  {candidate.recommended ? <Text style={styles.recommendedPill}>BEST</Text> : null}
                </Pressable>
              ))}
              <Pressable onPress={chooseNone} style={styles.noneOption}><Text style={styles.noneOptionText}>Substitute Not Available</Text></Pressable>
              <Pressable onPress={chooseManual} style={styles.manualOption}><Text style={styles.manualOptionText}>Other — enter a name manually</Text></Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </AdminPage>
  );
}

const styles = StyleSheet.create({
  stepTrack: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  stepItem: { alignItems: 'center', gap: 5, flex: 1 },
  stepDot: { width: 27, height: 27, borderRadius: 14, backgroundColor: '#E4EAF3', alignItems: 'center', justifyContent: 'center' },
  stepDotActive: { backgroundColor: '#1556B8' },
  stepNumber: { color: '#8491A3', fontSize: 10, fontWeight: '900' },
  stepNumberActive: { color: '#FFFFFF' },
  stepLabel: { color: '#8B97A8', fontSize: 8, fontWeight: '700' },
  stepLabelActive: { color: '#1556B8' },
  loading: { alignItems: 'center', padding: 18, gap: 8 },
  helper: { color: '#8A96A7', fontSize: 10 },
  teacherPickRow: { minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: 11, borderTopWidth: 1, borderTopColor: '#EEF1F6', paddingVertical: 9 },
  checkbox: { width: 23, height: 23, borderRadius: 7, borderWidth: 1.5, borderColor: '#B9C5D5', backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  checkboxChecked: { backgroundColor: '#1556B8', borderColor: '#1556B8' },
  checkboxTick: { color: '#FFFFFF', fontSize: 14, fontWeight: '900' },
  teacherPickCopy: { flex: 1, minWidth: 0 },
  teacherName: { color: '#203A61', fontSize: 12, fontWeight: '900' },
  teacherMeta: { color: '#8A96A7', fontSize: 9, marginTop: 3 },
  teacherPickContact: { color: '#9AA6B7', fontSize: 8, maxWidth: 75 },
  requirementTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  periodTag: { backgroundColor: '#EEF4FF', borderRadius: 9, paddingHorizontal: 10, paddingVertical: 6 },
  periodTagText: { color: '#1A4D99', fontSize: 9, fontWeight: '900' },
  requirementAbsent: { color: '#77869B', fontSize: 9, fontWeight: '700', flex: 1, textAlign: 'right' },
  requirementClass: { color: '#203A61', fontSize: 16, fontWeight: '900' },
  baseClass: { color: '#8995A6', fontSize: 9 },
  selectedBox: { backgroundColor: '#F4F7FC', borderRadius: 11, padding: 11, gap: 4 },
  selectedCaption: { color: '#8B98AA', fontSize: 8, fontWeight: '900', letterSpacing: 0.8 },
  selectedName: { color: '#21416F', fontSize: 12, fontWeight: '900' },
  conflictPanel: { backgroundColor: '#FFF5F5', borderColor: '#E58B8B', borderWidth: 1.5 },
  conflictSelectedBox: { backgroundColor: '#FFE7E7', borderWidth: 1, borderColor: '#F0B5B5' },
  conflictSelectedName: { color: '#A52E2E' },
  conflictNotice: { backgroundColor: '#FDE7E7', borderWidth: 1, borderColor: '#F0BABA', borderRadius: 10, padding: 10, gap: 4 },
  conflictNoticeTitle: { color: '#A72D2D', fontSize: 9, fontWeight: '900', letterSpacing: 0.4 },
  conflictNoticeText: { color: '#A33B3B', fontSize: 10, lineHeight: 15, fontWeight: '700' },
  previewBlockedText: { color: '#A33B3B', fontSize: 10, textAlign: 'center', fontWeight: '800', marginTop: -6 },
  freeTeacherWrap: { gap: 7 },
  freeTeacherLabel: { color: '#7F8DA1', fontSize: 9, fontWeight: '700' },
  freeTeacherList: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  freeTeacherChip: { borderRadius: 20, backgroundColor: '#EDF5F2', borderWidth: 1, borderColor: '#D4E9E0', paddingHorizontal: 9, paddingVertical: 6 },
  freeTeacherChipText: { color: '#257457', fontSize: 9, fontWeight: '800' },
  warningRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  warningText: { color: '#A76520', fontSize: 8, fontWeight: '800' },
  previewTeacher: { color: '#1D815D', backgroundColor: '#EDF8F2', overflow: 'hidden', borderRadius: 9, padding: 10, fontSize: 12, fontWeight: '900' },
  unassignedText: { color: '#A64F29', backgroundColor: '#FFF2E9' },
  donePanel: { alignItems: 'center', paddingVertical: 26 },
  doneIcon: { width: 66, height: 66, borderRadius: 33, backgroundColor: '#E8F7F1', alignItems: 'center', justifyContent: 'center' },
  doneIconText: { color: '#16815D', fontSize: 35, fontWeight: '900' },
  doneTitle: { color: '#17365F', fontSize: 19, fontWeight: '900', textAlign: 'center' },
  doneDescription: { color: '#8793A5', fontSize: 11, lineHeight: 17, textAlign: 'center', marginBottom: 10 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(8,22,46,0.50)', justifyContent: 'flex-end' },
  modalCard: { maxHeight: '82%', backgroundColor: '#FFFFFF', borderTopLeftRadius: 22, borderTopRightRadius: 22, paddingHorizontal: 18, paddingTop: 19, paddingBottom: 25 },
  modalHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  modalTitle: { color: '#142C52', fontSize: 17, fontWeight: '900' },
  modalSubtitle: { color: '#8995A6', fontSize: 10, marginTop: 3 },
  modalClose: { color: '#718097', fontSize: 28, lineHeight: 30, paddingHorizontal: 6 },
  modalOptions: { flexGrow: 0 },
  candidateOption: { minHeight: 63, flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#EEF1F6', paddingVertical: 10, gap: 10 },
  candidateOptionCopy: { flex: 1 },
  candidateName: { color: '#243E63', fontSize: 12, fontWeight: '900' },
  candidateMeta: { color: '#8491A4', fontSize: 9, marginTop: 3 },
  candidateWarning: { color: '#A76520', fontSize: 8, marginTop: 3, fontWeight: '700' },
  recommendedPill: { color: '#167A58', backgroundColor: '#E7F7EF', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 5, fontSize: 8, fontWeight: '900' },
  noneOption: { minHeight: 48, justifyContent: 'center', borderTopWidth: 1, borderTopColor: '#EEF1F6', marginTop: 3 },
  noneOptionText: { color: '#B04E32', fontSize: 11, fontWeight: '900' },
  manualOption: { minHeight: 48, justifyContent: 'center', borderTopWidth: 1, borderTopColor: '#EEF1F6' },
  manualOptionText: { color: '#1A5BAF', fontSize: 11, fontWeight: '900' },
});
