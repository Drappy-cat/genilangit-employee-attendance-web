# Sesi Login 2 Peran, Portal Absensi Karyawan & Peningkatan Operasional Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Menambahkan sesi masuk 2 peran (Karyawan & Admin SDM), alur absensi mandiri 1-ketuk dengan pilihan pos jaga dan check-out wajib, filter periode/petugas pada absensi & laporan, roster mingguan 7 hari + salin jadwal anti-bentrok, serta dukungan instalasi PWA pada GENILANGIT HRIS.

**Architecture:** Seluruh status sesi disimpan di sisi klien (`localStorage` + `useSyncExternalStore` di `AuthContext`) agar tetap kompatibel 100% dengan skema 7 tabel `GENILANGIT_HRIS.accdb`, `supabase/schema.sql`, dan build statis Next.js `cacheComponents: true`. Aturan bisnis inti (verifikasi PIN 4 digit No. HP, state machine absensi ketat harian, rencana salin jadwal anti-bentrok, dan penyaringan periode/petugas) ditulis sebagai fungsi murni di `src/lib/hris-logic.ts` yang diuji terlebih dahulu lewat `node --test`.

**Tech Stack:** Next.js 16.4.6 (App Router, Turbopack), React 19.3, TypeScript 5, Tailwind CSS 4, Supabase JS, Node built-in test runner (`node --test`).

**Spec:** `docs/superpowers/specs/2026-11-27-sesi-login-absensi-design.md`

## Global Constraints
- Tetap mempertahankan kompatibilitas 1:1 skema 7 tabel `GENILANGIT_HRIS.accdb` & `supabase/schema.sql` tanpa menambah tabel kredensial/kolom database baru; pilihan pos jaga disimpan dalam field `keterangan` (`[Pos: <area>] <catatan>`).
- Zero AI slop (`antislop` R-02, R-03, R-24, R-25, R-34, R-36): tanpa karakter em-dash, kontras WCAG AA di Light & Dark mode, target sentuh minimal `min-h-[44px]`, tanpa link nav ke rute yang tidak boleh diakses peran aktif, serta catatan jujur bahwa sesi browser bukan enkripsi autentikasi server.
- Seluruh input form menggunakan ukuran teks responsif `text-base sm:text-xs` untuk mencegah auto-zoom di iOS Safari dan nyaman pada viewport mobile.
- Seluruh komponen client tetap aman terhadap Next.js `cacheComponents: true` (tidak memanggil `new Date()` atau membaca `localStorage` secara sinkron saat render SSR awal tanpa guard client).

## Review Focus
- Karyawan terdaftar dengan `no_hp` kosong atau `'-'` (kurang dari 4 digit angka) harus tetap bisa masuk dengan memilih namanya saja, sedangkan petugas yang memiliki minimal 4 digit angka pada `no_hp` ditolak bila 4 digit akhirnya salah dan petugas `Tidak Aktif` selalu ditolak (`tests/hris-logic.test.mjs`).
- Karyawan yang masih berstatus `Hadir` hari ini dengan `keluar === ''` harus dikunci ke state `checkout-required` walaupun memiliki jadwal shift ke-2 pada hari yang sama, sehingga check-out wajib dilakukan lebih dulu (`tests/hris-logic.test.mjs`).
- Karyawan yang sudah menyelesaikan 1 absensi hari ini (check-out terisi atau berstatus `Izin`/`Sakit`) dilarang membuat shift dadakan (walk-in) kedua (`mode: 'completed-today'`), tetapi otomatis mendapat `mode: 'scheduled'` jika Admin sudah menjadwalkan shift ke-2 untuk hari ini (`tests/hris-logic.test.mjs`).
- `planCopySchedules` harus melewati jadwal yang bentrok dengan data yang sudah ada di tanggal target maupun duplikat jadwal pada tanggal sumber sehingga tidak pernah memicu error constraint unik `(petugas_id, tanggal_kerja, shift_id)` (`tests/hris-logic.test.mjs`).
- Jika sesi karyawan yang tersimpan di `localStorage` merujuk pada `petugasId` yang sudah berstatus `Tidak Aktif` atau terhapus setelah impor/reset database, `AuthContext` memvalidasi ulang terhadap `db.petugas` setelah data selesai dimuat dan otomatis memutus sesi invalid (`AuthContext.tsx` & `AppShell.tsx`).

---

### Task 1: Domain Types, Pure Logic Helpers, and Unit Tests

**Files:**
- Modify: `src/types/hris.ts:1-80`
- Modify: `src/lib/hris-logic.ts:1-256`
- Modify: `tests/hris-logic.test.mjs:1-158`

**Interfaces:**
- Consumes: existing types in `src/types/hris.ts` (`Absensi`, `Jadwal`, `Petugas`, `Shift`) and `hasScheduleConflict`, `hasAttendanceForSchedule` in `src/lib/hris-logic.ts`.
- Produces:
  - `src/types/hris.ts`: `AuthRole = 'admin' | 'karyawan'`, `AuthSession = { role: 'admin' } | { role: 'karyawan'; petugasId: number }`, `EmployeeAttendanceState` union.
  - `src/lib/hris-logic.ts`: `POS_JAGA_OPTIONS`, `extractPhonePin4(phone)`, `verifyEmployeeCredentials(petugasList, petugasId, pinInput)`, `formatPosKeterangan(pos, catatan)`, `formatCurrentTimeWib(baseDate?)`, `resolveEmployeeAttendanceState(jadwalList, absensiList, petugasId, todayIso)`, `planCopySchedules(jadwalList, sourceDate, targetDate)`, `isDateInRange(dateStr, fromDate?, toDate?)`.

- [ ] **Step 1: Write the failing unit tests in `tests/hris-logic.test.mjs`**

Tambahkan 5 unit test berikut di bagian akhir `tests/hris-logic.test.mjs`:

```javascript
test('extractPhonePin4 and verifyEmployeeCredentials handle active, empty-phone, and invalid staff', () => {
  const staff = [
    { id: 1, nama: 'Budi Santoso', jk: 'Laki-laki', jabatanId: 1, hp: '0812-3456-7890', tgl: '2023-03-01', alamat: 'Magetan', status: 'Aktif' },
    { id: 2, nama: 'Siti Rahayu', jk: 'Perempuan', jabatanId: 1, hp: '-', tgl: '2023-04-15', alamat: 'Magetan', status: 'Aktif' },
    { id: 3, nama: 'Nonaktif', jk: 'Laki-laki', jabatanId: 1, hp: '0812-0000-9999', tgl: '2023-01-01', alamat: 'Magetan', status: 'Tidak Aktif' },
  ];

  assert.equal(extractPhonePin4('0812-3456-7890'), '7890');
  assert.equal(extractPhonePin4('-'), null);
  assert.equal(verifyEmployeeCredentials(staff, 1, '7890').ok, true);
  assert.equal(verifyEmployeeCredentials(staff, 1, '0000').ok, false);
  assert.equal(verifyEmployeeCredentials(staff, 2, '').ok, true);
  assert.equal(verifyEmployeeCredentials(staff, 3, '9999').ok, false);
});

test('resolveEmployeeAttendanceState prioritizes open checkout and restricts second walk-in', () => {
  const today = '2026-11-27';
  const jadwalList = [
    { id: 1, petugasId: 1, shiftId: 1, tanggal: today, ket: 'Pagi' },
    { id: 2, petugasId: 1, shiftId: 2, tanggal: today, ket: 'Siang lembur admin' },
  ];

  const openCheckoutState = resolveEmployeeAttendanceState(
    jadwalList,
    [{ id: 10, jadwalId: 1, masuk: '07:00', keluar: '', status: 'Hadir', ket: '' }],
    1,
    today
  );
  assert.equal(openCheckoutState.mode, 'checkout-required');
  assert.equal(openCheckoutState.activeAbsensi.id, 10);

  const scheduledSecondState = resolveEmployeeAttendanceState(
    jadwalList,
    [{ id: 10, jadwalId: 1, masuk: '07:00', keluar: '14:00', status: 'Hadir', ket: '' }],
    1,
    today
  );
  assert.equal(scheduledSecondState.mode, 'scheduled');
  assert.deepEqual(scheduledSecondState.availableTodayJadwals.map((j) => j.id), [2]);

  const walkInOnlyOne = resolveEmployeeAttendanceState(
    [{ id: 1, petugasId: 1, shiftId: 1, tanggal: today, ket: '' }],
    [{ id: 10, jadwalId: 1, masuk: '07:00', keluar: '14:00', status: 'Hadir', ket: '' }],
    1,
    today
  );
  assert.equal(walkInOnlyOne.mode, 'completed-today');

  const unscheduledFirstTime = resolveEmployeeAttendanceState([], [], 1, today);
  assert.equal(unscheduledFirstTime.mode, 'walk-in');
});

test('planCopySchedules copies non-conflicting rows and avoids duplicate targets', () => {
  const existing = [
    { id: 1, petugasId: 1, shiftId: 1, tanggal: '2026-11-26', ket: 'Pagi' },
    { id: 2, petugasId: 2, shiftId: 3, tanggal: '2026-11-26', ket: 'Full' },
    { id: 3, petugasId: 1, shiftId: 1, tanggal: '2026-11-27', ket: 'Sudah ada' },
  ];
  const plan = planCopySchedules(existing, '2026-11-26', '2026-11-27');
  assert.equal(plan.sourceEmpty, false);
  assert.equal(plan.skippedConflicts, 1);
  assert.equal(plan.toCreate.length, 1);
  assert.equal(plan.toCreate[0].petugasId, 2);
  assert.equal(plan.toCreate[0].tanggal, '2026-11-27');
});

test('formatPosKeterangan and isDateInRange format metadata and filter dates cleanly', () => {
  assert.equal(formatPosKeterangan('Loket Utama', 'Shift lancar'), '[Pos: Loket Utama] Shift lancar');
  assert.equal(formatPosKeterangan('Loket Utama', ''), '[Pos: Loket Utama]');
  assert.equal(formatPosKeterangan('', 'Catatan'), 'Catatan');
  assert.equal(isDateInRange('2026-11-27', '2026-11-01', '2026-11-30'), true);
  assert.equal(isDateInRange('2026-10-31', '2026-11-01', '2026-11-30'), false);
});
```

- [ ] **Step 2: Run tests to verify failure**

Run: `node --test tests/hris-logic.test.mjs`
Expected: FAIL with missing exported symbols from `../src/lib/hris-logic.ts`.

- [ ] **Step 3: Add `AuthRole`, `AuthSession`, and `EmployeeAttendanceState` types to `src/types/hris.ts`**

Append interface/union definitions preserving all existing exports cleanly.

- [ ] **Step 4: Implement pure logic functions in `src/lib/hris-logic.ts`**

Implement `POS_JAGA_OPTIONS` (`['Loket Utama', 'Gardu Pandang', 'Jalur Trekking', 'Area Parkir', 'Pos Keamanan', 'Kebersihan Area', 'Kantor Admin']`), `extractPhonePin4`, `verifyEmployeeCredentials`, `formatPosKeterangan`, `formatCurrentTimeWib`, `resolveEmployeeAttendanceState`, `planCopySchedules`, and `isDateInRange`. Use `Intl.DateTimeFormat` or UTC+7/local HH:MM safely in `formatCurrentTimeWib` (`hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Jakarta'`). Note: normalize `'.'` to `':'` in case some `id-ID` ICU builds separate HH.MM with a dot (`23.25` -> `23:25`).

- [ ] **Step 5: Run unit tests and verify all pass**

Run: `node --test tests/hris-logic.test.mjs`
Expected: PASS (11/11 tests pass, 0 failures).

- [ ] **Step 6: Commit Task 1**

```bash
git add src/types/hris.ts src/lib/hris-logic.ts tests/hris-logic.test.mjs
git commit -m "feat(logic): add auth credential, strict self-attendance state, and copy-schedule helpers"
```

---

### Task 2: AuthContext Session Provider, Check-Out Persistence & Context Actions

**Files:**
- Create: `src/context/AuthContext.tsx`
- Modify: `src/lib/repository.ts:300-440`
- Modify: `src/context/HrisContext.tsx:1-516`

**Interfaces:**
- Consumes: `AuthSession` from `@/types/hris`, `planCopySchedules`, `verifyEmployeeCredentials`, `resolveEmployeeAttendanceState`, `formatPosKeterangan`, `hasScheduleConflict`, `hasAttendanceForSchedule` from `@/lib/hris-logic`.
- Produces:
  - `src/context/AuthContext.tsx`: `ADMIN_DEFAULT_PASSCODE`, `AuthProvider`, `useAuth()` -> `{ session: AuthSession | null; isReady: boolean; loginAsEmployee(petugasId: number, pinInput: string): { ok: true } | { ok: false; error: string }; loginAsAdmin(passcode: string): { ok: true } | { ok: false; error: string }; logout(): void }`
  - `src/lib/repository.ts`: `updateAbsensiCheckoutInStore(mode: StorageMode, absensiId: number, jamKeluar: string): Promise<void>`
  - `src/context/HrisContext.tsx`: `submitSelfAttendance(input: { petugasId: number; tanggal: string; jadwalId?: number; shiftId?: number; status: AbsensiStatus; masuk: string; pos: string; catatan: string }): Promise<{ punctuality: 'Tepat Waktu' | 'Terlambat' | '-' }>`, `checkoutAbsensi(absensiId: number, jamKeluar: string): Promise<void>`, `copySchedulesFromDate(sourceDate: string, targetDate: string): Promise<{ created: number; skipped: number }>`

- [ ] **Step 1: Create `src/context/AuthContext.tsx`**

Use `useSyncExternalStore` over `localStorage` (`GENILANGIT_AUTH_SESSION_V1`) plus custom event `'genilangit-auth-change'` (matching `ThemeContext.tsx` pattern so zero SSR hydration mismatches and zero `react-hooks/set-state-in-effect` warnings). Compare `session` against `db.petugas` via `useHris()`: if `session?.role === 'karyawan'` and `!isLoading` and that `petugas` is missing or `status !== 'Aktif'`, expose effective `session = null` and clear storage safely in an effect (using `window.setTimeout` cleanup or ref check? Actually clearing inside an event or returning derived `validatedSession` from `useMemo` avoids synchronous `setState` in effects altogether!). Verify admin passcode against `process.env.NEXT_PUBLIC_ADMIN_PASSCODE || 'GENILANGIT2026'`.

- [ ] **Step 2: Add `updateAbsensiCheckoutInStore` to `src/lib/repository.ts`**

When `mode === 'supabase'`, execute `.from('absensi').update({ jam_keluar: jamKeluar || null }).eq('id', absensiId)` and `assertNoError(error)`.

- [ ] **Step 3: Add `checkoutAbsensi`, `submitSelfAttendance`, and `copySchedulesFromDate` to `src/context/HrisContext.tsx`**

- `checkoutAbsensi(absensiId, jamKeluar)`: updates store + updates `db.absensi` locally + triggers success toast (`Jam pulang tercatat pukul ${jamKeluar} WIB.`).
- `submitSelfAttendance(input)`:
  - Resolves current state via `resolveEmployeeAttendanceState(currentDb.jadwal, currentDb.absensi, input.petugasId, input.tanggal)`.
  - Throws clear Indonesian error if `mode === 'checkout-required'` or `mode === 'completed-today'`.
  - If `input.jadwalId` is provided: verifies that schedule belongs to `input.petugasId`, has no attendance yet, and inserts attendance (`insertAbsensi`).
  - Else (walk-in): requires `input.shiftId`, ensures state allows `'walk-in'`, checks if a matching jadwal already exists or calls `insertJadwal` first, then calls `insertAbsensi`, updates local state (`persistLocal`) for both jadwal (if created) and absensi, evaluates punctuality (`evaluateAttendancePunctuality`), shows informative toast, and returns `{ punctuality }`.
- `copySchedulesFromDate(sourceDate, targetDate)`:
  - Runs `planCopySchedules(dbRef.current.jadwal, sourceDate, targetDate)`.
  - If `sourceEmpty` or `toCreate.length === 0`, throws clear message or shows toast and returns counts.
  - Persists each new jadwal via `insertJadwal` sequentially (note Supabase uses generated IDs, or batch nicely in sequential loop cleanly for small daily shifts), updates `persistLocal`, and displays summary toast.

- [ ] **Step 4: Run typecheck and lint**

Run: `npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm run lint`
Expected: PASS with 0 errors.

- [ ] **Step 5: Commit Task 2**

```bash
git add src/context/AuthContext.tsx src/lib/repository.ts src/context/HrisContext.tsx
git commit -m "feat(auth): add AuthContext 2-role session and self-attendance repository actions"
```

---

### Task 3: Login Portal Gate, Role-Scoped Navigation, and Route Guard

**Files:**
- Create: `src/components/LoginGate.tsx`
- Create: `src/components/AuthRouteGuard.tsx`
- Modify: `src/components/Icons.tsx` (add `LoginIcon` and `LogoutIcon` if needed, zero generic Lucide bloat)
- Modify: `src/components/AppShell.tsx`
- Modify: `src/app/layout.tsx:23-42`

**Interfaces:**
- Consumes: `useAuth()` from `@/context/AuthContext`, `useHris()` from `@/context/HrisContext`, `useTheme()` from `@/context/ThemeContext`.
- Produces:
  - `LoginGate`: full-viewport responsive sign-in experience supporting Light & Dark mode, employee searchable selector + 4-digit HP pin + clear demo hint, and admin passcode login + theme toggle button in corner so users can toggle theme right on the login screen!
  - `AuthRouteGuard`: protects admin-only routes from `karyawan` sessions with clean access-notice + direct link to `/absensi` and "Masuk sebagai Admin SDM" action.

- [ ] **Step 1: Add `LoginIcon` / `LogoutIcon` / `ShieldCheckIcon` cleanly to `src/components/Icons.tsx`**

All SVGs marked `aria-hidden="true"`.

- [ ] **Step 2: Create `src/components/LoginGate.tsx`**

Implement responsive 2-tab portal (`Karyawan` default tab, `Admin SDM` second tab):
- Employee tab: search filter input (`text-base sm:text-xs min-h-[44px]`), scrollable radio/button picker or accessible `<select>`/`listbox` of `lookups.activePetugas` (displaying name + jabatan), conditional **4 Digit Akhir No. HP** input (`inputMode="numeric"`, `maxLength={4}`, auto-hinted as opsional/otomatis jika petugas belum punya 4 digit HP), plus transparent demo quick-pick list showing real active employees (e.g. `Budi Santoso - PIN 7890`).
- Admin tab: passcode input (`GENILANGIT2026` hint for evaluators/UAS), clear validation errors with `role="alert"`.
- On successful login as `karyawan`, navigate via `useRouter().replace('/absensi')` if currently not on `/absensi`, `/jadwal`, or `/penugasan`.
- Includes Light/Dark toggle button in header so theme preference works prior to login.

- [ ] **Step 3: Create `src/components/AuthRouteGuard.tsx`**

Wraps admin-only page content or checks current pathname inside `AppShell.tsx`! Checking inside `AppShell.tsx` cleanly (admin-only paths: `'/'`, `'/petugas'`, `'/jabatan-shift'`, `'/laporan'`, `'/panduan'`) avoids repeating wrapper imports across 5 page files AND guarantees zero flash of admin data when a `karyawan` visits `/`.

- [ ] **Step 4: Wire `AuthProvider` in `src/app/layout.tsx` and update role-scoped navigation in `src/components/AppShell.tsx`**

- Wrap `<AppShell>` inside `<AuthProvider>` (inside `<HrisProvider>` so `AuthProvider` reads `db.petugas` from `useHris()`).
- In `AppShell.tsx`:
  - If `!isReady`: render minimal accessible skeleton in current theme.
  - If `!session`: render `<LoginGate />` cleanly without sidebar/bottom nav.
  - When authenticated as `karyawan`:
    - Topbar hides `"Sync MS Access"` button (admin-only) and shows active staff badge (`Nama Karyawan`) + `min-h-[44px]` **"Keluar"** button.
    - Sidebar, Mobile Drawer, and Bottom Nav ONLY display 3 routes: **Absensi Saya** (`/absensi`), **Jadwal Saya** (`/jadwal`), **Tugas Saya** (`/penugasan`), and Mobile Bottom Nav changes cleanly from `grid-cols-5` to `grid-cols-3`!
    - Sidebar footer replaces hardcoded `"Admin SDM"` / `"Reset"` with current employee identity + `"Keluar Sesi"`.
    - Rendering on admin routes renders `<AuthRouteGuard />` cleanly instead of `{children}`.

- [ ] **Step 5: Run typecheck and lint**

Run: `npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm run lint`
Expected: PASS with 0 errors.

- [ ] **Step 6: Commit Task 3**

```bash
git add src/components/Icons.tsx src/components/LoginGate.tsx src/components/AuthRouteGuard.tsx src/components/AppShell.tsx src/app/layout.tsx
git commit -m "feat(auth): implement LoginGate, role-scoped AppShell navigation, and route guard"
```

---

### Task 4: Employee Self-Attendance Portal & Period/Staff Filters (`/absensi` and `/laporan`)

**Files:**
- Create: `src/components/EmployeeAttendancePanel.tsx`
- Modify: `src/app/absensi/page.tsx:1-288`
- Modify: `src/app/laporan/page.tsx:1-425`

**Interfaces:**
- Consumes: `useAuth()`, `useHris()`, `resolveEmployeeAttendanceState`, `POS_JAGA_OPTIONS`, `formatCurrentTimeWib`, `isDateInRange` from `@/lib/hris-logic`, `AttendanceStatusBadge`, `PunctualityText` from `@/components/StatusBadges`.
- Produces: Dedicated mobile-friendly self-attendance card flow + shared filter controls (`fromDate`, `toDate`, `selectedPetugasId`) used cleanly in both `/absensi` and `/laporan`.

- [ ] **Step 1: Create `src/components/EmployeeAttendancePanel.tsx`**

Render for logged-in `karyawan`:
- Top Identity & Quick Schedule Summary Card: Staff initials + name + jabatan, `todayIso`, next shift (`tomorrow` schedule summary from `db.jadwal`), active task count (`db.penugasan`), and quick link to `/jadwal` & `/penugasan`.
- Strict Daily Action Card driven by `resolveEmployeeAttendanceState`:
  - `checkout-required`: Highlights current shift & clock-in time (`absensi.masuk`), button **"Catat Jam Pulang Sekarang (WIB)"** + optional manual `time` override input (`text-base sm:text-xs min-h-[44px]`).
  - `scheduled`: Allows selecting one of `availableTodayJadwals`, choosing status (`Hadir` / `Izin` / `Sakit`), 1-tap **"Hadir Jam Sekarang"** default time prefilled via `formatCurrentTimeWib()` (hydrated safely inside `useEffect` / click handler so zero SSR mismatch), choosing **Area Pos Jaga** (`POS_JAGA_OPTIONS`), and submitting.
  - `walk-in`: Shows shift selector (`db.shift`), status (`Hadir` / `Izin` / `Sakit`), Pos Jaga selector, and optional note, automatically creating today's schedule + attendance in one tap.
  - `completed-today`: Displays clear summary of today's completed attendance & strict rule note ("Anda sudah mencatat kehadiran hari ini. Shift kedua hanya dapat dicatat bila dijadwalkan oleh Admin SDM.").

- [ ] **Step 2: Update `src/app/absensi/page.tsx`**

- When `session?.role === 'karyawan'`:
  - Show `<EmployeeAttendancePanel petugas={loggedInPetugas} />`.
  - Scope KPI stats & Attendance History strictly to `petugasId === session.petugasId`! Hide admin-only bulk unverified-all-staff alert & `"Ekspor CSV"` / `"Catat Absensi (Admin Modal)"` header buttons.
- When `session?.role === 'admin'`:
  - Keep existing KPIs + Past Schedule Verification Alert + Add **Filter Periode & Petugas** bar (`Dari Tanggal`, `Sampai Tanggal`, `Filter Bulan Ini`, `Pilih Petugas`, `Reset Filter`) using `isDateInRange` so history cards/table filter cleanly.

- [ ] **Step 3: Add Period & Staff Filters to `src/app/laporan/page.tsx`**

- Add filter toolbar (`no-print`): `Dari Tanggal`, `Sampai Tanggal`, quick **"Bulan Ini"** / **"Reset"** buttons, and **Filter Petugas** (`Semua Petugas` or specific employee).
- Apply `isDateInRange` + `selectedPetugasId` cleanly to filtered rows for `jadwal`, `absensi`, `penugasan` (and `petugasId` for `petugas`), and print active filter label (`Periode: ...`) inside the official kop surat `#print-area`.

- [ ] **Step 4: Run typecheck and lint**

Run: `npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm run lint`
Expected: PASS with 0 errors.

- [ ] **Step 5: Commit Task 4**

```bash
git add src/components/EmployeeAttendancePanel.tsx src/app/absensi/page.tsx src/app/laporan/page.tsx
git commit -m "feat(absensi): add employee self-attendance panel and period/staff filters for absensi and laporan"
```

---

### Task 5: Weekly Roster, Copy Schedules & Employee Role Scoping on `/jadwal` and `/penugasan`

**Files:**
- Modify: `src/app/jadwal/page.tsx:1-245`
- Modify: `src/app/penugasan/page.tsx:1-193`

**Interfaces:**
- Consumes: `useAuth()`, `useHris()`, `getRelativeDateStr`, `planCopySchedules`, `AttendanceStatusBadge`, `PriorityBadge`, `AssignmentStatusBadge`.

- [ ] **Step 1: Add Weekly 7-Day Roster & Copy Schedules in `src/app/jadwal/page.tsx`**

- Role adaptation:
  - When `session?.role === 'karyawan'`, filter `db.jadwal` strictly to `j.petugasId === session.petugasId`, hide `"Buat Jadwal"`, `"Ekspor CSV"`, `"Salin Jadwal"`, and delete trash action. Keep 1-tap **"Catat Absen"** linking or opening `/absensi` (`<Link href="/absensi">` when karyawan so it follows the employee self-attendance flow cleanly!).
  - When `session?.role === 'admin'`, show mode toggle `Daftar Jadwal` | `Roster 7 Hari` + collapsible/inline **Salin Jadwal** panel (`Salin dari tanggal [yesterday]` -> `ke tanggal [today]` with 1-tap copy button displaying summary of created/skipped conflicts).
- `Roster 7 Hari` view:
  - Displays 7 consecutive days starting from chosen week start (default `todayIso` or start of week), organized cleanly as a 7-column schedule grid on desktop (`lg:grid-cols-7`) and crisp day-by-day stacked cards on mobile/tablet (`< lg`), showing employee name, shift badge, and attendance status chip.

- [ ] **Step 2: Scope `src/app/penugasan/page.tsx` for Employees**

- When `session?.role === 'karyawan'`:
  - Page title adapts cleanly to `"Tugas Lapangan Saya"`, hides admin `"Beri Penugasan Baru"` modal button, and filters `db.penugasan` to `p.petugasId === session.petugasId` while preserving status filter chips and **"Mulai" / "Selesaikan"** progress buttons!

- [ ] **Step 3: Run typecheck and lint**

Run: `npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm run lint`
Expected: PASS with 0 errors.

- [ ] **Step 4: Commit Task 5**

```bash
git add src/app/jadwal/page.tsx src/app/penugasan/page.tsx
git commit -m "feat(jadwal): add 7-day weekly roster, copy schedule tool, and employee task/schedule scoping"
```

---

### Task 6: PWA Manifest, Pine Emblem App Icons & Final Production Verification

**Files:**
- Create: `src/app/manifest.ts`
- Create: `src/app/icon.tsx`
- Create: `src/app/apple-icon.tsx`
- Modify: `src/app/layout.tsx:15-20`

**Interfaces:**
- Follows Next.js 16 `MetadataRoute.Manifest`, `generateImageMetadata`, and `ImageResponse` conventions verified in `node_modules/next/dist/docs`.

- [ ] **Step 1: Create `src/app/manifest.ts`, `src/app/icon.tsx`, and `src/app/apple-icon.tsx`**

- `manifest.ts`: exports `default function manifest(): MetadataRoute.Manifest` with `name: 'GENILANGIT HRIS'`, `short_name: 'Genilangit HRIS'`, `start_url: '/'`, `display: 'standalone'`, `background_color: '#f4f6f4'`, `theme_color: '#0F381E'`, pointing `icons` to `'/icon/192'` (`192x192`, `image/png`) and `'/icon/512'` (`512x512`, `image/png`).
- `icon.tsx`: exports `generateImageMetadata()` for `'192'` (`192x192`) and `'512'` (`512x512`), rendering `#0F381E` rounded tile with crisp white pine mark SVG from `GenilangitPineMark` via `ImageResponse` (`next/og`).
- `apple-icon.tsx`: exports `size = { width: 180, height: 180 }`, `contentType = 'image/png'`, rendering matching `#0F381E` pine icon for iOS Home Screen.
- Update `metadata` in `src/app/layout.tsx` with `appleWebApp: { capable: true, title: 'Genilangit HRIS', statusBarStyle: 'default' }`.

- [ ] **Step 2: Run full local verification suite**

Run:
```powershell
Set-Location "E:\Codingan BARU\PEMBUATAN APLIKASI GENILANGIT HRIS MENGGUNAKAN MICROSOFT ACCESS\genilangit-hris-web"
node --test tests/hris-logic.test.mjs
npx tsc --noEmit
npm run lint
npm run build
```
Plus em-dash scan across `src/`: `0` hits required.

- [ ] **Step 3: Commit and deploy to Vercel production**

Run:
```powershell
git add src/ tests/ docs/
git commit -m "feat(pwa): add web app manifest, app icons, and final session portal verification"
vercel --prod --yes
vercel curl / -- --head
vercel curl /manifest.webmanifest -- --head
```
Expected: `HTTP/1.1 200 OK` on `/` and `/manifest.webmanifest`.
