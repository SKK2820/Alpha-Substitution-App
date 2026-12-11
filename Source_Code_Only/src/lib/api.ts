import * as FileSystem from 'expo-file-system/legacy';

export type MobileUser = {
  id: number;
  username: string;
  role: 'admin' | 'teacher';
  teacherId: number | null;
};

type ApiErrorPayload = {
  success?: false;
  error?: {
    code?: string;
    message?: string;
  };
};

type ApiSuccess<T> = {
  success: true;
  data: T;
};

export class ApiError extends Error {
  status: number | undefined;
  code: string | undefined;

  constructor(message: string, status?: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

function getApiBaseUrl(): string {
  const configuredUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
  const baseUrl = configuredUrl?.replace(/\/+$/, '');

  if (!baseUrl) {
    throw new ApiError(
      'The Alpha server address is not configured. Set EXPO_PUBLIC_API_URL for local development or the EAS production build environment.',
      undefined,
      'api_url_missing',
    );
  }

  if (!/^https?:\/\//i.test(baseUrl)) {
    throw new ApiError(
      'EXPO_PUBLIC_API_URL must start with http:// or https://.',
      undefined,
      'api_url_invalid',
    );
  }

  return baseUrl;
}

async function requestJson<T>(
  path: string,
  options: {
    method: 'GET' | 'POST' | 'DELETE';
    body?: Record<string, unknown>;
    token?: string;
    timeoutMs?: number;
  },
): Promise<T> {
  const baseUrl = getApiBaseUrl();
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  if (options.body) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  // Write operations can take longer than simple reads, especially when the
  // hosted backend is waking or the database is under load. Keep the timer
  // active through response-body parsing, not just until response headers.
  const timeoutMs = options.timeoutMs ?? (
    options.method === 'GET' ? 30000 : options.method === 'DELETE' ? 60000 : 60000
  );
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  let response: Response;
  let payload: ApiSuccess<T> | ApiErrorPayload | null;

  try {
    response = await fetch(`${baseUrl}${path}`, {
      method: options.method,
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });

    try {
      payload = (await response.json()) as ApiSuccess<T> | ApiErrorPayload;
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        throw new ApiError(
          options.method === 'GET'
            ? `The Alpha server did not respond within ${Math.ceil(timeoutMs / 1000)} seconds. Check the server status and try again.`
            : `The request timed out after ${Math.ceil(timeoutMs / 1000)} seconds. Alpha may still have completed this change. Refresh the relevant records before retrying.`,
          undefined,
          'request_timeout',
        );
      }
      throw new ApiError(
        'The Alpha server returned an unreadable response. Check the backend logs for details.',
        response.status,
        'invalid_server_response',
      );
    }
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    const isTimeout = error instanceof Error && error.name === 'AbortError';
    if (isTimeout) {
      throw new ApiError(
        options.method === 'GET'
          ? `The Alpha server did not respond within ${Math.ceil(timeoutMs / 1000)} seconds. Check the server status and try again.`
          : `The request timed out after ${Math.ceil(timeoutMs / 1000)} seconds. Alpha may still have completed this change. Refresh the relevant records before retrying.`,
        undefined,
        'request_timeout',
      );
    }

    const isWrite = options.method !== 'GET';
    throw new ApiError(
      isWrite
        ? 'The connection was interrupted while sending this change. Alpha may still have completed it. Refresh the relevant records before retrying.'
        : 'Cannot reach the Alpha server. Check your internet connection and confirm the configured server URL is available.',
      undefined,
      'network_error',
    );
  } finally {
    clearTimeout(timeoutId);
  }

  if (!response.ok) {
    const errorPayload = payload as ApiErrorPayload;
    throw new ApiError(
      errorPayload.error?.message ?? `The server returned an error (${response.status}).`,
      response.status,
      errorPayload.error?.code,
    );
  }

  const successPayload = payload as ApiSuccess<T>;
  if (!successPayload?.success || successPayload.data === undefined) {
    throw new ApiError(
      'The Alpha server response was incomplete.',
      response.status,
      'invalid_server_response',
    );
  }

  return successPayload.data;
}

export type LoginResponse = {
  accessToken: string;
  tokenType: 'Bearer';
  expiresAt: string;
  user: MobileUser;
};

export async function loginRequest(
  username: string,
  password: string,
): Promise<LoginResponse> {
  return requestJson<LoginResponse>('/api/mobile/login', {
    method: 'POST',
    body: { username, password },
  });
}

export async function getCurrentUser(token: string): Promise<MobileUser> {
  const result = await requestJson<{ user: MobileUser }>('/api/mobile/me', {
    method: 'GET',
    token,
  });
  return result.user;
}

export async function logoutRequest(token: string): Promise<void> {
  await requestJson<{ message: string }>('/api/mobile/logout', {
    method: 'POST',
    token,
  });
}

export type NotificationFilter = 'all' | 'unread' | 'read';

export type AlphaNotification = {
  id: number;
  category: string;
  title: string;
  body: string;
  data: Record<string, unknown>;
  createdAt: string;
  readAt: string | null;
  isRead: boolean;
};

export type NotificationsResponse = {
  notifications: AlphaNotification[];
  totalCount: number;
  unreadCount: number;
};

export async function registerPushDevice(
  token: string,
  expoPushToken: string,
  platform: 'android' | 'ios',
  deviceName?: string | null,
): Promise<{ message: string }> {
  return requestJson<{ message: string }>('/api/mobile/push/register', {
    method: 'POST',
    token,
    body: { expoPushToken, platform, deviceName: deviceName ?? undefined },
  });
}

export async function getNotifications(
  token: string,
  filter: NotificationFilter = 'all',
): Promise<NotificationsResponse> {
  const query = new URLSearchParams({ filter, limit: '100' });
  return requestJson<NotificationsResponse>(`/api/mobile/notifications?${query.toString()}`, {
    method: 'GET',
    token,
  });
}

export async function markNotificationRead(token: string, notificationId: number): Promise<void> {
  await requestJson<{ message: string }>(`/api/mobile/notifications/${notificationId}/read`, {
    method: 'POST',
    token,
    body: {},
  });
}

export async function markAllNotificationsRead(token: string): Promise<{ updatedCount: number }> {
  return requestJson<{ updatedCount: number }>('/api/mobile/notifications/read-all', {
    method: 'POST',
    token,
    body: {},
  });
}


export type AdminDashboardData = {
  role: 'admin';
  today: string;
  displayDate: string;
  username: string;
  stats: {
    totalTeachers: number;
    absencesToday: number;
    substitutionsToday: number;
    unavailableToday: number;
  };
  todaySubstitutions: Array<{
    period: number | string;
    className: string;
    substituteName: string;
  }>;
  todaySubstitutionsTotal: number;
};

export type TeacherDashboardData = {
  role: 'teacher';
  today: string;
  displayDate: string;
  username: string;
  teacher: {
    name: string;
    subject: string;
  };
  stats: {
    todaySubstitutions: number;
    upcomingSubstitutions: number;
    totalSubstitutions: number;
    totalAbsences: number;
  };
  recentSubstitutions: Array<{
    date: string;
    day: string;
    period: number | string;
    className: string;
  }>;
  recentAbsences: Array<{
    date: string;
    day: string;
  }>;
};

export type DashboardData = AdminDashboardData | TeacherDashboardData;

export async function getDashboard(token: string): Promise<DashboardData> {
  return requestJson<DashboardData>('/api/mobile/dashboard', {
    method: 'GET',
    token,
  });
}

// Stage 4 — administrator workflow types and requests.
export type AdminTeacher = {
  id: number;
  name: string;
  subject: string;
  contact: string;
};

export type AdminTeachersResponse = {
  teachers: AdminTeacher[];
  classes: string[];
  totalTeachers: number;
};

export type TeacherTimetableDay = {
  day: string;
  periods: string[];
};

export type AdminTeacherDetail = {
  teacher: AdminTeacher;
  classes: string[];
  classOptions: string[];
  timetable: TeacherTimetableDay[];
};

export type SubstitutionCandidate = {
  teacherId: number;
  name: string;
  score: number;
  continuousWarning: boolean;
  dailyLimitWarning: boolean;
  recommended: boolean;
};

export type MobileSubstitutionRequirement = {
  requirementId: number;
  absenceId: number;
  absenceIds: number[];
  period: number;
  className: string;
  groupLabel: string | null;
  absentTeacher: string;
  candidates: SubstitutionCandidate[];
  freeTeachers: Array<{ teacherId: number; name: string }>;
};

export type AbsenceSuggestionResponse = {
  date: string;
  day: string;
  createdAbsences: Array<{ teacherId: number; name: string }>;
  duplicateTeachers: string[];
  suggestions: MobileSubstitutionRequirement[];
  requirementCount: number;
  message?: string;
};

export type SubstitutionSelection =
  | { requirementId: number; selectionType: 'teacher'; teacherId: number }
  | { requirementId: number; selectionType: 'none' }
  | { requirementId: number; selectionType: 'manual'; manualName: string };

export type SubstitutionPreviewResponse = {
  substitutions: Array<{
    requirementId: number;
    period: number;
    absentTeacher: string;
    className: string;
    baseClassName: string;
    groupLabel: string | null;
    teacherName: string;
    teacherId: number | null;
    manualSubstituteName: string | null;
    absenceIds: number[];
  }>;
  requirementCount: number;
  unassignedCount: number;
};

export type AbsenceRecord = {
  id: number;
  teacherName: string;
  date: string;
  day: string;
};

export type SubstitutionTeacherOption = {
  id: number;
  name: string;
};

export type SubstitutionRecord = {
  id: number;
  date: string;
  day: string;
  absentTeacher: string;
  period: number | string;
  className: string;
  substituteName: string;
  substituteTeacherId: number | null;
  editAllowed: boolean;
};

export type AdminSubstitutionsResponse = {
  substitutions: SubstitutionRecord[];
  teachers: SubstitutionTeacherOption[];
  searchName: string;
  searchDate: string;
};

export async function getAdminTeachers(token: string): Promise<AdminTeachersResponse> {
  return requestJson<AdminTeachersResponse>('/api/mobile/admin/teachers', {
    method: 'GET',
    token,
  });
}

export async function getAdminTeacher(token: string, teacherId: number): Promise<AdminTeacherDetail> {
  return requestJson<AdminTeacherDetail>(`/api/mobile/admin/teachers/${teacherId}`, {
    method: 'GET',
    token,
  });
}

export async function addAdminTeacher(
  token: string,
  payload: {
    name: string;
    subject: string;
    contact: string;
    classes: string[];
    timetable: TeacherTimetableDay[];
  },
): Promise<{ message: string; initialUsername: string; initialPassword: string }> {
  return requestJson<{ message: string; initialUsername: string; initialPassword: string }>('/api/mobile/admin/teachers', {
    method: 'POST',
    token,
    body: payload,
  });
}

export async function updateAdminTeacher(
  token: string,
  teacherId: number,
  payload: {
    name: string;
    subject: string;
    contact: string;
    classes: string[];
    timetable: TeacherTimetableDay[];
  },
): Promise<{ message: string }> {
  return requestJson<{ message: string }>(`/api/mobile/admin/teachers/${teacherId}`, {
    method: 'POST',
    token,
    body: payload,
  });
}

export async function recordAbsencesAndGetSuggestions(
  token: string,
  date: string,
  teacherIds: number[],
): Promise<AbsenceSuggestionResponse> {
  return requestJson<AbsenceSuggestionResponse>('/api/mobile/admin/absences/suggestions', {
    method: 'POST',
    token,
    body: { date, teacherIds },
    timeoutMs: 90000,
  });
}

export async function previewAdminSubstitutions(
  token: string,
  selections: SubstitutionSelection[],
): Promise<SubstitutionPreviewResponse> {
  return requestJson<SubstitutionPreviewResponse>('/api/mobile/admin/substitutions/preview', {
    method: 'POST',
    token,
    body: { selections },
    timeoutMs: 60000,
  });
}

export async function finalizeAdminSubstitutions(
  token: string,
): Promise<{ message: string; finalizedCount: number; unassignedCount: number }> {
  return requestJson<{ message: string; finalizedCount: number; unassignedCount: number }>('/api/mobile/admin/substitutions/finalize', {
    method: 'POST',
    token,
    body: {},
    timeoutMs: 60000,
  });
}

export type AdminHistoryScope = 'today' | 'upcoming' | 'previous' | 'all';

export async function getAdminAbsences(
  token: string,
  filters: { name?: string; date?: string; scope?: AdminHistoryScope } = {},
): Promise<{ absences: AbsenceRecord[]; scope?: AdminHistoryScope }> {
  const params = new URLSearchParams();
  params.set('scope', filters.scope ?? 'today');
  if (filters.name) params.set('name', filters.name);
  if (filters.date) params.set('date', filters.date);
  return requestJson(`/api/mobile/admin/history/absences?${params.toString()}`, {
    method: 'GET',
    token,
  });
}

export async function deleteAdminAbsence(
  token: string,
  absenceId: number,
): Promise<{ message: string; absenceId: number }> {
  return requestJson<{ message: string; absenceId: number }>(`/api/mobile/admin/absences/${absenceId}`, {
    method: 'DELETE',
    token,
  });
}

export async function getAdminSubstitutions(
  token: string,
  filters: { name?: string; date?: string; scope?: AdminHistoryScope } = {},
): Promise<AdminSubstitutionsResponse & { scope?: AdminHistoryScope }> {
  const params = new URLSearchParams();
  params.set('scope', filters.scope ?? 'all');
  if (filters.name) params.set('name', filters.name);
  if (filters.date) params.set('date', filters.date);
  return requestJson<AdminSubstitutionsResponse & { scope?: AdminHistoryScope }>(
    `/api/mobile/admin/history/substitutions?${params.toString()}`,
    { method: 'GET', token },
  );
}

export async function deleteAdminTeacher(
  token: string,
  teacherId: number,
): Promise<{ teacherId: number; teacherName: string; message: string }> {
  return requestJson<{ teacherId: number; teacherName: string; message: string }>(
    `/api/mobile/admin/teachers/${teacherId}`,
    { method: 'DELETE', token },
  );
}

export type AdminReportsResponse = {
  absences: Array<{ teacherName: string; date: string; day: string }>;
  substitutions: Array<{ date: string; period: number | string; className: string; substituteName: string }>;
};

export async function getAdminReports(token: string): Promise<AdminReportsResponse> {
  return requestJson<AdminReportsResponse>('/api/mobile/admin/reports', {
    method: 'GET',
    token,
  });
}

export async function updateAdminSubstitutionTeacher(
  token: string,
  substitutionId: number,
  teacherId: number,
): Promise<{ status: 'updated' | 'unchanged'; message: string }> {
  return requestJson<{ status: 'updated' | 'unchanged'; message: string }>(
    `/api/mobile/admin/substitutions/${substitutionId}/teacher`,
    {
      method: 'POST',
      token,
      body: { teacherId },
    },
  );
}

export async function changeOwnPassword(
  token: string,
  currentPassword: string,
  newPassword: string,
  confirmPassword: string,
): Promise<{ message: string }> {
  return requestJson<{ message: string }>('/api/mobile/change-password', {
    method: 'POST',
    token,
    body: { currentPassword, newPassword, confirmPassword },
  });
}

export async function changeStaffPassword(
  token: string,
  currentPassword: string,
  newPassword: string,
  confirmPassword: string,
): Promise<{ message: string }> {
  return requestJson<{ message: string }>('/api/mobile/admin/change-staff-password', {
    method: 'POST',
    token,
    body: { currentPassword, newPassword, confirmPassword },
  });
}

// Stage 5 — teacher workspace APIs. The backend derives teacher identity from
// the authenticated token; no teacher ID is sent by the mobile client.
export type TeacherTimetableResponse = {
  teacher: { name: string; subject: string };
  timetable: Array<{ day: string; periods: string[] }>;
};

export type TeacherSubstitutionRecord = {
  date: string;
  day: string;
  period: number | string;
  className: string;
};

export type TeacherAbsenceRecord = {
  date: string;
  day: string;
};

export type TeacherTodaySubstitutionRecord = {
  period: number | string;
  className: string;
  substituteName: string;
};

export type TeacherTodaySubstitutionsResponse = {
  date: string;
  displayDate: string;
  substitutions: TeacherTodaySubstitutionRecord[];
  totalCount: number;
};

export async function getTeacherTimetable(token: string): Promise<TeacherTimetableResponse> {
  return requestJson<TeacherTimetableResponse>('/api/mobile/teacher/timetable', {
    method: 'GET',
    token,
  });
}

export async function getTeacherSubstitutions(token: string): Promise<{
  substitutions: TeacherSubstitutionRecord[];
  totalCount: number;
}> {
  return requestJson('/api/mobile/teacher/substitutions', {
    method: 'GET',
    token,
  });
}

export async function getTeacherAbsences(token: string): Promise<{
  absences: TeacherAbsenceRecord[];
  totalCount: number;
}> {
  return requestJson('/api/mobile/teacher/absences', {
    method: 'GET',
    token,
  });
}

export async function getTeacherTodayAllSubstitutions(
  token: string,
  staffPassword: string,
): Promise<TeacherTodaySubstitutionsResponse> {
  return requestJson<TeacherTodaySubstitutionsResponse>('/api/mobile/teacher/today-substitutions', {
    method: 'POST',
    token,
    body: { staffPassword },
  });
}

export type AdminExportKind = 'absences' | 'substitutions';
export type AdminExportScope = 'all' | 'date-range' | 'today' | 'upcoming';
export type AdminExportFormat = 'xlsx' | 'pdf';

export async function downloadAdminExport(
  token: string,
  kind: AdminExportKind,
  scope: AdminExportScope,
  format: AdminExportFormat,
  destinationUri: string,
  dateRange?: { startDate: string; endDate: string },
): Promise<string> {
  const query = new URLSearchParams({ format });
  if (scope === 'date-range') {
    if (!dateRange) {
      throw new ApiError('Choose both the start date and end date.', undefined, 'date_range_required');
    }
    query.set('start_date', dateRange.startDate);
    query.set('end_date', dateRange.endDate);
  }

  const url = `${getApiBaseUrl()}/api/mobile/admin/exports/${kind}/${scope}?${query.toString()}`;
  let result: { uri: string; status: number };
  try {
    result = await FileSystem.downloadAsync(url, destinationUri, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: format === 'pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      },
    });
  } catch (error) {
    throw new ApiError(
      error instanceof Error
        ? `Could not download the report: ${error.message}`
        : 'Could not download the report. Check that the Alpha server is running.',
      undefined,
      'export_download_failed',
    );
  }

  if (result.status < 200 || result.status >= 300) {
    let message = `The Alpha server could not create the report (HTTP ${result.status}).`;
    let code = 'export_generation_failed';
    try {
      const raw = await FileSystem.readAsStringAsync(result.uri);
      const payload = JSON.parse(raw) as ApiErrorPayload;
      if (payload.error?.message) message = payload.error.message;
      if (payload.error?.code) code = payload.error.code;
    } catch {
      // Keep the safe status-based fallback if the server response is not JSON.
    } finally {
      await FileSystem.deleteAsync(result.uri, { idempotent: true }).catch(() => undefined);
    }
    throw new ApiError(message, result.status, code);
  }

  return result.uri;
}

