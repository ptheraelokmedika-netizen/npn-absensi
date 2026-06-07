"use client";

import { ChangeEvent, useEffect, useMemo, useState } from "react";
import { AttendanceRecord, CompanySettings, Employee, EmployeePayrollRow, HolidayType, MonthlyPayroll, PayrollInput, Payslip, PositionCategory } from "./npn-types";
import {
  buildPayslip,
  buildMonthlyPayroll,
  calculatePayroll,
  calculationToRow,
  currency,
  defaultCompany,
  defaultWorkday,
  formatDate,
  formatTime,
  generateEmployeeId,
  isExpectedWorkday,
  isHoliday,
  isOverride,
  loadAll,
  monthDays,
  monthKey,
  saveAll,
  seedEmployees,
  todayKey,
  uid,
} from "./npn-storage";

type AppData = ReturnType<typeof loadAll>;
type View = "attendance" | "history" | "staff" | "calendar" | "payroll" | "payslips" | "reports" | "company";
type Toast = { text: string; tone: "success" | "warning" };
type AttendanceMode = "scan" | "manual";

const ADMIN_PIN = "0987";
const protectedViews: View[] = ["history", "staff", "calendar", "payroll", "payslips", "reports", "company"];

const views: { key: View; label: string; helper: string }[] = [
  { key: "attendance", label: "Absensi", helper: "Clock in dan clock out harian" },
  { key: "history", label: "Riwayat", helper: "Filter dan catatan koreksi" },
  { key: "staff", label: "Data Staff", helper: "Data staff dan payroll" },
  { key: "calendar", label: "Kalender Kerja", helper: "Hari kerja, libur, override" },
  { key: "payroll", label: "Payroll", helper: "Hitung gaji bulanan" },
  { key: "payslips", label: "Slip Gaji", helper: "Simpan dan cetak slip" },
  { key: "reports", label: "Laporan", helper: "Laporan absensi dan gaji" },
  { key: "company", label: "Perusahaan", helper: "Profil perusahaan" },
];

const dayLabels = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const holidayTypes: HolidayType[] = ["Tanggal Merah", "Libur Perusahaan", "Cuti Bersama", "Special Off"];

const emptyClockOut = {
  overtime: { hasOvertime: false, overtimeMinutes: 0, overtimeNote: "" },
  delivery: { hasDelivery: false, items: "", destination: "", note: "" },
};

export default function Home() {
  const [mounted, setMounted] = useState(false);
  const [data, setData] = useState<AppData>(() => loadAll());
  const [view, setView] = useState<View>("attendance");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [now, setNow] = useState(new Date());
  const [selectedEmployeeId, setSelectedEmployeeId] = useState("");
  const [toast, setToast] = useState<Toast | null>(null);
  const [clockOutEmployeeId, setClockOutEmployeeId] = useState("");
  const [clockOutForm, setClockOutForm] = useState(emptyClockOut);
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [pendingAdminView, setPendingAdminView] = useState<View | null>(null);
  const [adminPin, setAdminPin] = useState("");
  const [adminError, setAdminError] = useState("");
  const [databaseMode, setDatabaseMode] = useState(false);
  const [syncError, setSyncError] = useState("");

  useEffect(() => {
    const loaded = loadAll();
    setData(loaded);
    setSelectedEmployeeId(loaded.employees.find((employee) => employee.status === "Aktif")?.id || loaded.employees[0]?.id || "");
    setAdminUnlocked(window.sessionStorage.getItem("npn_admin_unlocked") === "true");
    fetch("/api/bootstrap")
      .then(async (response) => {
        if (!response.ok) throw new Error("Database unavailable");
        return response.json();
      })
      .then((payload) => {
        if (payload.data) {
          setData(payload.data);
          setSelectedEmployeeId(payload.data.employees.find((employee: Employee) => employee.status === "Aktif")?.id || payload.data.employees[0]?.id || "");
          setDatabaseMode(true);
          setSyncError("");
        }
      })
      .catch(() => {
        setDatabaseMode(false);
        setSyncError("Mode localStorage aktif karena database tidak tersedia.");
      })
      .finally(() => setMounted(true));
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    if (!databaseMode) {
      saveAll(data);
      return;
    }
    const timer = window.setTimeout(() => {
      fetch("/api/sync", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) }).catch(() => setSyncError("Gagal sinkron ke database. Data lokal tetap tersimpan sebagai fallback."));
    }, 500);
    return () => window.clearTimeout(timer);
  }, [data, mounted, databaseMode]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const dateKey = todayKey(now);
  const activeEmployees = data.employees.filter((employee) => employee.status === "Aktif");
  const selectedEmployee = data.employees.find((employee) => employee.id === selectedEmployeeId);
  const todayRecords = data.records.filter((record) => record.dateKey === dateKey);
  const currentRecord = data.records.find((record) => record.employeeId === selectedEmployeeId && record.dateKey === dateKey);
  const activeMeta = views.find((item) => item.key === view) || views[0];

  const patchData = (updater: (current: AppData) => AppData) => setData((current) => updater(current));
  const notify = (text: string, tone: Toast["tone"] = "success") => setToast({ text, tone });
  const goToView = (next: View) => {
    if (protectedViews.includes(next) && !adminUnlocked) {
      setPendingAdminView(next);
      setAdminPin("");
      setAdminError("");
      return;
    }
    setView(next);
    setSidebarOpen(false);
  };
  const unlockAdmin = () => {
    if (adminPin !== ADMIN_PIN) {
      setAdminError("PIN admin salah.");
      return;
    }
    window.sessionStorage.setItem("npn_admin_unlocked", "true");
    setAdminUnlocked(true);
    setView(pendingAdminView || "history");
    setPendingAdminView(null);
    setSidebarOpen(false);
    setAdminPin("");
    notify("Akses admin terbuka untuk sesi ini.");
  };
  const logoutAdmin = () => {
    window.sessionStorage.removeItem("npn_admin_unlocked");
    setAdminUnlocked(false);
    setView("attendance");
    notify("Admin logout.");
  };

  const clockIn = async () => {
    if (!selectedEmployee) return notify("Pilih karyawan terlebih dahulu.", "warning");
    if (currentRecord) return notify("Karyawan sudah clock in hari ini.", "warning");
    const expected = isExpectedWorkday(dateKey, data.workday);
    const holidayAttendance = !expected || isHoliday(dateKey, data.workday);
    const iso = new Date().toISOString();
    const record: AttendanceRecord = {
      id: uid("att"),
      employeeId: selectedEmployee.id,
      dateKey,
      clockInAt: iso,
      clockOutAt: null,
      status: holidayAttendance ? "Masuk Hari Libur" : "Sedang Masuk",
      overtime: { hasOvertime: false, overtimeMinutes: 0, overtimeNote: "" },
      delivery: { hasDelivery: false, items: [], destination: "", note: "" },
      isHolidayAttendance: holidayAttendance,
      isExpectedWorkday: expected,
      correctionNote: "",
      overtimeApproved: false,
      overtimePaymentType: null,
      overtimeRate: 0,
      overtimeAmount: 0,
      overtimeApprovalNote: "",
      overtimeApprovedAt: null,
      createdAt: iso,
      updatedAt: iso,
    };
    if (databaseMode) {
      try {
        const response = await fetch("/api/attendance", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(record) });
        if (!response.ok) throw new Error((await response.json()).error || "Gagal simpan absensi.");
        const saved = await response.json();
        patchData((current) => ({ ...current, records: [saved, ...current.records] }));
        notify("Clock in tersimpan memakai waktu server.");
        return;
      } catch (error) {
        notify(error instanceof Error ? error.message : "Gagal simpan absensi.", "warning");
        return;
      }
    }
    patchData((current) => ({ ...current, records: [record, ...current.records] }));
    notify("Clock in tersimpan memakai waktu perangkat saat ini.");
  };

  const openClockOut = () => {
    if (!selectedEmployee) return notify("Pilih karyawan terlebih dahulu.", "warning");
    if (!currentRecord) return notify("Clock out tidak bisa sebelum clock in.", "warning");
    if (currentRecord.clockOutAt) return notify("Karyawan sudah clock out hari ini.", "warning");
    setClockOutEmployeeId(selectedEmployee.id);
    setClockOutForm(emptyClockOut);
  };

  const submitClockOut = async () => {
    if (!clockOutEmployeeId) return;
    const record = data.records.find((item) => item.employeeId === clockOutEmployeeId && item.dateKey === dateKey);
    if (!record || record.clockOutAt) return notify("Data clock out tidak valid.", "warning");
    if (clockOutForm.overtime.hasOvertime && clockOutForm.overtime.overtimeMinutes <= 0) return notify("Menit lembur wajib diisi.", "warning");
    if (clockOutForm.delivery.hasDelivery && !clockOutForm.delivery.destination.trim()) return notify("Tujuan delivery wajib diisi.", "warning");
    const iso = new Date().toISOString();
    if (databaseMode) {
      try {
        const payload = {
          ...record,
          clockOutAt: iso,
          status: record.isHolidayAttendance ? "Masuk Hari Libur" : "Selesai",
          overtime: clockOutForm.overtime,
          delivery: {
            hasDelivery: clockOutForm.delivery.hasDelivery,
            destination: clockOutForm.delivery.destination,
            note: clockOutForm.delivery.note,
            items: clockOutForm.delivery.items.split(",").map((entry) => entry.trim()).filter(Boolean),
          },
        };
        const response = await fetch("/api/attendance", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
        if (!response.ok) throw new Error((await response.json()).error || "Gagal simpan pulang.");
        const saved = await response.json();
        patchData((current) => ({ ...current, records: current.records.map((item) => item.id === saved.id ? saved : item) }));
        setClockOutEmployeeId("");
        notify("Clock out tersimpan memakai waktu server.");
        return;
      } catch (error) {
        notify(error instanceof Error ? error.message : "Gagal simpan pulang.", "warning");
        return;
      }
    }
    patchData((current) => ({
      ...current,
      records: current.records.map((item) =>
        item.id === record.id
          ? {
              ...item,
              clockOutAt: iso,
              status: item.isHolidayAttendance ? "Masuk Hari Libur" : "Selesai",
              overtime: clockOutForm.overtime,
              delivery: {
                hasDelivery: clockOutForm.delivery.hasDelivery,
                destination: clockOutForm.delivery.destination,
                note: clockOutForm.delivery.note,
                items: clockOutForm.delivery.items.split(",").map((entry) => entry.trim()).filter(Boolean),
              },
              updatedAt: iso,
            }
          : item,
      ),
    }));
    setClockOutEmployeeId("");
    notify("Clock out tersimpan. Timestamp asli dikunci.");
  };

  if (!mounted) return <main className="loading-screen">Menyiapkan NPN Attendance Payroll...</main>;

  return (
    <main className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <Brand company={data.company} />
        <nav className="nav-list">
          {views.map((item) => (
            <button key={item.key} className={`nav-item ${view === item.key ? "nav-active" : ""}`} onClick={() => goToView(item.key)}>
              <span>{item.label}</span>
              <small>{item.helper}</small>
            </button>
          ))}
        </nav>
        {adminUnlocked ? <button className="admin-logout" onClick={logoutAdmin}>Logout Admin</button> : null}
      </aside>

      {sidebarOpen ? <button className="overlay" onClick={() => setSidebarOpen(false)} aria-label="Tutup menu" /> : null}

      <section className="content">
        <header className="page-header no-print">
          <button className="menu-button" onClick={() => setSidebarOpen(true)}>Menu</button>
          <div>
            <p className="section-label">{activeMeta.helper}</p>
            <h1>{activeMeta.label}</h1>
            <span>{data.company.companyName}</span>
          </div>
          <div className="company-chip"><Logo company={data.company} /><b>{data.company.outletName || "NPN"}</b></div>
        </header>

        {toast ? <div className={`toast ${toast.tone}`}>{toast.text}</div> : null}
        {syncError ? <div className="sync-note no-print">{syncError}</div> : null}

        <div className="main-inner">
          {view === "attendance" && (
            <AttendanceDashboard
              data={data}
              now={now}
              selectedEmployeeId={selectedEmployeeId}
              setSelectedEmployeeId={setSelectedEmployeeId}
              clockIn={clockIn}
              clockOut={openClockOut}
              currentRecord={currentRecord}
              todayRecords={todayRecords}
              activeEmployees={activeEmployees}
            />
          )}
          {view === "history" && <HistoryPage data={data} setData={setData} />}
          {view === "staff" && <StaffPage data={data} setData={setData} notify={notify} />}
          {view === "calendar" && <CalendarPage data={data} setData={setData} notify={notify} />}
          {view === "company" && <CompanyPage data={data} setData={setData} notify={notify} />}
          {view === "payroll" && <PayrollPage data={data} setData={setData} notify={notify} />}
          {view === "payslips" && <PayslipPage data={data} setData={setData} notify={notify} />}
          {view === "reports" && <ReportsPage data={data} />}
        </div>
      </section>

      {clockOutEmployeeId ? (
        <Modal title="Konfirmasi Clock Out" onClose={() => setClockOutEmployeeId("")}>
          <div className="form-grid">
            <Toggle label="Ada lembur?" value={clockOutForm.overtime.hasOvertime} onChange={(checked) => setClockOutForm({ ...clockOutForm, overtime: { ...clockOutForm.overtime, hasOvertime: checked } })} />
            {clockOutForm.overtime.hasOvertime ? (
              <>
                <Field label="Menit lembur" type="number" value={clockOutForm.overtime.overtimeMinutes} onChange={(value) => setClockOutForm({ ...clockOutForm, overtime: { ...clockOutForm.overtime, overtimeMinutes: Number(value) } })} />
                <Field label="Catatan lembur" value={clockOutForm.overtime.overtimeNote} onChange={(value) => setClockOutForm({ ...clockOutForm, overtime: { ...clockOutForm.overtime, overtimeNote: value } })} />
              </>
            ) : null}
            <Toggle label="Ada delivery items?" value={clockOutForm.delivery.hasDelivery} onChange={(checked) => setClockOutForm({ ...clockOutForm, delivery: { ...clockOutForm.delivery, hasDelivery: checked } })} />
            {clockOutForm.delivery.hasDelivery ? (
              <>
                <Field label="Delivery items (pisahkan koma)" value={clockOutForm.delivery.items} onChange={(value) => setClockOutForm({ ...clockOutForm, delivery: { ...clockOutForm.delivery, items: value } })} />
                <Field label="Dikirim ke mana?" value={clockOutForm.delivery.destination} onChange={(value) => setClockOutForm({ ...clockOutForm, delivery: { ...clockOutForm.delivery, destination: value } })} />
                <TextArea label="Catatan delivery" value={clockOutForm.delivery.note} onChange={(value) => setClockOutForm({ ...clockOutForm, delivery: { ...clockOutForm.delivery, note: value } })} />
              </>
            ) : null}
          </div>
          <div className="modal-actions">
            <Button variant="ghost" onClick={() => setClockOutEmployeeId("")}>Batal</Button>
            <Button onClick={submitClockOut}>Simpan Clock Out</Button>
          </div>
        </Modal>
      ) : null}
      {pendingAdminView ? (
        <Modal title="Akses Admin" onClose={() => setPendingAdminView(null)}>
          <div className="form-grid single">
            <label className="field">
              <span>PIN Admin</span>
              <input type="password" value={adminPin} onChange={(event) => setAdminPin(event.target.value)} onKeyDown={(event) => event.key === "Enter" && unlockAdmin()} autoFocus />
            </label>
            {adminError ? <p className="form-error">{adminError}</p> : null}
          </div>
          <div className="modal-actions">
            <Button variant="ghost" onClick={() => setPendingAdminView(null)}>Batal</Button>
            <Button onClick={unlockAdmin}>Masuk Admin</Button>
          </div>
        </Modal>
      ) : null}
    </main>
  );
}

function AttendanceDashboard(props: {
  data: AppData;
  now: Date;
  selectedEmployeeId: string;
  setSelectedEmployeeId: (id: string) => void;
  clockIn: () => void;
  clockOut: () => void;
  currentRecord?: AttendanceRecord;
  todayRecords: AttendanceRecord[];
  activeEmployees: Employee[];
}) {
  const { data, now, selectedEmployeeId, setSelectedEmployeeId, clockIn, clockOut, currentRecord, todayRecords, activeEmployees } = props;
  const [mode, setMode] = useState<AttendanceMode>("scan");
  const [scanEmployeeId, setScanEmployeeId] = useState(selectedEmployeeId);
  const [scanCode, setScanCode] = useState("");
  const [scanResultId, setScanResultId] = useState("");
  const selected = data.employees.find((employee) => employee.id === selectedEmployeeId);
  const dateKey = todayKey(now);
  const status = !currentRecord ? "Belum Masuk" : currentRecord.clockOutAt ? currentRecord.status : "Sedang Masuk";
  const scanResult = data.employees.find((employee) => employee.id === scanResultId);
  const scanRecord = scanResult ? data.records.find((record) => record.employeeId === scanResult.id && record.dateKey === dateKey) : undefined;
  const scanStatus = !scanRecord ? "Belum Masuk" : scanRecord.clockOutAt ? scanRecord.status : "Sedang Masuk";
  const isTodayWorkday = isExpectedWorkday(dateKey, data.workday);
  const workdayText = isHoliday(dateKey, data.workday) ? "Tanggal merah" : isTodayWorkday ? "Hari kerja" : "Libur";
  const runScan = () => {
    const byId = activeEmployees.find((employee) => employee.employeeId.toLowerCase() === scanCode.trim().toLowerCase());
    const employeeId = byId?.id || scanEmployeeId;
    if (!employeeId) return;
    setSelectedEmployeeId(employeeId);
    setScanResultId(employeeId);
  };
  return (
    <div className="page-grid">
      <section className="hero-card">
        <div className="hero-copy">
          <p className="section-label">Absensi Staff</p>
          <h2>{data.company.companyName}</h2>
          <p>{formatDate(dateKey)} · <span className="gold-text">{workdayText}</span></p>
        </div>
        <div className="clock-card">
          <span>Waktu perangkat</span>
          <strong>{now.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</strong>
        </div>
      </section>

      <section className="two-col">
        <Card title="Absensi Staff" subtitle="Ikuti langkah singkat: pilih mode, pilih staff, lalu simpan Masuk atau Pulang.">
          <div className="attendance-step">
            <span>1</span>
            <div><b>Mode</b><p>Pilih cara identifikasi staff</p></div>
          </div>
          <div className="segmented-control">
            <button className={mode === "scan" ? "selected" : ""} onClick={() => setMode("scan")}>Scan QR</button>
            <button className={mode === "manual" ? "selected" : ""} onClick={() => setMode("manual")}>Manual</button>
          </div>
          {mode === "scan" ? (
            <div className="scanner-panel">
              <div className="scanner-frame"><span>QR</span></div>
              <div className="form-grid slim">
                <Select label="Pilih karyawan untuk simulasi" value={scanEmployeeId || selectedEmployeeId} onChange={setScanEmployeeId} options={activeEmployees.map((employee) => ({ value: employee.id, label: `${employee.name} - ${employee.employeeId}` }))} />
                <Field label="Atau input Employee ID" value={scanCode} onChange={setScanCode} />
              </div>
              <Button onClick={runScan}>Simulasi Scan QR</Button>
              {scanResult ? (
                <div className="scan-result">
                  <div><b>{scanResult.name}</b><p>{scanResult.position}</p></div>
                  <StatusBadge status={scanStatus} />
                  <span>Berikutnya: {!scanRecord ? "Masuk" : scanRecord.clockOutAt ? "Selesai" : "Pulang"}</span>
                </div>
              ) : <Empty text="Jalankan simulasi scan untuk memilih karyawan aktif." />}
            </div>
          ) : (
            <Select label="Pilih karyawan" value={selectedEmployeeId} onChange={setSelectedEmployeeId} options={activeEmployees.map((employee) => ({ value: employee.id, label: `${employee.name} - ${employee.position}` }))} />
          )}
          <div className="attendance-step">
            <span>2</span>
            <div><b>Status staff</b><p>Timestamp dikunci otomatis oleh perangkat</p></div>
          </div>
          <div className="status-panel compact-status">
            <div className="split">
              <div>
              <p className="section-label">Status hari ini</p>
              <h3>{selected?.name || "Belum memilih karyawan"}</h3>
              <p>{selected?.position || "Pilih staff untuk mulai absensi"}</p>
              </div>
              <StatusBadge status={status} />
            </div>
            <dl className="time-grid">
              <Info label="Masuk" value={formatTime(currentRecord?.clockInAt)} />
              <Info label="Pulang" value={formatTime(currentRecord?.clockOutAt)} />
            </dl>
          </div>
          <div className="attendance-step">
            <span>3</span>
            <div><b>Aksi utama</b><p>{!selected ? "Pilih staff dahulu" : currentRecord?.clockOutAt ? "Absensi hari ini sudah selesai" : "Simpan waktu saat ini"}</p></div>
          </div>
          <div className="action-row">
            {!currentRecord ? <Button size="large" onClick={clockIn}>Masuk</Button> : null}
            {currentRecord && !currentRecord.clockOutAt ? <Button size="large" onClick={clockOut}>Pulang</Button> : null}
            {currentRecord?.clockOutAt ? <Button size="large" disabled>Absensi Selesai</Button> : null}
          </div>
        </Card>
        <Card title="Ringkasan Hari Ini" subtitle="Ringkasan operasional yang mudah dipindai.">
          <div className="today-summary">
            <SummaryLine label="Hadir" value={todayRecords.length} />
            <SummaryLine label="Belum masuk" value={Math.max(0, activeEmployees.length - todayRecords.length)} />
            <SummaryLine label="Belum pulang" value={todayRecords.filter((record) => !record.clockOutAt).length} />
            <SummaryLine label="Lembur" value={todayRecords.filter((record) => record.overtime.hasOvertime).length} />
            <SummaryLine label="Delivery" value={todayRecords.filter((record) => record.delivery.hasDelivery).length} />
            <SummaryLine label="Hari libur" value={todayRecords.filter((record) => record.isHolidayAttendance).length} />
          </div>
          <h3 className="subtle-heading">Aktivitas terakhir</h3>
          <div className="list-stack">
            {todayRecords.slice(0, 3).map((record) => {
              const employee = data.employees.find((item) => item.id === record.employeeId);
              return <SmallRow key={record.id} title={employee?.name || "-"} meta={`${formatTime(record.clockInAt)} - ${formatTime(record.clockOutAt)}`} badge={record.clockOutAt ? record.status : "Sedang Masuk"} />;
            })}
            {!todayRecords.length ? <Empty text="Belum ada absensi hari ini." /> : null}
          </div>
        </Card>
      </section>
    </div>
  );
}

function HistoryPage({ data, setData }: { data: AppData; setData: (data: AppData) => void }) {
  const [preset, setPreset] = useState("month");
  const [filters, setFilters] = useState({ start: "", end: "", employee: "all", status: "all", overtime: false, delivery: false, holiday: false });
  const range = useMemo(() => resolveRange(preset, filters.start, filters.end), [preset, filters.start, filters.end]);
  const rows = data.records
    .filter((record) => !range.start || record.dateKey >= range.start)
    .filter((record) => !range.end || record.dateKey <= range.end)
    .filter((record) => filters.employee === "all" || record.employeeId === filters.employee)
    .filter((record) => filters.status === "all" || record.status === filters.status)
    .filter((record) => !filters.overtime || record.overtime.hasOvertime)
    .filter((record) => !filters.delivery || record.delivery.hasDelivery)
    .filter((record) => !filters.holiday || record.isHolidayAttendance);

  const updateNote = (id: string, note: string) => setData({ ...data, records: data.records.map((record) => record.id === id ? { ...record, correctionNote: note, updatedAt: new Date().toISOString() } : record) });

  return (
    <Card title="Riwayat Absensi" subtitle="Timestamp asli tidak bisa diedit. Admin hanya dapat menambahkan catatan koreksi.">
      <FilterBar>
        <Select label="Periode" value={preset} onChange={setPreset} options={[["today", "Hari ini"], ["week", "Minggu ini"], ["month", "Bulan ini"], ["custom", "Custom"]].map(([value, label]) => ({ value, label }))} />
        <Field label="Tanggal awal" type="date" value={range.start} onChange={(value) => setFilters({ ...filters, start: value })} disabled={preset !== "custom"} />
        <Field label="Tanggal akhir" type="date" value={range.end} onChange={(value) => setFilters({ ...filters, end: value })} disabled={preset !== "custom"} />
        <Select label="Karyawan" value={filters.employee} onChange={(value) => setFilters({ ...filters, employee: value })} options={[{ value: "all", label: "Semua" }, ...data.employees.map((employee) => ({ value: employee.id, label: employee.name }))]} />
        <Select label="Status" value={filters.status} onChange={(value) => setFilters({ ...filters, status: value })} options={["all", "Sedang Masuk", "Selesai", "Masuk Hari Libur"].map((status) => ({ value: status, label: status === "all" ? "Semua" : status }))} />
      </FilterBar>
      <div className="check-row">
        <Check label="Lembur" checked={filters.overtime} onChange={(checked) => setFilters({ ...filters, overtime: checked })} />
        <Check label="Delivery" checked={filters.delivery} onChange={(checked) => setFilters({ ...filters, delivery: checked })} />
        <Check label="Masuk hari libur" checked={filters.holiday} onChange={(checked) => setFilters({ ...filters, holiday: checked })} />
      </div>
      <ResponsiveTable
        headers={["Tanggal", "Karyawan", "Jabatan", "Masuk", "Pulang", "Status", "Lembur", "Delivery", "Tujuan", "Catatan"]}
        rows={rows.map((record) => {
          const employee = data.employees.find((item) => item.id === record.employeeId);
          return [
            record.dateKey,
            employee?.name || "-",
            employee?.position || "-",
            formatTime(record.clockInAt),
            formatTime(record.clockOutAt),
            record.status,
            record.overtime.hasOvertime ? `${record.overtime.overtimeMinutes} menit` : "-",
            record.delivery.hasDelivery ? `${record.delivery.items.length} item` : "-",
            record.delivery.destination || "-",
            <input key={record.id} className="table-input" value={record.correctionNote} onChange={(event) => updateNote(record.id, event.target.value)} placeholder="Catatan koreksi" />,
          ];
        })}
      />
    </Card>
  );
}

function StaffPage({ data, setData, notify }: { data: AppData; setData: (data: AppData) => void; notify: (text: string, tone?: Toast["tone"]) => void }) {
  const blank = seedEmployees()[0];
  const positions = data.positions || [];
  const makeDraft = (): Employee => ({ ...blank, id: "", employeeId: generateEmployeeId(data.employees), name: "", position: positions.find((position) => position.active)?.name || "Barista", phone: "", notes: "", status: "Aktif", employmentType: "Probation", payroll: { ...blank.payroll } });
  const [draft, setDraft] = useState<Employee>(makeDraft());
  const [editing, setEditing] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [positionFilter, setPositionFilter] = useState("all");
  const [positionDraft, setPositionDraft] = useState("");
  const activePositions = positions.filter((position) => position.active);
  const filtered = data.employees
    .filter((employee) => `${employee.employeeId} ${employee.name} ${employee.position}`.toLowerCase().includes(search.toLowerCase()))
    .filter((employee) => statusFilter === "all" || employee.status === statusFilter)
    .filter((employee) => typeFilter === "all" || employee.employmentType === typeFilter)
    .filter((employee) => positionFilter === "all" || employee.position === positionFilter);
  const openAdd = () => {
    setDraft(makeDraft());
    setEditing("");
    setShowForm(true);
  };
  const openEdit = (employee: Employee) => {
    setDraft(employee);
    setEditing(employee.id);
    setShowForm(true);
  };
  const save = () => {
    if (!draft.name.trim()) return notify("Nama karyawan wajib diisi.", "warning");
    const now = new Date().toISOString();
    if (editing) {
      setData({ ...data, employees: data.employees.map((employee) => employee.id === editing ? { ...draft, updatedAt: now } : employee) });
    } else {
      const nextId = generateEmployeeId(data.employees);
      setData({ ...data, employees: [{ ...draft, id: uid("emp"), employeeId: nextId, createdAt: now, updatedAt: now }, ...data.employees] });
    }
    setShowForm(false);
    setEditing("");
    notify("Data staff tersimpan.");
  };
  const addPosition = () => {
    if (!positionDraft.trim()) return notify("Nama posisi wajib diisi.", "warning");
    const now = new Date().toISOString();
    setData({ ...data, positions: [{ id: uid("pos"), name: positionDraft.trim(), active: true, createdAt: now, updatedAt: now }, ...data.positions] });
    setPositionDraft("");
  };
  const updatePosition = (position: PositionCategory, patch: Partial<PositionCategory>) => {
    const now = new Date().toISOString();
    setData({ ...data, positions: data.positions.map((item) => item.id === position.id ? { ...item, ...patch, updatedAt: now } : item) });
  };

  return (
    <div className="page-grid">
      <Card title="Data Staff" subtitle="Table-first untuk membandingkan gaji, allowance, status, dan tipe kerja.">
        <FilterBar>
          <Field label="Cari staff" value={search} onChange={setSearch} />
          <Select label="Status" value={statusFilter} onChange={setStatusFilter} options={[{ value: "all", label: "Semua" }, { value: "Aktif", label: "Aktif" }, { value: "Nonaktif", label: "Nonaktif" }]} />
          <Select label="Tipe kerja" value={typeFilter} onChange={setTypeFilter} options={[{ value: "all", label: "Semua" }, { value: "Permanent", label: "Tetap" }, { value: "Probation", label: "Probation" }, { value: "Freelance", label: "Freelance" }]} />
          <Select label="Posisi" value={positionFilter} onChange={setPositionFilter} options={[{ value: "all", label: "Semua posisi" }, ...positions.map((position) => ({ value: position.name, label: position.name }))]} />
          <div className="toolbar-end"><Button onClick={openAdd}>Tambah Staff</Button></div>
        </FilterBar>
        <ResponsiveTable
          className="staff-table"
          headers={["ID", "Nama", "Posisi", "Tipe Kerja", "Status", "Gaji Pokok", "Makan/Hari", "Transport/Hari", "Makan?", "Transport?", "Komisi?", "Bonus?", "Kasbon?", "Aksi"]}
          rows={filtered.map((employee) => [
            employee.employeeId,
            employee.name,
            employee.position,
            employmentLabel(employee.employmentType),
            <StatusBadge key="status" status={employee.status} />,
            currency.format(employee.payroll.baseSalary),
            currency.format(employee.payroll.mealAllowancePerDay),
            currency.format(employee.payroll.transportAllowancePerDay),
            <YesNo key="meal" value={employee.payroll.showMealAllowance} />,
            <YesNo key="transport" value={employee.payroll.showTransportAllowance} />,
            <YesNo key="commission" value={employee.payroll.commissionEligible} />,
            <YesNo key="bonus" value={employee.payroll.bonusEligible} />,
            <YesNo key="kasbon" value={employee.payroll.kasbonEligible} />,
            <div className="button-row compact" key="actions">
              <Button variant="ghost" onClick={() => openEdit(employee)}>Edit</Button>
              <Button variant="ghost" onClick={() => setData({ ...data, employees: data.employees.map((item) => item.id === employee.id ? { ...item, status: item.status === "Aktif" ? "Nonaktif" : "Aktif", updatedAt: new Date().toISOString() } : item) })}>{employee.status === "Aktif" ? "Nonaktifkan" : "Aktifkan"}</Button>
            </div>,
          ])}
        />
      </Card>
      <Card title="Kategori Posisi" subtitle="Posisi nonaktif tidak muncul di form staff baru, tetapi tetap tampil di data lama.">
        <div className="filter-bar">
          <Field label="Nama posisi baru" value={positionDraft} onChange={setPositionDraft} />
          <div className="toolbar-end"><Button onClick={addPosition}>+ Tambah Posisi</Button></div>
        </div>
        <ResponsiveTable
          headers={["Posisi", "Status", "Aksi"]}
        rows={positions.map((position) => [
            <input key="name" className="table-input" value={position.name} onChange={(event) => updatePosition(position, { name: event.target.value })} />,
            position.active ? <YesNo key="active" value /> : <StatusBadge key="inactive" status="Nonaktif" />,
            <Button key="action" variant="ghost" onClick={() => updatePosition(position, { active: !position.active })}>{position.active ? "Nonaktifkan" : "Aktifkan"}</Button>,
          ])}
        />
      </Card>
      {showForm ? (
        <Modal title={editing ? "Edit Staff" : "Tambah Staff"} onClose={() => setShowForm(false)}>
          <p className="generated-id">{editing ? `Employee ID: ${draft.employeeId}` : `Employee ID akan dibuat otomatis: ${generateEmployeeId(data.employees)}`}</p>
          <div className="form-grid">
            <Field label="Nama" value={draft.name} onChange={(value) => setDraft({ ...draft, name: value })} />
            <Select label="Posisi" value={draft.position} onChange={(value) => setDraft({ ...draft, position: value })} options={(editing && !activePositions.some((position) => position.name === draft.position) ? [{ value: draft.position, label: `${draft.position} (nonaktif)` }] : []).concat(activePositions.map((position) => ({ value: position.name, label: position.name })))} />
            <Select label="Tipe kerja" value={draft.employmentType} onChange={(value) => setDraft({ ...draft, employmentType: value as Employee["employmentType"] })} options={[{ value: "Permanent", label: "Tetap" }, { value: "Probation", label: "Probation" }, { value: "Freelance", label: "Freelance" }]} />
            <Select label="Status aktif" value={draft.status} onChange={(value) => setDraft({ ...draft, status: value as Employee["status"] })} options={[{ value: "Aktif", label: "Aktif" }, { value: "Nonaktif", label: "Nonaktif" }]} />
            <Field label="Phone" value={draft.phone} onChange={(value) => setDraft({ ...draft, phone: value })} />
            <Field label="Notes" value={draft.notes} onChange={(value) => setDraft({ ...draft, notes: value })} />
            <Field label="Gaji pokok / bulan" type="number" value={draft.payroll.baseSalary} onChange={(value) => setDraft({ ...draft, payroll: { ...draft.payroll, baseSalary: Number(value) } })} />
            <Field label="Uang makan / hari" type="number" value={draft.payroll.mealAllowancePerDay} onChange={(value) => setDraft({ ...draft, payroll: { ...draft.payroll, mealAllowancePerDay: Number(value) } })} />
            <Field label="Transport / hari" type="number" value={draft.payroll.transportAllowancePerDay} onChange={(value) => setDraft({ ...draft, payroll: { ...draft.payroll, transportAllowancePerDay: Number(value) } })} />
            <Field label="BPJS / allowance notes" value={draft.payroll.payrollNotes} onChange={(value) => setDraft({ ...draft, payroll: { ...draft.payroll, payrollNotes: value } })} />
          </div>
          <div className="check-row">
            <Check label="Makan aktif" checked={draft.payroll.showMealAllowance} onChange={(checked) => setDraft({ ...draft, payroll: { ...draft.payroll, showMealAllowance: checked } })} />
            <Check label="Transport aktif" checked={draft.payroll.showTransportAllowance} onChange={(checked) => setDraft({ ...draft, payroll: { ...draft.payroll, showTransportAllowance: checked } })} />
            <Check label="Komisi?" checked={draft.payroll.commissionEligible} onChange={(checked) => setDraft({ ...draft, payroll: { ...draft.payroll, commissionEligible: checked } })} />
            <Check label="Bonus?" checked={draft.payroll.bonusEligible} onChange={(checked) => setDraft({ ...draft, payroll: { ...draft.payroll, bonusEligible: checked } })} />
            <Check label="Kasbon?" checked={draft.payroll.kasbonEligible} onChange={(checked) => setDraft({ ...draft, payroll: { ...draft.payroll, kasbonEligible: checked } })} />
          </div>
          <div className="modal-actions"><Button variant="ghost" onClick={() => setShowForm(false)}>Batal</Button><Button onClick={save}>Simpan Staff</Button></div>
        </Modal>
      ) : null}
    </div>
  );
}

function CalendarPage({ data, setData, notify }: { data: AppData; setData: (data: AppData) => void; notify: (text: string, tone?: Toast["tone"]) => void }) {
  const [visibleMonth, setVisibleMonth] = useState(monthKey());
  const [holiday, setHoliday] = useState({ dateKey: "", name: "", type: "Tanggal Merah" as HolidayType, notes: "" });
  const [override, setOverride] = useState({ dateKey: "", reason: "", notes: "" });
  const addHoliday = () => {
    if (!holiday.dateKey || !holiday.name) return notify("Tanggal dan nama holiday wajib diisi.", "warning");
    setData({ ...data, workday: { ...data.workday, holidays: [{ id: uid("hol"), ...holiday }, ...data.workday.holidays] } });
    setHoliday({ dateKey: "", name: "", type: "Tanggal Merah", notes: "" });
  };
  const addOverride = () => {
    if (!override.dateKey || !override.reason) return notify("Tanggal dan alasan override wajib diisi.", "warning");
    setData({ ...data, workday: { ...data.workday, workdayOverrides: [{ id: uid("ovr"), ...override }, ...data.workday.workdayOverrides] } });
    setOverride({ dateKey: "", reason: "", notes: "" });
  };
  return (
    <Card title="Workday & Holiday Settings" subtitle="Default Senin-Sabtu masuk kerja, Minggu libur. Override membuat hari libur menjadi hari kerja khusus.">
      <div className="check-row">
        {dayLabels.map((label, index) => <Check key={label} label={label} checked={data.workday.regularWorkdays.includes(index)} onChange={(checked) => setData({ ...data, workday: { ...data.workday, regularWorkdays: checked ? [...new Set([...data.workday.regularWorkdays, index])].sort() : data.workday.regularWorkdays.filter((day) => day !== index) } })} />)}
      </div>
      <div className="two-col">
        <div className="mini-card">
          <h3>Tambah Holiday</h3>
          <Field label="Tanggal" type="date" value={holiday.dateKey} onChange={(value) => setHoliday({ ...holiday, dateKey: value })} />
          <Field label="Nama holiday" value={holiday.name} onChange={(value) => setHoliday({ ...holiday, name: value })} />
          <Select label="Type" value={holiday.type} onChange={(value) => setHoliday({ ...holiday, type: value as HolidayType })} options={holidayTypes.map((type) => ({ value: type, label: type }))} />
          <Field label="Notes" value={holiday.notes} onChange={(value) => setHoliday({ ...holiday, notes: value })} />
          <Button onClick={addHoliday}>Tambah Holiday</Button>
        </div>
        <div className="mini-card">
          <h3>Special Working Day</h3>
          <Field label="Tanggal" type="date" value={override.dateKey} onChange={(value) => setOverride({ ...override, dateKey: value })} />
          <Field label="Reason" value={override.reason} onChange={(value) => setOverride({ ...override, reason: value })} />
          <Field label="Notes" value={override.notes} onChange={(value) => setOverride({ ...override, notes: value })} />
          <Button onClick={addOverride}>Tambah Override</Button>
        </div>
      </div>
      <div className="calendar-head"><h3>Kalender Bulanan</h3><input type="month" value={visibleMonth} onChange={(event) => setVisibleMonth(event.target.value)} /></div>
      <div className="calendar-grid labels">{dayLabels.map((label) => <b key={label}>{label.slice(0, 3)}</b>)}</div>
      <div className="calendar-grid">{calendarCells(visibleMonth).map((cell, index) => cell ? <CalendarCell key={cell} dateKey={cell} data={data} /> : <span key={`blank-${index}`} />)}</div>
    </Card>
  );
}

function PayrollPage({ data, setData, notify }: { data: AppData; setData: (data: AppData) => void; notify: (text: string, tone?: Toast["tone"]) => void }) {
  const [key, setKey] = useState(monthKey());
  const [employeeFilter, setEmployeeFilter] = useState("all");
  const existing = (data.monthlyPayrolls || []).find((payroll) => payroll.monthKey === key);
  const buildRows = () => existing?.employeePayrollRows || data.employees.filter((employee) => employee.status === "Aktif").map((employee) => calculationToRow(calculatePayroll(employee, key, data.records, data.workday, data.payrollInputs)));
  const [rows, setRows] = useState<EmployeePayrollRow[]>(buildRows());
  const [editMode, setEditMode] = useState(!existing || existing.status === "draft");
  useEffect(() => {
    const nextExisting = (data.monthlyPayrolls || []).find((payroll) => payroll.monthKey === key);
    const nextRows = nextExisting?.employeePayrollRows || data.employees.filter((employee) => employee.status === "Aktif").map((employee) => calculationToRow(calculatePayroll(employee, key, data.records, data.workday, data.payrollInputs)));
    setRows(nextRows);
    setEditMode(!nextExisting || nextExisting.status === "draft");
  }, [key, data.monthlyPayrolls, data.employees, data.records, data.workday, data.payrollInputs]);
  const status = existing?.status || "draft";
  const visibleRows = rows.filter((row) => employeeFilter === "all" || row.employeeId === employeeFilter);
  const overtimeRows = data.records.filter((record) => record.dateKey.startsWith(key) && record.overtime.hasOvertime);
  const recalcRow = (row: EmployeePayrollRow, patch: Partial<EmployeePayrollRow>): EmployeePayrollRow => {
    const next = { ...row, ...patch };
    const totalIncome = next.baseSalary + next.mealTotal + next.transportTotal + next.commissionInput + next.bonusInput + next.overtimeAmount + next.otherAllowance;
    const totalDeduction = next.kasbonDeduction + next.otherDeduction;
    return { ...next, totalIncome, totalDeduction, takeHomePay: totalIncome - totalDeduction };
  };
  const updateRow = (employeeId: string, patch: Partial<EmployeePayrollRow>) => {
    if (!editMode || status === "locked") return;
    setRows((current) => current.map((row) => row.employeeId === employeeId ? recalcRow(row, patch) : row));
  };
  const saveMonthly = (nextStatus: MonthlyPayroll["status"]) => {
    if (nextStatus === "locked" && !window.confirm("Payroll bulan ini akan dikunci sebagai snapshot. Perubahan gaji staff di masa depan tidak akan mengubah payroll ini.")) return;
    const snapshot = buildMonthlyPayroll(key, nextStatus, data.company, rows, existing);
    setData({ ...data, monthlyPayrolls: existing ? (data.monthlyPayrolls || []).map((payroll) => payroll.id === existing.id ? snapshot : payroll) : [snapshot, ...(data.monthlyPayrolls || [])] });
    setEditMode(nextStatus !== "locked");
    notify(nextStatus === "locked" ? "Payroll dikunci sebagai snapshot." : "Payroll tersimpan.");
  };
  const saveInputsFromRows = () => {
    const now = new Date().toISOString();
    const otherMonths = data.payrollInputs.filter((input) => input.monthKey !== key);
    const inputs: PayrollInput[] = rows.map((row) => ({ id: uid("pay"), employeeId: row.employeeId, monthKey: key, commission: row.commissionInput, bonus: row.bonusInput, otherAllowance: row.otherAllowance, kasbon: row.kasbonDeduction, otherDeduction: row.otherDeduction, notes: row.notes, updatedAt: now }));
    setData({ ...data, payrollInputs: [...inputs, ...otherMonths] });
    notify("Input payroll tersimpan.");
  };
  const approveOvertime = (record: AttendanceRecord, patch: Partial<AttendanceRecord>) => {
    setData({ ...data, records: data.records.map((item) => item.id === record.id ? { ...item, ...patch, updatedAt: new Date().toISOString() } : item) });
  };

  return (
    <div className="page-grid">
      <Card title="Payroll / Gaji Bulanan" subtitle="Table payroll bulanan. Data saved/locked memakai snapshot agar perubahan master staff tidak mengubah bulan lama.">
        <FilterBar>
          <Field label="Bulan payroll" type="month" value={key} onChange={setKey} />
          <Select label="Karyawan" value={employeeFilter} onChange={setEmployeeFilter} options={[{ value: "all", label: "Semua karyawan" }, ...data.employees.map((employee) => ({ value: employee.id, label: employee.name }))]} />
          <div className="payroll-toolbar">
            <StatusBadge status={status === "draft" ? "Draft" : status === "saved" ? "Saved" : "Locked"} />
            <Button onClick={() => saveMonthly("saved")}>Save Draft</Button>
            <Button onClick={() => saveMonthly("locked")}>Lock Payroll</Button>
            <Button variant="ghost" onClick={() => { if (status === "locked" && !window.confirm("Unlock payroll untuk diedit?")) return; setEditMode(true); }}>Edit Payroll</Button>
            <Button variant="ghost" onClick={() => window.print()}>Print Payroll Summary</Button>
          </div>
        </FilterBar>
        <div className="button-row compact">
          <Button variant="ghost" onClick={() => setRows((current) => current.map((row) => recalcRow(row, { commissionInput: 0 })))}>Set all commission 0</Button>
          <Button variant="ghost" onClick={() => setRows((current) => current.map((row) => recalcRow(row, { bonusInput: 0 })))}>Set all bonus 0</Button>
          <Button variant="ghost" onClick={saveInputsFromRows}>Save all changes</Button>
        </div>
        <ResponsiveTable
          className="payroll-table"
          headers={["ID", "Nama", "Posisi", "Tipe", "Hadir", "Tidak Hadir", "Lembur Approved", "Delivery", "Gaji Pokok", "Uang Makan", "Transport", "Komisi", "Bonus", "Lembur Rp", "Allowance Lain", "Kasbon", "Potongan Lain", "THP", "Notes"]}
          rows={visibleRows.map((row) => [
            row.employeeSnapshot.employeeId,
            row.employeeSnapshot.name,
            row.employeeSnapshot.position,
            employmentLabel(row.employeeSnapshot.employmentType),
            row.attendanceSummary.presentDays,
            row.attendanceSummary.absentDays,
            row.attendanceSummary.overtimeApprovedCount,
            `${row.attendanceSummary.deliveryDays}/${row.attendanceSummary.deliveryItems}`,
            currency.format(row.baseSalary),
            currency.format(row.mealTotal),
            currency.format(row.transportTotal),
            <MoneyCell key="commission" value={row.commissionInput} editable={editMode && status !== "locked"} onChange={(value) => updateRow(row.employeeId, { commissionInput: value })} />,
            <MoneyCell key="bonus" value={row.bonusInput} editable={editMode && status !== "locked"} onChange={(value) => updateRow(row.employeeId, { bonusInput: value })} />,
            currency.format(row.overtimeAmount),
            <MoneyCell key="allowance" value={row.otherAllowance} editable={editMode && status !== "locked"} onChange={(value) => updateRow(row.employeeId, { otherAllowance: value })} />,
            <MoneyCell key="kasbon" value={row.kasbonDeduction} editable={editMode && status !== "locked"} onChange={(value) => updateRow(row.employeeId, { kasbonDeduction: value })} />,
            <MoneyCell key="deduction" value={row.otherDeduction} editable={editMode && status !== "locked"} onChange={(value) => updateRow(row.employeeId, { otherDeduction: value })} />,
            currency.format(row.takeHomePay),
            editMode && status !== "locked" ? <input key="notes" className="table-input notes-input" value={row.notes} onChange={(event) => updateRow(row.employeeId, { notes: event.target.value })} /> : row.notes || "-",
          ])}
          footer={payrollFooter(visibleRows)}
        />
      </Card>
      <Card title="Approval Lembur" subtitle="Lembur dari absensi tidak otomatis dibayar. Admin harus approve dan menentukan nominal pembayaran.">
        <div className="summary-grid">
          <Metric label="Recorded overtime" value={overtimeRows.length} />
          <Metric label="Approved overtime" value={overtimeRows.filter((record) => record.overtimeApproved).length} />
          <Metric label="Total approved" value={currency.format(overtimeRows.reduce((sum, record) => sum + record.overtimeAmount, 0))} />
        </div>
        <div className="list-stack">
          {overtimeRows.map((record) => {
            const employee = data.employees.find((item) => item.id === record.employeeId);
            return (
              <div className="mini-card" key={record.id}>
                <div className="split"><div><b>{employee?.name}</b><p>{record.dateKey} - {record.overtime.overtimeMinutes} menit - {record.overtime.overtimeNote || "Tanpa catatan"}</p></div><Check label="Approved for payroll" checked={record.overtimeApproved} onChange={(checked) => approveOvertime(record, { overtimeApproved: checked, overtimeApprovedAt: checked ? new Date().toISOString() : null })} /></div>
                <div className="form-grid slim">
                  <Select label="Payment type" value={record.overtimePaymentType || "manual"} onChange={(value) => approveOvertime(record, { overtimePaymentType: value as AttendanceRecord["overtimePaymentType"] })} options={[{ value: "fixed", label: "Fixed nominal" }, { value: "hourly", label: "Rate per hour" }, { value: "manual", label: "Manual override" }]} />
                  <Field label="Rate / nominal" type="number" value={record.overtimeRate} onChange={(value) => approveOvertime(record, { overtimeRate: Number(value), overtimeAmount: overtimeAmount(record.overtime.overtimeMinutes, record.overtimePaymentType, Number(value)) })} />
                  <Field label="Override amount" type="number" value={record.overtimeAmount} onChange={(value) => approveOvertime(record, { overtimePaymentType: "manual", overtimeAmount: Number(value) })} />
                  <Field label="Approval note" value={record.overtimeApprovalNote} onChange={(value) => approveOvertime(record, { overtimeApprovalNote: value })} />
                </div>
              </div>
            );
          })}
          {!overtimeRows.length ? <Empty text="Belum ada data lembur pada bulan ini." /> : null}
        </div>
      </Card>
    </div>
  );
}

function PayslipPage({ data, setData, notify }: { data: AppData; setData: (data: AppData) => void; notify: (text: string, tone?: Toast["tone"]) => void }) {
  const [key, setKey] = useState(monthKey());
  const [employeeId, setEmployeeId] = useState(data.employees[0]?.id || "");
  const [selectedSlipId, setSelectedSlipId] = useState("");
  const [paymentDate, setPaymentDate] = useState(todayKey());
  const [slipNote, setSlipNote] = useState("");
  const [printMode, setPrintMode] = useState<"single-payslip" | "all-payslips" | null>(null);
  const employee = data.employees.find((item) => item.id === employeeId) || data.employees[0];
  const monthlyPayroll = (data.monthlyPayrolls || []).find((payroll) => payroll.monthKey === key);
  const payrollRow = monthlyPayroll?.employeePayrollRows.find((row) => row.employeeId === employeeId);
  const calc = employee ? calculatePayroll(employee, key, data.records, data.workday, data.payrollInputs) : null;
  const slip = selectedSlipId ? data.payslips.find((item) => item.id === selectedSlipId) : null;
  useEffect(() => {
    setSlipNote(payrollRow?.notes || calc?.notes || "");
  }, [key, employeeId, payrollRow, calc]);
  useEffect(() => {
    const reset = () => setPrintMode(null);
    window.addEventListener("afterprint", reset);
    return () => window.removeEventListener("afterprint", reset);
  }, []);
  const withNote = (payslip: Payslip) => ({ ...payslip, notes: slip ? payslip.notes || "" : slipNote.trim() });
  const makePayslipForEmployee = (target: Employee) => {
    const row = monthlyPayroll?.employeePayrollRows.find((item) => item.employeeId === target.id);
    if (row) return buildPayslipFromRow(row, monthlyPayroll?.companySnapshot || data.company, key, paymentDate);
    return buildPayslip(calculatePayroll(target, key, data.records, data.workday, data.payrollInputs), data.company, paymentDate);
  };
  const saveSlip = () => {
    if (!calc && !payrollRow) return;
    const payslip = withNote(payrollRow ? buildPayslipFromRow(payrollRow, monthlyPayroll?.companySnapshot || data.company, key, paymentDate) : buildPayslip(calc!, data.company, paymentDate));
    const duplicate = data.payslips.find((item) => item.employeeId === payslip.employeeId && item.month === payslip.month && item.year === payslip.year);
    if (duplicate && !window.confirm("Slip gaji karyawan ini sudah ada untuk periode ini. Replace existing saved payslip?")) return;
    setData({ ...data, payslips: [payslip, ...data.payslips.filter((item) => !(item.employeeId === payslip.employeeId && item.month === payslip.month && item.year === payslip.year))] });
    setSelectedSlipId(payslip.id);
    notify("Payslip snapshot tersimpan.");
  };
  const generateAll = () => {
    if (!window.confirm("Generate slip gaji untuk semua karyawan aktif bulan ini?")) return;
    const active = data.employees.filter((item) => item.status === "Aktif");
    const generated = active.map(makePayslipForEmployee);
    const duplicates = generated.filter((item) => data.payslips.some((saved) => saved.employeeId === item.employeeId && saved.month === item.month && saved.year === item.year));
    const replace = duplicates.length ? window.confirm("Beberapa slip sudah ada untuk periode ini. Replace existing saved payslip? Cancel untuk skip existing.") : true;
    const finalGenerated = replace ? generated : generated.filter((item) => !duplicates.some((dup) => dup.employeeId === item.employeeId));
    const cleaned = replace ? data.payslips.filter((saved) => !generated.some((item) => item.employeeId === saved.employeeId && item.month === saved.month && item.year === saved.year)) : data.payslips;
    setData({ ...data, payslips: [...finalGenerated, ...cleaned] });
    notify(`Berhasil menyimpan ${finalGenerated.length} slip gaji.`);
  };
  const savedForPeriod = data.payslips.filter((item) => `${item.year}-${String(item.month).padStart(2, "0")}` === key);
  const printSelected = () => {
    setPrintMode("single-payslip");
    window.setTimeout(() => window.print(), 80);
  };
  const printAll = () => {
    setPrintMode("all-payslips");
    window.setTimeout(() => window.print(), 80);
  };
  const visibleSlip = slip ? withNote(slip) : payrollRow ? withNote(buildPayslipFromRow(payrollRow, monthlyPayroll?.companySnapshot || data.company, key, paymentDate)) : calc ? withNote(buildPayslip(calc, data.company, paymentDate)) : null;
  return (
    <div className="page-grid">
      <section className="panel payslip-screen">
        <div className="panel-head no-print"><div><p className="eyebrow">Simpan snapshot payroll. Perubahan gaji di masa depan tidak mengubah slip lama.</p><h2>Slip Gaji</h2></div></div>
        <FilterBar className="no-print page-controls">
          <Field label="Bulan" type="month" value={key} onChange={setKey} />
          <Select label="Karyawan" value={employeeId} onChange={setEmployeeId} options={data.employees.map((employee) => ({ value: employee.id, label: employee.name }))} />
          <Field label="Tanggal pembayaran" type="date" value={paymentDate} onChange={setPaymentDate} />
          <Field label="Catatan slip" value={slipNote} onChange={setSlipNote} placeholder="Opsional, contoh: bonus performa, kasbon, atau catatan pembayaran" />
        </FilterBar>
        <div className="button-row no-print page-controls"><Button onClick={saveSlip}>Simpan Slip Gaji</Button><Button onClick={generateAll}>Generate & Simpan Semua Slip</Button><Button variant="ghost" onClick={printSelected}>Print Selected Payslip</Button><Button variant="ghost" onClick={printAll}>Print / PDF Semua</Button></div>
        {!payrollRow ? <div className="empty no-print">Payroll bulan ini belum disimpan. Slip yang dibuat masih draft. Disarankan Save Payroll terlebih dahulu.</div> : null}
        <div className={printMode === "all-payslips" ? "screen-only" : ""}>{visibleSlip ? <PayslipView slip={visibleSlip} /> : <Empty text="Pilih karyawan untuk membuat payslip." />}</div>
        <div className={`all-payslips-print ${printMode === "all-payslips" ? "print-target" : "screen-only"}`}>
          {savedForPeriod.map((item) => <PayslipView key={item.id} slip={item} page />)}
        </div>
      </section>
      <section className="panel payslip-history no-print">
        <div className="panel-head"><div><p className="eyebrow">Slip tersimpan dapat dilihat, dicetak ulang, atau dihapus.</p><h2>Riwayat Slip Gaji</h2></div></div>
        <FilterBar>
          <Field label="Filter bulan" type="month" value={key} onChange={setKey} />
          <Select label="Karyawan" value={employeeId} onChange={setEmployeeId} options={data.employees.map((employee) => ({ value: employee.id, label: employee.name }))} />
        </FilterBar>
        <ResponsiveTable
          headers={["Slip No", "Employee", "Period", "Take Home Pay", "Created At", "Actions"]}
          rows={data.payslips.filter((item) => `${item.year}-${String(item.month).padStart(2, "0")}` === key).filter((item) => !employeeId || item.employeeId === employeeId).map((item) => [
            item.slipNumber,
            item.employeeSnapshot.name,
            `${String(item.month).padStart(2, "0")}/${item.year}`,
            currency.format(item.takeHomePay),
            formatTime(item.createdAt),
            <div className="button-row compact" key="actions"><Button variant="ghost" onClick={() => setSelectedSlipId(item.id)}>View</Button><Button variant="ghost" onClick={() => { setSelectedSlipId(item.id); setPrintMode("single-payslip"); window.setTimeout(() => window.print(), 80); }}>Print</Button><Button variant="ghost" onClick={() => window.confirm("Hapus slip gaji ini?") && setData({ ...data, payslips: data.payslips.filter((slipItem) => slipItem.id !== item.id) })}>Delete</Button></div>,
          ])}
        />
      </section>
    </div>
  );
}

function ReportsPage({ data }: { data: AppData }) {
  const key = monthKey();
  const active = data.employees.filter((employee) => employee.status === "Aktif");
  const today = todayKey();
  const todayRows = data.records.filter((record) => record.dateKey === today);
  const payrollRows = active.map((employee) => calculatePayroll(employee, key, data.records, data.workday, data.payrollInputs));
  const [printMode, setPrintMode] = useState<"report" | null>(null);
  useEffect(() => {
    const reset = () => setPrintMode(null);
    window.addEventListener("afterprint", reset);
    return () => window.removeEventListener("afterprint", reset);
  }, []);
  const printReport = () => {
    setPrintMode("report");
    window.setTimeout(() => window.print(), 80);
  };
  const summaryRows = [
    ["Karyawan aktif", active.length],
    ["Hadir hari ini", todayRows.length],
    ["Belum clock in", Math.max(0, active.length - todayRows.length)],
    ["Belum clock out", todayRows.filter((record) => !record.clockOutAt).length],
    ["Ada lembur", todayRows.filter((record) => record.overtime.hasOvertime).length],
    ["Ada delivery", todayRows.filter((record) => record.delivery.hasDelivery).length],
    ["Masuk hari libur", todayRows.filter((record) => record.isHolidayAttendance).length],
  ];
  return (
    <Card title="Laporan" subtitle="Absensi, payroll, lembur, delivery, dan riwayat slip gaji dalam layout print-friendly.">
      <div className="button-row no-print page-controls"><Button variant="ghost" onClick={printReport}>Print Attendance Report</Button><Button variant="ghost" onClick={printReport}>Print Payroll Report</Button></div>
      <div className={`report-print-area ${printMode === "report" ? "print-target" : ""}`}>
        <div className="report-header print-only"><Logo company={data.company} /><div><h2>{data.company.companyName}</h2><p>Laporan Absensi & Payroll - {key}</p><p>Generated at {formatTime(new Date().toISOString())}</p></div></div>
        <div className="summary-grid report-summary-card">
          {summaryRows.map(([label, value]) => <Metric key={String(label)} label={String(label)} value={value} />)}
        </div>
        <table className="report-summary-print-table print-only"><tbody>{summaryRows.map(([label, value]) => <tr key={String(label)}><th>{label}</th><td>{value}</td></tr>)}</tbody></table>
        <h3>Payroll Report</h3>
        <ResponsiveTable
          className="report-table"
          headers={["Employee", "Expected", "Present", "Absent", "Overtime count/min", "Delivery", "Holiday", "THP"]}
          rows={payrollRows.map((calc) => [calc.employee.name, calc.expectedWorkdays, calc.presentDays, calc.absentDays, `${calc.overtimeApprovedCount}/${calc.overtimeApprovedMinutes}`, `${calc.deliveryDays} hari / ${calc.deliveryItems} item`, calc.holidayAttendanceCount, currency.format(calc.takeHomePay)])}
        />
        <h3>Laporan Lembur</h3>
        <ResponsiveTable className="report-table" headers={["Employee", "Date", "Minutes", "Approved", "Amount"]} rows={data.records.filter((record) => record.overtime.hasOvertime).map((record) => [data.employees.find((employee) => employee.id === record.employeeId)?.name || "-", record.dateKey, record.overtime.overtimeMinutes, record.overtimeApproved ? "Ya" : "Tidak", currency.format(record.overtimeAmount)])} />
        <h3>Laporan Delivery</h3>
        <ResponsiveTable className="report-table" headers={["Employee", "Date", "Items", "Destination"]} rows={data.records.filter((record) => record.delivery.hasDelivery).map((record) => [data.employees.find((employee) => employee.id === record.employeeId)?.name || "-", record.dateKey, record.delivery.items.join(", "), record.delivery.destination])} />
        <h3>Riwayat Slip Gaji</h3>
        <ResponsiveTable className="report-table" headers={["Slip", "Employee", "Month", "Payment", "THP"]} rows={data.payslips.map((slip) => [slip.slipNumber, slip.employeeSnapshot.name, `${slip.month}/${slip.year}`, slip.paymentDate, currency.format(slip.takeHomePay)])} />
      </div>
    </Card>
  );
}

function CompanyPage({ data, setData, notify }: { data: AppData; setData: (data: AppData) => void; notify: (text: string, tone?: Toast["tone"]) => void }) {
  const [draft, setDraft] = useState<CompanySettings>(data.company);
  const [importPreview, setImportPreview] = useState("");
  const uploadLogo = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setDraft((current) => ({ ...current, logo: String(reader.result) }));
    reader.readAsDataURL(file);
  };
  const save = () => {
    if (!draft.companyName.trim()) return notify("Nama perusahaan tidak boleh kosong.", "warning");
    setData({ ...data, company: { ...draft, updatedAt: new Date().toISOString() } });
    notify("Company settings tersimpan.");
  };
  const previewLocalImport = () => {
    const local = loadAll();
    setImportPreview(`Preview localStorage: ${local.employees.length} staff, ${local.records.length} absensi, ${local.positions.length} posisi, ${local.monthlyPayrolls.length} payroll, ${local.payslips.length} slip gaji.`);
  };
  const importLocal = async () => {
    if (!window.confirm("Import data local ke database? Data yang sama akan diupsert untuk mencegah duplikasi.")) return;
    try {
      const response = await fetch("/api/import-local", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(loadAll()) });
      if (!response.ok) throw new Error((await response.json()).error || "Import gagal.");
      const result = await response.json();
      notify(`Import berhasil: ${result.counts.employees} staff, ${result.counts.records} absensi, ${result.counts.payslips} slip.`);
    } catch (error) {
      notify(error instanceof Error ? error.message : "Import gagal.", "warning");
    }
  };
  return (
    <Card title="Pengaturan Perusahaan" subtitle="Logo akan muncul di header, sidebar, laporan, dan slip gaji. Jika kosong, sistem memakai inisial.">
      <div className="form-grid">
        <Field label="Company name" value={draft.companyName} onChange={(value) => setDraft({ ...draft, companyName: value })} />
        <Field label="Outlet name" value={draft.outletName} onChange={(value) => setDraft({ ...draft, outletName: value })} />
        <Field label="Phone" value={draft.phone} onChange={(value) => setDraft({ ...draft, phone: value })} />
        <Field label="App title" value={draft.appTitle} onChange={(value) => setDraft({ ...draft, appTitle: value })} />
        <TextArea label="Address" value={draft.address} onChange={(value) => setDraft({ ...draft, address: value })} />
        <label className="field"><span>Logo placeholder / upload</span><input type="file" accept="image/*" onChange={uploadLogo} /></label>
      </div>
      <div className="button-row"><Button onClick={save}>Simpan Company</Button><Button variant="ghost" onClick={() => setData({ ...data, company: defaultCompany(), employees: seedEmployees(), records: [], workday: defaultWorkday(), payslips: [], payrollInputs: [] })}>Reset Demo</Button></div>
      <div className="mini-card">
        <div className="split"><div><h3>Import Data Local ke Database</h3><p>Manual import dari localStorage lama. Tidak berjalan otomatis.</p></div><Button variant="ghost" onClick={previewLocalImport}>Preview</Button></div>
        {importPreview ? <p className="generated-id">{importPreview}</p> : null}
        <div className="button-row"><Button onClick={importLocal}>Confirm Import</Button></div>
      </div>
    </Card>
  );
}

function PayslipView({ slip, page = false }: { slip: Payslip; page?: boolean }) {
  const incomeByLabel = Object.fromEntries(slip.incomeLines.map((line) => [line.label, line.amount]));
  const deductionByLabel = Object.fromEntries(slip.deductionLines.map((line) => [line.label, line.amount]));
  const salaryRows = [
    ["Gaji Pokok", incomeByLabel["Gaji pokok"] || 0, 0],
    ["Uang Makan", incomeByLabel["Uang makan"] || 0, 0],
    ["Transport", incomeByLabel["Transport"] || 0, 0],
    ["Komisi", incomeByLabel["Komisi"] || 0, 0],
    ["Bonus", incomeByLabel["Bonus"] || 0, 0],
    ["Lembur", incomeByLabel["Lembur"] || 0, 0],
    ["Tunjangan Lain", incomeByLabel["Allowance lain"] || 0, 0],
    ["Kasbon / Potongan", 0, deductionByLabel["Kasbon / potongan"] || 0],
    ["Potongan Lain", 0, deductionByLabel["Potongan lain"] || 0],
  ] as const;
  return (
    <section className={`payslip payslip-print-area ${page ? "payslip-page" : ""}`}>
      <div className="payslip-head">
        <div className="payslip-company"><Logo company={slip.companySnapshot} /><div><h2>{slip.companySnapshot.companyName}</h2><p>{slip.companySnapshot.outletName}</p><p>{slip.companySnapshot.address} {slip.companySnapshot.phone}</p></div></div>
        <div className="payslip-title"><h1>SLIP GAJI</h1><p>{slip.slipNumber}</p><p>Periode: {String(slip.month).padStart(2, "0")}/{slip.year}</p><p>Tanggal bayar: {slip.paymentDate}</p></div>
      </div>
      <table className="payslip-table payslip-employee-table"><tbody><tr><th>ID</th><td>{slip.employeeSnapshot.employeeId}</td><th>Nama</th><td>{slip.employeeSnapshot.name}</td></tr><tr><th>Jabatan</th><td>{slip.employeeSnapshot.position}</td><th>Status / Tipe</th><td>{slip.employeeSnapshot.status} / {employmentLabel(slip.employeeSnapshot.employmentType)}</td></tr></tbody></table>
      <div className="payslip-attendance">
        <Metric label="Hari kerja" value={slip.attendanceSummary.expectedWorkdays} />
        <Metric label="Hadir" value={slip.attendanceSummary.presentDays} />
        <Metric label="Tidak hadir" value={slip.attendanceSummary.absentDays} />
        <Metric label="Lembur approved" value={`${slip.attendanceSummary.overtimeApprovedCount} / ${slip.attendanceSummary.overtimeApprovedMinutes}m`} />
        <Metric label="Delivery" value={slip.attendanceSummary.deliveryDays} />
      </div>
      <table className="payslip-table payslip-salary-table">
        <thead><tr><th>Keterangan</th><th>Pendapatan</th><th>Potongan</th></tr></thead>
        <tbody>
          {salaryRows.map(([label, income, deduction]) => <tr key={label}><td>{label}</td><td>{income ? currency.format(income) : "-"}</td><td>{deduction ? currency.format(deduction) : "-"}</td></tr>)}
        </tbody>
        <tfoot>
          <tr><td>Total</td><td>{currency.format(slip.totalIncome)}</td><td>{currency.format(slip.totalDeduction)}</td></tr>
          <tr className="take-home-row"><td colSpan={2}>TAKE HOME PAY</td><td>{currency.format(slip.takeHomePay)}</td></tr>
        </tfoot>
      </table>
      {slip.notes?.trim() ? <div className="payslip-notes"><b>Catatan</b><p>{slip.notes}</p></div> : <div className="payslip-note-line"><span>Catatan:</span></div>}
      <div className="signature-row"><span>Prepared by</span><span>Tanda tangan karyawan</span><span>Tanda tangan perusahaan</span></div>
    </section>
  );
}

function PayrollBreakdown({ calc }: { calc: ReturnType<typeof calculatePayroll> }) {
  return <div className="breakdown"><Info label="Gaji pokok" value={currency.format(calc.baseSalary)} /><Info label="Uang makan" value={currency.format(calc.mealTotal)} /><Info label="Transport" value={currency.format(calc.transportTotal)} /><Info label="Lembur approved" value={currency.format(calc.overtimeAmount)} /><Info label="Total potongan" value={currency.format(calc.totalDeduction)} /></div>;
}

function Brand({ company }: { company: CompanySettings }) {
  return <div className="brand"><Logo company={company} /><div><h2>{company.appTitle}</h2><p>{company.companyName}</p></div></div>;
}

function Logo({ company }: { company: CompanySettings }) {
  return <div className="logo-box">{company.logo ? <img src={company.logo} alt="Logo perusahaan" /> : initials(company.companyName)}</div>;
}

function Card({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return <section className="panel"><div className="panel-head"><div><p className="eyebrow">{subtitle}</p><h2>{title}</h2></div></div>{children}</section>;
}

function Button({ children, onClick, variant = "primary", size = "normal", disabled = false }: { children: React.ReactNode; onClick?: () => void; variant?: "primary" | "ghost"; size?: "normal" | "large"; disabled?: boolean }) {
  return <button disabled={disabled} className={`btn ${variant} ${size}`} onClick={onClick}>{children}</button>;
}

function Field({ label, value, onChange, type = "text", disabled = false, placeholder = "" }: { label: string; value: string | number; onChange: (value: string) => void; type?: string; disabled?: boolean; placeholder?: string }) {
  return <label className="field"><span>{label}</span><input disabled={disabled} type={type} value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} /></label>;
}

function TextArea({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return <label className="field"><span>{label}</span><textarea value={value} onChange={(event) => onChange(event.target.value)} /></label>;
}

function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: { value: string; label: string }[] }) {
  return <label className="field"><span>{label}</span><select value={value} onChange={(event) => onChange(event.target.value)}>{options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>;
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (checked: boolean) => void }) {
  return <div className="toggle"><span>{label}</span><div><button className={!value ? "selected" : ""} onClick={() => onChange(false)}>Tidak</button><button className={value ? "selected" : ""} onClick={() => onChange(true)}>Ya</button></div></div>;
}

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return <label className="check"><input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />{label}</label>;
}

function Info({ label, value }: { label: string; value: string }) {
  return <div className="info"><span>{label}</span><b>{value}</b></div>;
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return <div className="metric"><span>{label}</span><b>{value}</b></div>;
}

function SummaryLine({ label, value }: { label: string; value: string | number }) {
  return <div className="summary-line"><span>{label}</span><b>{value}</b></div>;
}

function StatusBadge({ status }: { status: string }) {
  return <span className={`badge ${status === "Aktif" || status === "Selesai" || status === "Masuk Hari Libur" ? "good" : status === "Nonaktif" ? "bad" : "warn"}`}>{status}</span>;
}

function YesNo({ value }: { value: boolean }) {
  return <span className={`badge ${value ? "good" : "warn"}`}>{value ? "Ya" : "Tidak"}</span>;
}

function employmentLabel(type?: Employee["employmentType"]) {
  if (type === "Permanent") return "Tetap";
  if (type === "Freelance") return "Freelance";
  return "Probation";
}

function MoneyCell({ value, editable, onChange }: { value: number; editable: boolean; onChange: (value: number) => void }) {
  if (!editable) return <span>{currency.format(value)}</span>;
  return <input className="money-input" type="number" value={value} onChange={(event) => onChange(Number(event.target.value))} />;
}

function payrollFooter(rows: EmployeePayrollRow[]) {
  const sum = (fn: (row: EmployeePayrollRow) => number) => rows.reduce((total, row) => total + fn(row), 0);
  return [
    "Total",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    currency.format(sum((row) => row.baseSalary)),
    currency.format(sum((row) => row.mealTotal)),
    currency.format(sum((row) => row.transportTotal)),
    currency.format(sum((row) => row.commissionInput)),
    currency.format(sum((row) => row.bonusInput)),
    currency.format(sum((row) => row.overtimeAmount)),
    currency.format(sum((row) => row.otherAllowance)),
    currency.format(sum((row) => row.kasbonDeduction)),
    currency.format(sum((row) => row.otherDeduction)),
    currency.format(sum((row) => row.takeHomePay)),
    "",
  ];
}

function buildPayslipFromRow(row: EmployeePayrollRow, company: CompanySettings, key: string, paymentDate: string): Payslip {
  const [year, month] = key.split("-").map(Number);
  const now = new Date().toISOString();
  return {
    id: uid("slip"),
    slipNumber: `NPN/${year}/${String(month).padStart(2, "0")}/${row.employeeSnapshot.employeeId}`,
    employeeId: row.employeeId,
    employeeSnapshot: structuredClone(row.employeeSnapshot),
    companySnapshot: structuredClone(company),
    month,
    year,
    paymentDate,
    attendanceSummary: {
      expectedWorkdays: row.attendanceSummary.expectedWorkdays,
      presentDays: row.attendanceSummary.presentDays,
      absentDays: row.attendanceSummary.absentDays,
      overtimeApprovedCount: row.attendanceSummary.overtimeApprovedCount,
      overtimeApprovedMinutes: row.attendanceSummary.overtimeApprovedMinutes,
      deliveryDays: row.attendanceSummary.deliveryDays,
      holidayAttendanceCount: row.attendanceSummary.holidayAttendanceCount,
    },
    incomeLines: [
      { label: "Gaji pokok", amount: row.baseSalary },
      { label: "Uang makan", amount: row.mealTotal },
      { label: "Transport", amount: row.transportTotal },
      { label: "Komisi", amount: row.commissionInput },
      { label: "Bonus", amount: row.bonusInput },
      { label: "Lembur", amount: row.overtimeAmount },
      { label: "Allowance lain", amount: row.otherAllowance },
    ],
    deductionLines: [
      { label: "Kasbon / potongan", amount: row.kasbonDeduction },
      { label: "Potongan lain", amount: row.otherDeduction },
    ],
    totalIncome: row.totalIncome,
    totalDeduction: row.totalDeduction,
    takeHomePay: row.takeHomePay,
    notes: row.notes,
    createdAt: now,
    updatedAt: now,
  };
}

function SmallRow({ title, meta, badge }: { title: string; meta: string; badge: string }) {
  return <div className="small-row"><div><b>{title}</b><p>{meta}</p></div><StatusBadge status={badge} /></div>;
}

function Empty({ text }: { text: string }) {
  return <div className="empty">{text}</div>;
}

function FilterBar({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`filter-bar ${className}`}>{children}</div>;
}

function Modal({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  return <div className="modal-backdrop"><div className="modal"><div className="split"><h2>{title}</h2><button className="x-button" onClick={onClose}>Tutup</button></div>{children}</div></div>;
}

function ResponsiveTable({ headers, rows, footer, className = "" }: { headers: string[]; rows: (React.ReactNode[])[]; footer?: React.ReactNode[]; className?: string }) {
  return (
    <div className={`table-wrap ${className}`}>
      <table>
        <thead><tr>{headers.map((header) => <th key={header}>{header}</th>)}</tr></thead>
        <tbody>{rows.map((row, index) => <tr key={index}>{row.map((cell, cellIndex) => <td key={cellIndex} data-label={headers[cellIndex]}>{cell}</td>)}</tr>)}</tbody>
        {footer ? <tfoot><tr>{footer.map((cell, index) => <td key={index}>{cell}</td>)}</tr></tfoot> : null}
      </table>
      {!rows.length ? <Empty text="Belum ada data." /> : null}
    </div>
  );
}

function LineTable({ title, rows }: { title: string; rows: { label: string; amount: number }[] }) {
  return <div><h3>{title}</h3>{rows.map((row) => <Info key={row.label} label={row.label} value={currency.format(row.amount)} />)}</div>;
}

function CalendarCell({ dateKey, data }: { dateKey: string; data: AppData }) {
  const holiday = isHoliday(dateKey, data.workday);
  const override = isOverride(dateKey, data.workday);
  const expected = isExpectedWorkday(dateKey, data.workday);
  return <div className={`cal-cell ${holiday ? "holiday" : override ? "override" : expected ? "work" : "off"}`}><b>{Number(dateKey.slice(8))}</b><span>{override ? "Special" : holiday ? "Libur" : expected ? "Kerja" : "Off"}</span></div>;
}

function calendarCells(key: string) {
  const [year, month] = key.split("-").map(Number);
  const blanks = Array.from({ length: new Date(year, month - 1, 1).getDay() }, () => "");
  return [...blanks, ...monthDays(key)];
}

function initials(name: string) {
  return name.split(" ").filter(Boolean).slice(0, 3).map((word) => word[0]).join("").toUpperCase() || "NPN";
}

function resolveRange(preset: string, start: string, end: string) {
  const now = new Date();
  if (preset === "custom") return { start, end };
  if (preset === "today") {
    const key = todayKey(now);
    return { start: key, end: key };
  }
  if (preset === "week") {
    const first = new Date(now);
    first.setDate(now.getDate() - now.getDay());
    const last = new Date(first);
    last.setDate(first.getDate() + 6);
    return { start: todayKey(first), end: todayKey(last) };
  }
  return { start: monthKey(now) + "-01", end: monthDays(monthKey(now)).at(-1) || todayKey(now) };
}

function overtimeAmount(minutes: number, type: AttendanceRecord["overtimePaymentType"], rate: number) {
  if (type === "hourly") return Math.round((minutes / 60) * rate);
  return rate;
}
