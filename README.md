# Alpha Staff Portal v1.0.0 — First Official Android Release

Introducing **Alpha Staff Portal**, the official Android application for Alpha School, CIT Nagar.

This is the first official mobile release of the Alpha Substitution Management System, bringing administrator and teacher functionality together in one application.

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

### Substitution Management
- Preserves the existing Alpha substitution eligibility and ranking mechanism.
- Detects duplicate teacher assignments during the same class period.
- Displays immediate visual conflict warnings on selection cards.
- Supports editing eligible finalized substitutions.
- Maintains existing absence and substitution relationships.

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

## 🎨 Application Identity
- **Application:** Alpha Staff Portal
- **Version:** 1.0.0
- **Platform:** Android
- **Package ID:** `com.alphaschool.staffportal`
- **School:** Alpha School, CIT Nagar

## 📲 Installation
1. Download `Alpha-Staff-Portal-v1.0.0.apk` from the release assets.
2. Open the downloaded APK on your Android device.
3. Allow installation when Android prompts you.
4. Install and sign in using your existing Alpha credentials.

An active internet connection is required to access the hosted application.

---

**Developed for Alpha School, CIT Nagar.**

*Your School. Your Schedule. Your Staff Portal.*

© 2026 SKK All Rights Reserved.
