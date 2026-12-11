import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';

import { useAuth } from '@/auth/auth-context';
import {
  AdminButton,
  AdminNotice,
  AdminPage,
  AdminPanel,
  AdminSection,
} from '@/components/admin-ui';
import {
  downloadAdminExport,
  getAdminReports,
  type AdminExportFormat,
  type AdminExportKind,
  type AdminExportScope,
  type AdminReportsResponse,
} from '@/lib/api';
import { ALPHA_THEME } from '@/theme/alpha-theme';

type SelectedExport = {
  kind: AdminExportKind;
  scope: AdminExportScope;
  title: string;
};
type PickerField = 'start' | 'end' | null;

function dateParam(value: Date): string {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, '0');
  const day = String(value.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function dateLabel(value: Date): string {
  return value.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function startOfToday(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1);
}

function endOfToday(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function makeFileName(
  kind: AdminExportKind,
  scope: AdminExportScope,
  format: AdminExportFormat,
  startDate?: Date,
  endDate?: Date,
): string {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const range = scope === 'date-range' && startDate && endDate
    ? `_${dateParam(startDate)}_to_${dateParam(endDate)}`
    : '';
  return `Alpha_${kind}_${scope}${range}_${stamp}.${format}`;
}

export default function AdminReportsScreen() {
  const { accessToken } = useAuth();
  const [data, setData] = useState<AdminReportsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<AdminExportKind | null>(null);
  const [selectedExport, setSelectedExport] = useState<SelectedExport | null>(null);
  const [startDate, setStartDate] = useState(startOfToday);
  const [endDate, setEndDate] = useState(endOfToday);
  const [pickerField, setPickerField] = useState<PickerField>(null);
  const [exporting, setExporting] = useState<AdminExportFormat | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const dateRangeInvalid = useMemo(() => startDate.getTime() > endDate.getTime(), [startDate, endDate]);

  const load = useCallback(async () => {
    if (!accessToken) {
      setLoading(false);
      setError('Your session is unavailable. Please sign in again.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      setData(await getAdminReports(accessToken));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not load report data.');
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => { void load(); }, [load]);

  const selectExport = (selection: SelectedExport) => {
    setSelectedExport(selection);
    setError(null);
    setNotice(null);
    if (selection.kind !== expanded) setExpanded(selection.kind);
  };

  const runExport = async (format: AdminExportFormat) => {
    if (!accessToken || !selectedExport) {
      setError('Your session is unavailable. Please sign in again.');
      return;
    }
    if (selectedExport.scope === 'date-range' && dateRangeInvalid) {
      setError('The end date must be on or after the start date.');
      return;
    }
    if (!FileSystem.cacheDirectory) {
      setError('The device storage location is unavailable. Restart the app and try again.');
      return;
    }

    setExporting(format);
    setError(null);
    setNotice(null);
    let downloadedUri: string | null = null;
    try {
      const fileUri = `${FileSystem.cacheDirectory}${makeFileName(
        selectedExport.kind,
        selectedExport.scope,
        format,
        startDate,
        endDate,
      )}`;
      downloadedUri = await downloadAdminExport(
        accessToken,
        selectedExport.kind,
        selectedExport.scope,
        format,
        fileUri,
        selectedExport.scope === 'date-range'
          ? { startDate: dateParam(startDate), endDate: dateParam(endDate) }
          : undefined,
      );

      if (!(await Sharing.isAvailableAsync())) {
        throw new Error('File sharing is not available on this device.');
      }

      const isPdf = format === 'pdf';
      await Sharing.shareAsync(downloadedUri, {
        mimeType: isPdf
          ? 'application/pdf'
          : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        dialogTitle: `Share ${selectedExport.title}`,
        UTI: isPdf ? 'com.adobe.pdf' : 'org.openxmlformats.spreadsheetml.sheet',
      });
      setNotice(`${selectedExport.title} (${format.toUpperCase()}) is ready. Choose an app to save or share the file.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not prepare or share the export.');
      if (downloadedUri) {
        await FileSystem.deleteAsync(downloadedUri, { idempotent: true }).catch(() => undefined);
      }
    } finally {
      setExporting(null);
    }
  };

  const changeDate = (event: DateTimePickerEvent, selected?: Date) => {
    if (event.type === 'dismissed') {
      if (Platform.OS !== 'ios') setPickerField(null);
      return;
    }
    if (!selected) return;
    if (pickerField === 'start') setStartDate(selected);
    if (pickerField === 'end') setEndDate(selected);
    if (Platform.OS !== 'ios') setPickerField(null);
  };

  const renderDateRange = () => (
    <View style={styles.dateRangeBlock}>
      <Text style={styles.fieldLabel}>Select inclusive date range</Text>
      <View style={styles.dateRow}>
        <Pressable
          style={({ pressed }) => [styles.dateButton, pressed && styles.pressed]}
          onPress={() => setPickerField('start')}
          accessibilityRole="button"
          accessibilityLabel={`Start date ${dateLabel(startDate)}`}>
          <Text style={styles.dateCaption}>FROM DATE</Text>
          <Text style={styles.dateValue}>{dateLabel(startDate)}</Text>
        </Pressable>
        <Pressable
          style={({ pressed }) => [styles.dateButton, pressed && styles.pressed]}
          onPress={() => setPickerField('end')}
          accessibilityRole="button"
          accessibilityLabel={`End date ${dateLabel(endDate)}`}>
          <Text style={styles.dateCaption}>TO DATE</Text>
          <Text style={styles.dateValue}>{dateLabel(endDate)}</Text>
        </Pressable>
      </View>
      {dateRangeInvalid ? <AdminNotice message="End date must be on or after the start date." tone="error" /> : null}
      <Text style={styles.helperText}>Both selected dates are included in the export.</Text>
    </View>
  );

  const renderFormatOptions = () => {
    if (!selectedExport) return null;
    return (
      <AdminPanel style={styles.formatPanel}>
        <AdminSection title="Choose export format" subtitle={`Create ${selectedExport.title.toLowerCase()} as a formatted file.`} />
        {selectedExport.scope === 'date-range' ? renderDateRange() : null}
        <View style={styles.formatButtons}>
          <Pressable
            style={({ pressed }) => [styles.formatButton, styles.excelButton, pressed && styles.pressed]}
            onPress={() => { void runExport('xlsx'); }}
            disabled={exporting !== null || (selectedExport.scope === 'date-range' && dateRangeInvalid)}>
            {exporting === 'xlsx' ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.formatButtonTitle}>Export Excel</Text>}
            <Text style={styles.formatButtonSubtitle}>.xlsx workbook</Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [styles.formatButton, styles.pdfButton, pressed && styles.pressed]}
            onPress={() => { void runExport('pdf'); }}
            disabled={exporting !== null || (selectedExport.scope === 'date-range' && dateRangeInvalid)}>
            {exporting === 'pdf' ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.formatButtonTitle}>Export PDF</Text>}
            <Text style={styles.formatButtonSubtitle}>.pdf document</Text>
          </Pressable>
        </View>
      </AdminPanel>
    );
  };

  return (
    <AdminPage title="Reports & exports" subtitle="Branded Excel and PDF school reports">
      <AdminNotice message="Each export is generated directly from the Alpha database. PDF and Excel reports include the school heading, logo, report title, selected period and record count. Exporting never changes school records." />
      {error ? <AdminNotice message={error} tone="error" /> : null}
      {notice ? <AdminNotice message={notice} tone="success" /> : null}

      {loading ? (
        <AdminPanel><ActivityIndicator color={ALPHA_THEME.blueStrong} /><Text style={styles.loadingText}>Loading report overview...</Text></AdminPanel>
      ) : data ? (
        <>
          <AdminSection title="Report overview" subtitle="Records currently stored in Alpha" />
          <View style={styles.statsRow}>
            <AdminPanel style={styles.statPanel}>
              <Text style={styles.statValue}>{data.absences.length}</Text>
              <Text style={styles.statLabel}>Absence records</Text>
            </AdminPanel>
            <AdminPanel style={styles.statPanel}>
              <Text style={styles.statValue}>{data.substitutions.length}</Text>
              <Text style={styles.statLabel}>Substitution records</Text>
            </AdminPanel>
          </View>
        </>
      ) : null}

      <AdminPanel>
        <AdminSection title="Export Absences" subtitle="Choose which absence records to include." />
        <AdminButton
          title={expanded === 'absences' ? 'Hide absence export options' : 'Choose absence export'}
          onPress={() => { setExpanded(expanded === 'absences' ? null : 'absences'); setSelectedExport(null); }}
          secondary={expanded !== 'absences'}
          disabled={exporting !== null}
        />
        {expanded === 'absences' ? (
          <View style={styles.optionList}>
            <AdminButton
              title="Export All Absences"
              secondary
              onPress={() => selectExport({ kind: 'absences', scope: 'all', title: 'All Absences Report' })}
              disabled={exporting !== null}
            />
            <AdminButton
              title="Export Absences Using Dates"
              secondary
              onPress={() => selectExport({ kind: 'absences', scope: 'date-range', title: 'Absences by Date Range' })}
              disabled={exporting !== null}
            />
          </View>
        ) : null}
      </AdminPanel>

      <AdminPanel>
        <AdminSection title="Export Substitutions" subtitle="Export today's or future substitution assignments." />
        <AdminButton
          title={expanded === 'substitutions' ? 'Hide substitution export options' : 'Choose substitution export'}
          onPress={() => { setExpanded(expanded === 'substitutions' ? null : 'substitutions'); setSelectedExport(null); }}
          secondary={expanded !== 'substitutions'}
          disabled={exporting !== null}
        />
        {expanded === 'substitutions' ? (
          <View style={styles.optionList}>
            <AdminButton
              title="Export Today's Substitutions"
              secondary
              onPress={() => selectExport({ kind: 'substitutions', scope: 'today', title: "Today's Substitutions" })}
              disabled={exporting !== null}
            />
            <AdminButton
              title="Export Upcoming Substitutions"
              secondary
              onPress={() => selectExport({ kind: 'substitutions', scope: 'upcoming', title: 'Upcoming Substitutions' })}
              disabled={exporting !== null}
            />
          </View>
        ) : null}
      </AdminPanel>

      {renderFormatOptions()}
      <AdminButton title="Refresh report overview" secondary onPress={() => { void load(); }} loading={loading} disabled={exporting !== null} />

      {pickerField && Platform.OS === 'android' ? (
        <DateTimePicker
          value={pickerField === 'start' ? startDate : endDate}
          mode="date"
          display="default"
          minimumDate={pickerField === 'end' ? startDate : undefined}
          maximumDate={pickerField === 'start' ? endDate : undefined}
          onChange={changeDate}
        />
      ) : null}
      <Modal
        visible={pickerField !== null && Platform.OS === 'ios'}
        transparent
        animationType="fade"
        onRequestClose={() => setPickerField(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.dateModal}>
            <Text style={styles.modalTitle}>{pickerField === 'start' ? 'Select from date' : 'Select to date'}</Text>
            {pickerField ? (
              <DateTimePicker
                value={pickerField === 'start' ? startDate : endDate}
                mode="date"
                display="spinner"
                minimumDate={pickerField === 'end' ? startDate : undefined}
                maximumDate={pickerField === 'start' ? endDate : undefined}
                onChange={changeDate}
                style={styles.iosPicker}
              />
            ) : null}
            <AdminButton title="Done" onPress={() => setPickerField(null)} />
          </View>
        </View>
      </Modal>
    </AdminPage>
  );
}

const styles = StyleSheet.create({
  loadingText: { color: '#667B96', textAlign: 'center', fontSize: 11, marginTop: 8 },
  statsRow: { flexDirection: 'row', gap: 9 },
  statPanel: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 96 },
  statValue: { color: ALPHA_THEME.navy, fontSize: 27, fontWeight: '900' },
  statLabel: { color: ALPHA_THEME.textMuted, fontSize: 9, fontWeight: '800', marginTop: 3 },
  optionList: { gap: 9, marginTop: 10 },
  formatPanel: { borderWidth: 1, borderColor: '#BBD4F2' },
  formatButtons: { flexDirection: 'row', gap: 10, marginTop: 6 },
  formatButton: { flex: 1, minHeight: 78, borderRadius: 15, paddingHorizontal: 12, paddingVertical: 13, alignItems: 'center', justifyContent: 'center', shadowColor: '#102E53', shadowOpacity: 0.1, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 2 },
  excelButton: { backgroundColor: '#16834A' },
  pdfButton: { backgroundColor: '#C94242' },
  formatButtonTitle: { color: '#FFFFFF', fontSize: 13, fontWeight: '900' },
  formatButtonSubtitle: { color: 'rgba(255,255,255,0.88)', fontSize: 10, marginTop: 4, fontWeight: '700' },
  dateRangeBlock: { marginVertical: 10, gap: 8 },
  fieldLabel: { color: ALPHA_THEME.navy, fontSize: 11, fontWeight: '800' },
  dateRow: { flexDirection: 'row', gap: 9 },
  dateButton: { flex: 1, backgroundColor: '#F1F6FD', borderRadius: 12, borderWidth: 1, borderColor: '#D4E3F5', paddingVertical: 11, paddingHorizontal: 12 },
  dateCaption: { color: '#6C829D', fontSize: 9, fontWeight: '900', letterSpacing: 0.6 },
  dateValue: { color: ALPHA_THEME.navy, fontSize: 13, fontWeight: '800', marginTop: 5 },
  helperText: { color: ALPHA_THEME.textMuted, fontSize: 10 },
  pressed: { opacity: 0.86, transform: [{ scale: 0.985 }] },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(8, 27, 52, 0.48)', justifyContent: 'center', padding: 22 },
  dateModal: { backgroundColor: '#FFFFFF', borderRadius: 20, padding: 16, gap: 12 },
  modalTitle: { color: ALPHA_THEME.navy, fontSize: 16, fontWeight: '900', textAlign: 'center' },
  iosPicker: { alignSelf: 'stretch' },
});
