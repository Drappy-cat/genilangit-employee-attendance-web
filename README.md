# Genilangit Employee Attendance Web

Web-based employee attendance, shift scheduling, and HR operations portal for **Wisata Alam Genilangit** (Poncol, Magetan, East Java). Built with Next.js (App Router), TypeScript, and Tailwind CSS, with optional Supabase PostgreSQL storage and bidirectional sync to a local Microsoft Access database (`GENILANGIT_HRIS.accdb`).

## Overview

The application supports two browser session roles on top of a shared 7-table schema:

- **Employee (`Karyawan`)**: Self-service check-in and check-out on `/absensi` (with post assignment and notes), read-only view of personal shifts on `/jadwal`, and assigned field task updates on `/penugasan`. Default verification uses the employee's name and the last 4 digits of their phone number.
- **HR Admin (`Admin SDM`)**: Full access to executive KPIs and Chart.js breakdowns on `/`, staff directory (`/petugas`), role and shift setup (`/jabatan-shift`), 7-day weekly roster and conflict-checked schedule copying (`/jadwal`), late-arrival verification (`/absensi`), task distribution (`/penugasan`), printable reports (`/laporan`), and database sync tools (`/panduan`).

Additional UI features include dark/light theme switching, responsive mobile navigation, PWA manifest and icons (`src/app/manifest.ts`), and a rotating 2024-2026 Genilangit scenic background with pause and reduced-motion controls on the login and attendance screens.

## Tech Stack

- **Framework**: Next.js 16 (App Router, Turbopack), React 19, TypeScript
- **Styling**: Tailwind CSS 4
- **Charts**: Chart.js 4
- **Database**: Browser `LocalStorage` (default offline simulation mode) or Supabase PostgreSQL (`@supabase/supabase-js`)
- **Desktop Bridge**: Windows PowerShell script (`scripts/sync_access.ps1`) via ACE OLEDB for `GENILANGIT_HRIS.accdb`

## Project Structure

- `src/app/` - App Router pages (`/`, `/absensi`, `/jadwal`, `/penugasan`, `/petugas`, `/jabatan-shift`, `/laporan`, `/panduan`) and PWA metadata
- `src/components/` - UI components including `LoginGate`, `EmployeeAttendancePanel`, `AppShell`, `ScenicBackdrop`, and modal/table views
- `src/context/` - Session (`AuthContext`), data state (`HrisContext`), and theme (`ThemeContext`) providers
- `src/lib/` - Business logic (`hris-logic.ts`), data repository (`repository.ts`), Supabase client, and scenic photo metadata
- `public/images/genilangit/` - Landscape photography of Wisata Alam Genilangit (2024-2026)
- `supabase/` - PostgreSQL `schema.sql` and sample `seed.sql` mirroring the 7 Access tables (`jabatan`, `shift`, `petugas`, `tugas`, `jadwal`, `absensi`, `penugasan`)
- `scripts/sync_access.ps1` - PowerShell utility to export, import, or push Access records to Supabase
- `tests/` - Unit tests run with `node --test`

## Getting Started

Install dependencies and start the development server inside `genilangit-hris-web`:

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. Without Supabase environment variables, the app runs locally in browser storage pre-populated with sample staff and shift data.

### Default Simulation Credentials

- **Employee role**: Select any active staff member and enter the last 4 digits of their listed phone number (no PIN is required if the phone number field is empty).
- **Admin SDM role**: Default passcode `GENILANGIT2026` (intended for local simulation; change before production use).

## Supabase Setup

1. Create a project on [Supabase](https://supabase.com).
2. Run `supabase/schema.sql`, then run `supabase/seed.sql` in the Supabase SQL Editor.
3. Copy `.env.example` to `.env.local` and set your credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

When deploying to Vercel, set the root directory to `genilangit-hris-web` and add those same environment variables in project settings.

## Verification

Run unit tests, type checking, linting, and production build:

```bash
node --test tests/hris-logic.test.mjs
npx tsc --noEmit
npm run lint
npm run build
```

## Microsoft Access Sync (Windows)

The PowerShell script in `scripts/sync_access.ps1` bridges a local `.accdb` file with JSON snapshots or Supabase (requires the Microsoft Access Database Engine OLEDB provider on Windows):

```powershell
# Export all 7 Access tables to JSON
.\scripts\sync_access.ps1 -Action ExportJson

# Push Access data directly to Supabase
.\scripts\sync_access.ps1 -Action PushToSupabase -SupabaseUrl "https://your-project.supabase.co" -SupabaseKey "YOUR_ANON_KEY"

# Import an exported web JSON snapshot back into Access
.\scripts\sync_access.ps1 -Action ImportJsonToAccess
```
