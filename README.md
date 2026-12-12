# Alpha Staff Portal v1.1.0 — Official Android Release

**The Official Staff Management Application for Alpha School, CIT Nagar**

Alpha Staff Portal is the official Android application for the Alpha Substitution Management System. It provides administrators and teachers with a centralized platform to manage teacher information, timetables, absences, substitution assignments, notifications and reports.

Version **1.1.0** builds upon the first official mobile release with an enhanced notification system, improved backend communication, optimized database operations, automated maintenance and greater reliability, while preserving Alpha's existing substitution eligibility, ranking and assignment mechanisms.

---

## 🚀 Features

### 1. Administrator Workspace

- Dashboard with live school-wide statistics.
- Add, view, edit and delete teacher records.
- Manage teacher timetables.
- Record teacher absences.
- View and manage absence records.
- View and edit finalized substitutions where permitted.
- Generate ranked substitution suggestions.
- Preview and finalize substitution assignments.
- Live teacher-allocation conflict warnings.
- Manage administrator and staff login passwords.
- Export absence and substitution reports in Excel and PDF formats.

### 2. Teacher Workspace

- Personal teacher dashboard.
- View weekly timetable (Monday–Friday).
- View assigned substitutions.
- View personal absence history.
- Access today's school-wide substitution list using the shared staff password.
- Change personal login password.
- Receive notifications about relevant school and timetable updates.

### 3. Substitution Management

- Preserves Alpha's existing substitution eligibility and ranking mechanism.
- Detects duplicate teacher assignments during the same class period.
- Displays immediate visual conflict warnings on selection cards.
- Supports editing eligible finalized substitutions.
- Maintains existing absence and substitution relationships.
- Improved reliability during absence recording, substitution preview and finalization.

**Core substitution logic remains unchanged.** The existing eligibility, candidate evaluation, ranking, clash detection and finalization behaviour are preserved.

### 4. 🔔 Notification System — New in v1.1.0

- Dedicated in-app notification centre.
- Push notifications through Android.
- Notifications when teacher absences are recorded or deleted.
- Notifications when substitution assignments are finalized.
- Alerts when substitute teachers are reassigned.
- Notifications for relevant teacher timetable and class-capability changes.
- New teacher account creation notifications.
- Security notifications for password changes.
- Administrator activity alerts.
- All, Unread and Read notification filters.
- Mark individual notifications as read.
- Mark all notifications as read.
- Notification history and unread count.
- Navigate to relevant application screens by tapping supported notifications.

### 5. Reports & Exports

- Export all absence records.
- Export absences within a selected date range.
- Export today's substitutions.
- Export upcoming substitutions.
- Excel (`.xlsx`) and PDF (`.pdf`) formats.
- Official school branding, formatted tables and report headings.

---

## ⚙️ Backend Improvements & Maintenance

Version 1.1.0 includes backend infrastructure improvements intended to improve request handling, database efficiency and long-term reliability.

### Database Connection Pooling

- Introduced bounded MySQL connection pooling.
- Reuses database connections instead of repeatedly creating new connections.
- Tracks connection checkouts, returns and failures.
- Reduces unnecessary database connection overhead.

### Performance Monitoring

Introduced backend performance monitoring to measure:

- Total API request duration.
- Database connection acquisition time.
- SQL execution and fetch time.
- SQL query counts.
- Transaction commits and rollbacks.
- Database connection pool activity.
- Slow requests and response sizes.

Performance information is recorded in backend logs using structured `[ALPHA_PERF]` entries, allowing database and API bottlenecks to be investigated.

### Automated Session Cleanup

- Automatically removes expired mobile API sessions.
- Uses the existing `expires_at` database index.
- Ensures expired session records do not accumulate indefinitely.
- Does not alter the existing authentication or session-expiry rules.

### Automated Substitution Draft Cleanup

- Removes expired mobile substitution drafts.
- Cleans up abandoned suggestion and preview workflows.
- Handles drafts left behind after failed or abandoned finalization attempts.
- Protects recently running finalization operations using a 60-minute safeguard.
- Preserves the existing successful-finalization and retry mechanisms.

### Date-Range Export Optimization

- Moves absence date-range filtering from Python into SQL.
- Uses an indexed `absences.date` column.
- Adds the `idx_absences_date` database index.
- Uses inclusive SQL date-range filtering.
- Avoids fetching the entire absence history when only a selected date range is required.
- Preserves the existing all-absences export workflow.

### Scheduled Maintenance

- A protected internal maintenance endpoint performs expired-session and expired-draft cleanup.
- External scheduling through cron-job.org invokes the endpoint periodically.
- Requests are authenticated using a dedicated secret stored in Render environment variables.
- Cleanup execution time and deleted-record counts are returned for monitoring.
- Scheduled inbound requests also help prevent Render Free instances from entering their inactivity sleep state.

---

## 🎨 Application Identity

| Property | Details |
|---|---|
| Application | Alpha Staff Portal |
| Version | 1.1.0 |
| Platform | Android |
| Package ID | `com.alphaschool.staffportal` |
| School | Alpha School, CIT Nagar |
| Backend | Flask / Python |
| Mobile Framework | React Native / Expo |
| Database | TiDB Cloud |
| Hosting | Render |
| Push Notifications | Firebase Cloud Messaging |

---

## 📲 Installation

1. Download `Alpha-Staff-Portal-v1.1.0.apk` from the release assets.
2. Open the downloaded APK on your Android device.
3. Allow installation when Android prompts you.
4. Install and sign in using your existing Alpha credentials.
5. Allow notification permissions to receive push notifications.

An active internet connection is required to access the hosted application and receive server-generated updates.

---

## 🚀 Future Development

Potential future improvements include:

- Shared rate limiting across backend workers.
- Further API performance optimization.
- Expanded notification management, including teacher-controlled notification clearing.
- Additional administrative reporting and analytics.
- Further production monitoring and reliability improvements.

---

**Developed for Alpha School, CIT Nagar.**

*Your School. Your Schedule. Your Staff Portal.*

© 2026 SKK All Rights Reserved.
