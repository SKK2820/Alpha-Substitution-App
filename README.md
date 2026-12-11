# Alpha Staff Portal v1.1.0 — Official Android Release

Introducing **Alpha Staff Portal v1.1.0**, the official Android application for Alpha School, CIT Nagar.

This release builds upon the first official mobile version of the Alpha Substitution Management System, introducing an enhanced notification system, improved backend communication and greater reliability while preserving the existing substitution management functionality.

## 🚀 Features

### Administrator Workspace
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

### Teacher Workspace
- Personal teacher dashboard.
- View weekly timetable (Monday–Friday).
- View assigned substitutions.
- View personal absence history.
- Access today's school-wide substitution list using the shared staff password.
- Change personal login password.
- Receive notifications about relevant school and timetable updates.

### Substitution Management
- Preserves the existing Alpha substitution eligibility and ranking mechanism.
- Detects duplicate teacher assignments during the same class period.
- Displays immediate visual conflict warnings on selection cards.
- Supports editing eligible finalized substitutions.
- Maintains existing absence and substitution relationships.
- Improved reliability during absence recording, substitution preview and finalization.

### 🔔 Notification System — New in v1.1.0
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

### Reports & Exports
- Export all absence records.
- Export absences within a selected date range.
- Export today's substitutions.
- Export upcoming substitutions.
- Excel (`.xlsx`) and PDF (`.pdf`) formats.
- Official school branding, formatted tables and report headings.

## ☁️ Production Infrastructure
- Flask backend hosted on Render.
- TiDB Cloud MySQL-compatible database.
- Secure HTTPS communication.
- Role-based administrator and teacher access.
- Shared database between the web application and Android application.
- Background notification processing.
- Improved API request handling and backend reliability.

## 🎨 Application Identity
- **Application:** Alpha Staff Portal
- **Version:** 1.1.0
- **Platform:** Android
- **Package ID:** `com.alphaschool.staffportal`
- **School:** Alpha School, CIT Nagar

## 📲 Installation
1. Download `Alpha-Staff-Portal-v1.1.0.apk` from the release assets.
2. Open the downloaded APK on your Android device.
3. Allow installation when Android prompts you.
4. Install and sign in using your existing Alpha credentials.
5. Allow notification permissions to receive push notifications.

An active internet connection is required to access the hosted application and receive server-generated updates.

---

**Developed for Alpha School, CIT Nagar.**

*Your School. Your Schedule. Your Staff Portal.*

© 2026 SKK All Rights Reserved.
