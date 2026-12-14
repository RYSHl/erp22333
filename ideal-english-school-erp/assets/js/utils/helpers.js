// UI Helper utilities
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[c]));



// Standalone Barcode Generator (SVG fallback)
const generateBarcodeSvg = text => {
  let x = 0, rects = "";
  for (const ch of String(text)) {
    const c = ch.charCodeAt(0);
    for (let b = 6; b >= 0; b--) {
      const w = (c >> b & 1) ? 2.5 : 1.2;
      if (b % 2 === 0) rects += `<rect x="${x}" y="0" width="${w}" height="32" fill="#111"/>`;
      x += w + 1;
    }
    x += 3;
  }
  return `<svg viewBox="0 0 ${x} 32" width="100%" height="26" preserveAspectRatio="none">${rects}</svg>`;
};

// Compact standalone QR code generator
const qrCodeImg = text => {
  return `<div style="display:inline-block;padding:3px;background:#fff;border:1px solid #ddd;border-radius:3px">
    <img src="https://api.qrserver.com/v1/create-qr-code/?size=96x96&data=${encodeURIComponent(text)}" 
         onerror="this.onerror=null;this.parentElement.innerHTML=generateBarcodeSvg('${esc(text)}')" 
         style="width:58px;height:58px;display:block;" alt="QR">
  </div>`;
};

// Student Photo avatar generator
const studentAvatarHtml = (s, w = 90, h = 100) => {
  if (s && s.photo) {
    return `<img src="${s.photo}" style="width:${w}px;height:${h}px;object-fit:cover;border-radius:4px;border:1px solid #8ba4d0;" alt="${esc(s.name)}">`;
  }
  const initials = (s && s.name ? s.name.split(" ").map(x => x[0]).slice(0, 2).join("") : "IES").toUpperCase();
  return `<div style="width:${w}px;height:${h}px;background:linear-gradient(135deg,#e0e7ff,#c7d2fe);color:#3730a3;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:${w/3.2}px;border-radius:4px;border:1px solid #8ba4d0;">${initials}</div>`;
};


const hasPerm = (perm, classId) => {
  if (typeof sa_hasPermission === "function") {
    return sa_hasPermission(typeof currentView !== "undefined" ? currentView : "dash", perm, classId);
  }
  return true;
};

function guardActionPerm(perm = "edit", actionLabel = "perform this action", moduleKey = null) {
  const mod = moduleKey || (typeof currentView !== "undefined" && currentView ? currentView : "dash");
  const role = typeof currentRole === "string" ? currentRole : "";
  const isEmergencyLocked = Boolean(
    typeof S !== "undefined" && S && S.superadmin && S.superadmin.globalSettings && S.superadmin.globalSettings.emergencyLock
  );
  if (isEmergencyLocked && role !== "SuperAdmin") {
    if (typeof showToast === "function") {
      showToast(`Emergency Lockdown active: read-only mode prevents action (${actionLabel}).`, "warning");
    }
    return false;
  }
  if (typeof sa_hasPermission === "function" && !sa_hasPermission(mod, perm)) {
    if (typeof showToast === "function") {
      showToast(`Permission denied: '${perm}' access is restricted for ${actionLabel}.`, "warning");
    }
    return false;
  }
  return true;
}

function core_isSensitiveFinancialRestricted() {
  const role = typeof currentRole === "string" ? currentRole : "";
  if (role === "SuperAdmin" || role === "Admin") return false;
  return Boolean(
    typeof S !== "undefined" && S && S.superadmin && S.superadmin.globalSettings && S.superadmin.globalSettings.restrictSensitiveReports
  );
}

function core_renderGlobalBannerMarkup() {
  if (typeof S === "undefined" || !S || !S.superadmin) return "";
  const role = typeof currentRole === "string" ? currentRole : "";
  const gs = S.superadmin.globalSettings || {};
  const blocks = [];

  if (gs.emergencyLock) {
    blocks.push(`
      <div style="background: rgba(229, 83, 83, 0.12); border: 1px solid rgba(229, 83, 83, 0.45); border-left: 4px solid var(--danger); color: var(--text-main); border-radius: 10px; padding: 12px 16px; margin-bottom: 14px; display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap;">
        <div style="font-size: 13px; line-height: 1.4;">
          <b style="color: var(--danger);">&#128274; EMERGENCY READ-ONLY LOCKDOWN ACTIVE</b> &middot;
          ${role === "SuperAdmin"
            ? "Non-SuperAdmin write actions are currently suspended across the ERP."
            : "System edits, submissions, and fee/attendance mutations are temporarily locked by Super Admin."}
        </div>
        ${role === "SuperAdmin" && typeof navigateTo === "function"
          ? `<button class="btn btn-danger btn-sm" onclick="navigateTo('superadmin')">Manage Control Centre</button>`
          : ""}
      </div>
    `);
  }

  const gsAnns = Array.isArray(gs.systemAnnouncements) ? gs.systemAnnouncements : [];
  const topAnns = Array.isArray(S.superadmin.systemAnnouncements) ? S.superadmin.systemAnnouncements : [];
  const anns = [...gsAnns, ...topAnns];
  const matching = anns.filter(a => {
    if (!a || a.active === false) return false;
    const bodyText = String(a.text || a.msg || a.message || "").trim();
    if (!bodyText) return false;
    const t = String(a.targetRole || "All").trim().toLowerCase();
    if (!t || t === "all" || t === "all users" || role === "SuperAdmin" || role === "Admin") return true;
    if (t === "teachers" || t === "teacher") return role === "Teacher";
    if (t === "students" || t === "student" || t === "parent") return role === "Student" || role === "Parent";
    if (t === "staff") return !["Student", "Parent"].includes(role);
    return t === role.toLowerCase();
  });

  if (matching.length > 0) {
    const topAnn = matching[0];
    const bodyText = topAnn.text || topAnn.msg || topAnn.message || "";
    const prefixTitle = topAnn.title ? `<b>${esc(topAnn.title)}:</b> ` : "";
    blocks.push(`
      <div style="background: var(--bg-subtle-panel); border: 1px solid var(--border-subtle); border-left: 4px solid var(--info); color: var(--text-main); border-radius: 10px; padding: 12px 16px; margin-bottom: 16px; display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap;">
        <div style="font-size: 13px; line-height: 1.45;">
          <span class="badge badge-info" style="font-size: 10px; margin-right: 6px;">SYSTEM ANNOUNCEMENT</span>
          ${prefixTitle}${esc(bodyText)}
          ${topAnn.targetRole ? `<small style="color: var(--text-muted); margin-left: 8px;">(Target: ${esc(topAnn.targetRole)})</small>` : ""}
          ${topAnn.time ? `<small style="color: var(--text-muted); margin-left: 8px;">&middot; ${esc(topAnn.time)}</small>` : ""}
        </div>
        ${role === "SuperAdmin" && typeof sa_clearAnnouncement === "function"
          ? `<button class="btn btn-outline btn-sm" onclick="sa_clearAnnouncement('${esc(topAnn.id || "")}')">Dismiss</button>`
          : ""}
      </div>
    `);
  }

  return blocks.join("");
}


// ==========================================
// DYNAMIC CLASS-WISE FEE STRUCTURE ENGINE
// ==========================================
function _iesTierMap(e, p, m, h) {
  return {
    "Nursery": e, "LKG": e, "UKG": e,
    "1": p, "2": p, "3": p, "4": p, "5": p,
    "6": m, "7": m, "8": m,
    "9": h, "10": h
  };
}

const DEFAULT_ADMISSION_FEE_ITEMS = [
  { id: "tuition",     name: "Tuition Fee (April)",       frequency: "Monthly",       locked: true, amounts: _iesTierMap(350, 450, 550, 700) },
  { id: "admission",   name: "Admission Fee",             frequency: "Annual / Once", locked: true, amounts: _iesTierMap(2000, 2200, 2500, 2800) },
  { id: "development", name: "Development Fee",           frequency: "Annual / Once", amounts: _iesTierMap(700, 800, 900, 1000) },
  { id: "readmission", name: "Re-admission Fee",          frequency: "Annual / Once", amounts: _iesTierMap(500, 600, 700, 800) },
  { id: "exam",        name: "Examination Fee (Annual)",  frequency: "Annual / Once", amounts: _iesTierMap(600, 650, 700, 800) },
  { id: "sports",      name: "Game & Sports Fee",         frequency: "Annual / Once", amounts: _iesTierMap(150, 200, 250, 300) },
  { id: "cultural",    name: "Cultural Fee",              frequency: "Annual / Once", amounts: _iesTierMap(150, 200, 250, 300) },
  { id: "electricity", name: "Electricity / Generator",   frequency: "Annual / Once", amounts: _iesTierMap(150, 180, 200, 250) },
  { id: "diary",       name: "Report Card & Diary",       frequency: "Annual / Once", amounts: _iesTierMap(100, 120, 150, 180) },
  { id: "idbadge",     name: "School ID & Badge",         frequency: "Annual / Once", amounts: _iesTierMap(100, 100, 100, 100) },
  { id: "labcess",     name: "Tuition / Lab Cess",        frequency: "Annual / Once", amounts: _iesTierMap(100, 100, 120, 150) },
  { id: "misc",        name: "Miscellaneous",             frequency: "Annual / Once", amounts: _iesTierMap(400, 450, 500, 600) }
];

const DEFAULT_RENEWAL_FEE_ITEMS = [
  { id: "tuition",       name: "Tuition Fee (April)",    frequency: "Monthly",       locked: true, amounts: { "Nursery": 250, "LKG": 250, "UKG": 250, "1": 270, "2": 270, "3": 270, "4": 370, "5": 400, "6": 400, "7": 400, "8": 450, "9": 650, "10": 650 } },
  { id: "admission",     name: "Admission Fee",          frequency: "Annual / Once", locked: true, amounts: _iesTierMap(0, 0, 0, 0) },
  { id: "development",   name: "Development Fees",       frequency: "Annual / Once", amounts: { "Nursery": 790, "LKG": 790, "UKG": 790, "1": 790, "2": 790, "3": 790, "4": 790, "5": 790, "6": 790, "7": 810, "8": 810, "9": 810, "10": 810 } },
  { id: "establishment", name: "Establishment Fees",     frequency: "Annual / Once", amounts: _iesTierMap(740, 740, 740, 740) },
  { id: "exam",          name: "Examination Fees",       frequency: "Annual / Once", amounts: { "Nursery": 660, "LKG": 660, "UKG": 660, "1": 700, "2": 700, "3": 700, "4": 720, "5": 720, "6": 720, "7": 720, "8": 720, "9": 720, "10": 720 } },
  { id: "sports",        name: "Game & Sports Fees",     frequency: "Annual / Once", amounts: { "Nursery": 150, "LKG": 150, "UKG": 150, "1": 150, "2": 150, "3": 150, "4": 150, "5": 160, "6": 160, "7": 180, "8": 180, "9": 180, "10": 180 } },
  { id: "cultural",      name: "Cultural Fees",          frequency: "Annual / Once", amounts: _iesTierMap(150, 150, 150, 150) },
  { id: "electricity",   name: "Electricity Charges",    frequency: "Annual / Once", amounts: _iesTierMap(110, 110, 110, 110) },
  { id: "puja",          name: "Saraswati Puja",         frequency: "Annual / Once", amounts: _iesTierMap(100, 100, 100, 100) },
  { id: "diary",         name: "School Diary",           frequency: "Annual / Once", amounts: _iesTierMap(100, 100, 100, 100) },
  { id: "online",        name: "Online Fees",            frequency: "Annual / Once", amounts: _iesTierMap(400, 400, 400, 400) },
  { id: "generator",     name: "Generator",              frequency: "Annual / Once", amounts: _iesTierMap(100, 100, 100, 100) },
  { id: "misc",          name: "Misc",                   frequency: "Annual / Once", amounts: { "Nursery": 400, "LKG": 400, "UKG": 400, "1": 420, "2": 420, "3": 420, "4": 450, "5": 470, "6": 470, "7": 490, "8": 490, "9": 490, "10": 490 } }
];

function cloneDefaultFeeItems(type) {
  const src = type === "renewal" ? DEFAULT_RENEWAL_FEE_ITEMS : DEFAULT_ADMISSION_FEE_ITEMS;
  return src.map(item => ({
    id: item.id,
    name: item.name,
    frequency: item.frequency,
    locked: Boolean(item.locked),
    amounts: Object.assign({}, item.amounts)
  }));
}

function ensureFeeSchedules() {
  if (typeof S === "undefined" || !S || !S.cfg) return null;
  if (!S.cfg.fee) S.cfg.fee = { e: 350, p: 450, m: 550, h: 700 };

  let changed = false;
  if (!S.cfg.feeSchedules || typeof S.cfg.feeSchedules !== "object") {
    S.cfg.feeSchedules = {
      admission: cloneDefaultFeeItems("admission"),
      renewal: cloneDefaultFeeItems("renewal")
    };
    // Seed initial tuition row from any previously saved tier fees in S.cfg.fee
    const tuitionRow = S.cfg.feeSchedules.admission.find(it => it.id === "tuition");
    if (tuitionRow) {
      tuitionRow.amounts = _iesTierMap(
        Number(S.cfg.fee.e) || 350,
        Number(S.cfg.fee.p) || 450,
        Number(S.cfg.fee.m) || 550,
        Number(S.cfg.fee.h) || 700
      );
    }
    changed = true;
  }

  ["admission", "renewal"].forEach(type => {
    if (!Array.isArray(S.cfg.feeSchedules[type]) || !S.cfg.feeSchedules[type].length) {
      S.cfg.feeSchedules[type] = cloneDefaultFeeItems(type);
      changed = true;
    } else {
      S.cfg.feeSchedules[type].forEach(item => {
        if (item.id === "tuition" && /^Tuition Fee \((?:Monthly|Jan\/Feb monthly)\)$/i.test(String(item.name || "").trim())) {
          item.name = "Tuition Fee (April)";
          changed = true;
        }
        if (!item.amounts || typeof item.amounts !== "object") {
          item.amounts = {};
          changed = true;
        }
        CLS.forEach(c => {
          if (item.amounts[c] === undefined || item.amounts[c] === null || isNaN(Number(item.amounts[c]))) {
            item.amounts[c] = Number(item.amounts["1"]) || 0;
            changed = true;
          }
        });
      });
    }
  });

  if (changed && typeof saveState === "function") {
    try { saveState(); } catch (e) {}
  }
  return S.cfg.feeSchedules;
}

function getFeeScheduleItems(type) {
  const scheduleType = type === "renewal" ? "renewal" : "admission";
  const schedules = ensureFeeSchedules();
  if (schedules && Array.isArray(schedules[scheduleType])) {
    return schedules[scheduleType];
  }
  return cloneDefaultFeeItems(scheduleType);
}

function getClassFeeSummary(cls, type) {
  const scheduleType = type === "renewal" ? "renewal" : "admission";
  const clsKey = CLS.includes(String(cls)) ? String(cls) : "1";
  const list = getFeeScheduleItems(scheduleType);

  const items = list.map(item => ({
    id: item.id,
    name: item.name,
    frequency: item.frequency === "Monthly" ? "Monthly" : "Annual / Once",
    locked: Boolean(item.locked),
    amount: Math.max(0, Number(item.amounts && item.amounts[clsKey]) || 0)
  }));

  const tuitionItem = items.find(i => i.id === "tuition") || items.find(i => i.frequency === "Monthly");
  const admissionItem = items.find(i => i.id === "admission");
  const monthlyTotal = items.filter(i => i.frequency === "Monthly").reduce((sum, i) => sum + i.amount, 0);
  const annualOnceTotal = items.filter(i => i.frequency !== "Monthly").reduce((sum, i) => sum + i.amount, 0);

  return {
    cls: clsKey,
    type: scheduleType,
    items,
    monthlyTuition: tuitionItem ? tuitionItem.amount : 0,
    admissionFee: admissionItem ? admissionItem.amount : 0,
    monthlyTotal,
    annualOnceTotal,
    totalAnnualCost: monthlyTotal + annualOnceTotal,
    firstVoucherAmount: (tuitionItem ? tuitionItem.amount : 0) + (admissionItem ? admissionItem.amount : 0)
  };
}

function syncTierConfigFromSchedules() {
  if (typeof S === "undefined" || !S || !S.cfg) return;
  const schedules = ensureFeeSchedules();
  if (!schedules) return;
  const adm = schedules.admission || [];
  const tItem = adm.find(i => i.id === "tuition") || adm.find(i => i.frequency === "Monthly");
  if (!tItem || !tItem.amounts) return;
  S.cfg.fee = {
    e: Math.max(0, Number(tItem.amounts["Nursery"]) || 350),
    p: Math.max(0, Number(tItem.amounts["1"]) || 450),
    m: Math.max(0, Number(tItem.amounts["6"]) || 550),
    h: Math.max(0, Number(tItem.amounts["9"]) || 700)
  };
}

// Fee rate calculator by class (supports individual per-class tuition rates)
const getMonthlyFee = c => {
  if (typeof S !== "undefined" && S && S.cfg && S.cfg.feeSchedules && Array.isArray(S.cfg.feeSchedules.admission)) {
    const clsKey = CLS.includes(String(c)) ? String(c) : "1";
    const tItem = S.cfg.feeSchedules.admission.find(i => i.id === "tuition")
      || S.cfg.feeSchedules.admission.find(i => i.frequency === "Monthly");
    if (tItem && tItem.amounts && tItem.amounts[clsKey] !== undefined) {
      return Math.max(0, Number(tItem.amounts[clsKey]) || 0);
    }
  }
  const f = (typeof S !== "undefined" && S && S.cfg && S.cfg.fee) || { e: 350, p: 450, m: 550, h: 700 };
  if (["Nursery", "LKG", "UKG"].includes(c)) return f.e;
  const num = parseInt(c, 10);
  if (num <= 5) return f.p;
  if (num <= 8) return f.m;
  return f.h;
};

// ==========================================
// ACADEMIC CALENDAR (APRIL - MARCH) & LATE FINE ENGINE
// Rule: School year runs April -> March next year.
// Unpaid monthly fee incurs Rs. 20 fine on the 10th of the following month,
// adding Rs. 20 every subsequent month on the 10th until paid.
// ==========================================
const IES_LATE_FINE_PER_MONTH = 20;
const IES_LATE_FINE_DUE_DAY = 10;
const IES_MONTH_FULL_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];
const IES_MONTH_SHORT_NAMES = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
];

function getAcademicSessionStartYear(asOfDateStr = null) {
  const rawSess = (typeof S !== "undefined" && S && S.cfg && S.cfg.session)
    ? String(S.cfg.session)
    : (typeof AY !== "undefined" ? String(AY) : "");
  const m = rawSess.match(/^(\d{4})/);
  if (m) return parseInt(m[1], 10);
  const dt = (asOfDateStr && /^\d{4}-\d{2}-\d{2}$/.test(asOfDateStr))
    ? asOfDateStr
    : (typeof today === "function" ? today() : iesGetSchoolIsoDate());
  const [y, mo] = dt.split("-").map(n => parseInt(n, 10));
  return mo >= 4 ? y : y - 1;
}

function getAcademicSessionMonths(startYearOverride = null) {
  const startYear = Number.isInteger(startYearOverride)
    ? startYearOverride
    : getAcademicSessionStartYear();
  const months = [];
  for (let i = 0; i < 12; i++) {
    const monthNum = ((3 + i) % 12) + 1; // 4..12, then 1..3
    const yearNum = monthNum >= 4 ? startYear : startYear + 1;
    const ym = `${yearNum}-${String(monthNum).padStart(2, "0")}`;
    const nextMonthNum = monthNum === 12 ? 1 : monthNum + 1;
    const nextYearNum = monthNum === 12 ? yearNum + 1 : yearNum;
    const dueCutoffDate = `${nextYearNum}-${String(nextMonthNum).padStart(2, "0")}-${String(IES_LATE_FINE_DUE_DAY).padStart(2, "0")}`;
    months.push({
      ym,
      year: yearNum,
      month: monthNum,
      label: `${IES_MONTH_FULL_NAMES[monthNum - 1]} ${yearNum}`,
      short: `${IES_MONTH_SHORT_NAMES[monthNum - 1]} ${yearNum}`,
      dueCutoffDate
    });
  }
  return months;
}

function formatAcademicFeeMonthLabel(ym, short = false) {
  const m = String(ym || "").trim().match(/^(\d{4})-(\d{2})$/);
  if (!m) return String(ym || "-");
  const y = parseInt(m[1], 10);
  const mo = parseInt(m[2], 10);
  if (mo < 1 || mo > 12) return String(ym);
  return `${(short ? IES_MONTH_SHORT_NAMES : IES_MONTH_FULL_NAMES)[mo - 1]} ${y}`;
}

function getLateFineConfig() {
  const cfg = (typeof S !== "undefined" && S && S.cfg) ? S.cfg : {};
  const finePerMonth = Math.max(0, Number(cfg.lateFinePerMonth ?? IES_LATE_FINE_PER_MONTH) || IES_LATE_FINE_PER_MONTH);
  const dueDay = Math.min(28, Math.max(1, Number(cfg.lateFineDueDay ?? IES_LATE_FINE_DUE_DAY) || IES_LATE_FINE_DUE_DAY));
  return { finePerMonth, dueDay };
}

function calculateLateFineForMonth(feeYm, asOfDateStr = null) {
  const { finePerMonth, dueDay } = getLateFineConfig();
  const ymMatch = String(feeYm || "").trim().match(/^(\d{4})-(\d{2})$/);
  if (!ymMatch) {
    return { fine: 0, overdueMonths: 0, finePerMonth, dueDay, cutoffDate: null };
  }
  const uYear = parseInt(ymMatch[1], 10);
  const uMonth = parseInt(ymMatch[2], 10);
  const asOf = (asOfDateStr && /^\d{4}-\d{2}-\d{2}$/.test(String(asOfDateStr).trim()))
    ? String(asOfDateStr).trim()
    : (typeof today === "function" ? today() : iesGetSchoolIsoDate());
  const [cYear, cMonth, cDay] = asOf.split("-").map(n => parseInt(n, 10));

  const nextM = uMonth === 12 ? 1 : uMonth + 1;
  const nextY = uMonth === 12 ? uYear + 1 : uYear;
  const cutoffDate = `${nextY}-${String(nextM).padStart(2, "0")}-${String(dueDay).padStart(2, "0")}`;

  const monthsDiff = (cYear - uYear) * 12 + (cMonth - uMonth);
  const overdueMonths = monthsDiff <= 0 ? 0 : Math.max(0, monthsDiff - (cDay < dueDay ? 1 : 0));
  return {
    fine: overdueMonths * finePerMonth,
    overdueMonths,
    finePerMonth,
    dueDay,
    cutoffDate
  };
}

function _iesGetDaysInMonth(year, month) {
  return new Date(year, month, 0).getDate();
}

function _iesGetSessionKey(startYearOverride = null) {
  const startYear = Number.isInteger(startYearOverride)
    ? startYearOverride
    : getAcademicSessionStartYear();
  return `${startYear}-${String((startYear + 1) % 100).padStart(2, "0")}`;
}

function _iesGetStudentAnnualFeeAmount(s) {
  if (!s || s.fundingType === "rte") return 0;
  const schedType = s.admType === "renewal" ? "renewal" : "admission";
  if (typeof getClassFeeSummary === "function") {
    const sum = getClassFeeSummary(s.cls, schedType);
    if (sum && typeof sum.annualOnceTotal === "number") {
      return Math.max(0, Number(sum.annualOnceTotal) || 0);
    }
  }
  return 0;
}

function _iesFormatDMYStrict(isoDateStr) {
  const clean = String(isoDateStr || "").trim();
  const m = clean.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return clean;
  return `${m[3]}-${m[2]}-${m[1]}`;
}

function getStudentUnpaidMonths(s, asOfDateStr = null) {
  if (!s || s.fundingType === "rte") return [];
  if (s.feeLedger && s.feeLedger.months) {
    const sessionMonths = getAcademicSessionMonths();
    const billed = (s.feeLedger.billedMonths && typeof s.feeLedger.billedMonths === "object")
      ? s.feeLedger.billedMonths
      : {};
    const unitFee = (typeof getMonthlyFee === "function" ? getMonthlyFee(s.cls) : 450) || 450;
    const asOf = (asOfDateStr && /^\d{4}-\d{2}-\d{2}$/.test(String(asOfDateStr).trim()))
      ? String(asOfDateStr).trim()
      : (typeof today === "function" ? today() : iesGetSchoolIsoDate());
    const currentYm = asOf.slice(0, 7);
    const out = [];
    sessionMonths.forEach(m => {
      const e = s.feeLedger.months[m.ym];
      const settled = (Number(e && e.paid) || 0) + (Number(e && e.discount) || 0);
      const rem = Math.max(0, unitFee - settled);
      if (rem > 0 && (billed[m.ym] || m.ym < currentYm)) {
        out.push(m.ym);
      }
    });
    return out;
  }
  if ((Number(s.due) || 0) <= 0) return [];
  if (Array.isArray(s.unpaidMonths) && s.unpaidMonths.length > 0) {
    return [...new Set(
      s.unpaidMonths
        .map(x => String(x || "").trim())
        .filter(x => /^\d{4}-\d{2}$/.test(x))
    )].sort();
  }
  const sessionMonths = getAcademicSessionMonths();
  const asOf = (asOfDateStr && /^\d{4}-\d{2}-\d{2}$/.test(String(asOfDateStr).trim()))
    ? String(asOfDateStr).trim()
    : (typeof today === "function" ? today() : iesGetSchoolIsoDate());
  const currentYm = asOf.slice(0, 7);
  let refIdx = sessionMonths.findIndex(m => m.ym === currentYm);
  if (refIdx < 0) {
    refIdx = currentYm < sessionMonths[0].ym ? 0 : sessionMonths.length - 1;
  }
  const unitFee = (typeof getMonthlyFee === "function" ? getMonthlyFee(s.cls) : 450) || 450;
  const mCount = Math.min(12, Math.max(1, Math.round((Number(s.due) || 0) / unitFee)));
  const endIdx = refIdx > 0 ? refIdx - 1 : 0;
  const startIdx = Math.max(0, endIdx - mCount + 1);
  return sessionMonths.slice(startIdx, endIdx + 1).map(m => m.ym);
}

function ensureStudentUnpaidMonths(s, asOfDateStr = null) {
  if (!s || typeof s !== "object") return [];
  if (s.fundingType === "rte") {
    s.unpaidMonths = [];
    return s.unpaidMonths;
  }
  if (s.feeLedger && s.feeLedger.months) {
    s.unpaidMonths = getStudentUnpaidMonths(s, asOfDateStr);
    return s.unpaidMonths;
  }
  if ((Number(s.due) || 0) <= 0) {
    s.unpaidMonths = [];
    return s.unpaidMonths;
  }
  if (!Array.isArray(s.unpaidMonths) || s.unpaidMonths.length === 0) {
    s.unpaidMonths = getStudentUnpaidMonths(s, asOfDateStr);
  } else {
    s.unpaidMonths = [...new Set(
      s.unpaidMonths
        .map(x => String(x || "").trim())
        .filter(x => /^\d{4}-\d{2}$/.test(x))
    )].sort();
  }
  return s.unpaidMonths;
}

function ensureStudentFeeYearLedger(s, asOfDateStr = null) {
  if (!s || typeof s !== "object") return null;
  const startYear = getAcademicSessionStartYear(asOfDateStr);
  const sessKey = _iesGetSessionKey(startYear);
  const sessionMonths = getAcademicSessionMonths(startYear);
  const unitFee = s.fundingType === "rte" ? 0 : ((typeof getMonthlyFee === "function" ? getMonthlyFee(s.cls) : 450) || 450);
  const annualFee = _iesGetStudentAnnualFeeAmount(s);
  const asOf = (asOfDateStr && /^\d{4}-\d{2}-\d{2}$/.test(String(asOfDateStr).trim()))
    ? String(asOfDateStr).trim()
    : (typeof today === "function" ? today() : iesGetSchoolIsoDate());
  const currentYm = asOf.slice(0, 7);

  if (s.feeLedger && typeof s.feeLedger === "object" && s.feeLedger.session === sessKey && s.feeLedger.months) {
    if (!s.feeLedger.annual || typeof s.feeLedger.annual !== "object") {
      s.feeLedger.annual = { paid: annualFee, discount: 0, clearedOn: `${startYear}-04-13` };
    }
    if (!s.feeLedger.fines || typeof s.feeLedger.fines !== "object") {
      s.feeLedger.fines = {};
    }
    if (!s.feeLedger.billedMonths || typeof s.feeLedger.billedMonths !== "object") {
      s.feeLedger.billedMonths = {};
    }
    sessionMonths.forEach(m => {
      if (!s.feeLedger.months[m.ym] || typeof s.feeLedger.months[m.ym] !== "object") {
        s.feeLedger.months[m.ym] = { paid: 0, discount: 0, clearedOn: null };
      }
    });
    return s.feeLedger;
  }

  // First-time initialization from legacy s.due & s.unpaidMonths
  const unpaidSet = new Set(getStudentUnpaidMonths(s, asOf));
  const monthsObj = {};
  const billedObj = {};
  const initDue = s.fundingType === "rte" ? 0 : Math.max(0, Number(s.due) || 0);

  // Check if annual fee is pending (only if explicitly flagged; otherwise admission/renewal annual was cleared at start)
  const annualCleared = s.fundingType === "rte"
    ? { paid: 0, discount: 0, clearedOn: `${startYear}-04-13` }
    : (s.annualFeePending
      ? { paid: 0, discount: 0, clearedOn: null }
      : { paid: annualFee, discount: 0, clearedOn: `${startYear}-04-13` });

  // Match initial unpaid months precisely against s.due
  const sortedUnpaid = [...unpaidSet].sort();
  let remainingUnpaidPrincipal = initDue;
  const perMonthRemaining = {};
  for (let i = sortedUnpaid.length - 1; i >= 0; i--) {
    const ym = sortedUnpaid[i];
    const owed = Math.min(unitFee, Math.max(0, remainingUnpaidPrincipal));
    perMonthRemaining[ym] = owed;
    remainingUnpaidPrincipal = Math.max(0, remainingUnpaidPrincipal - owed);
  }

  sessionMonths.forEach(m => {
    if (s.fundingType === "rte") {
      monthsObj[m.ym] = { paid: 0, discount: 0, clearedOn: `${startYear}-04-13` };
      return;
    }
    if (unpaidSet.has(m.ym)) {
      billedObj[m.ym] = true;
      const owed = perMonthRemaining[m.ym] !== undefined ? perMonthRemaining[m.ym] : unitFee;
      const prePaid = Math.max(0, unitFee - owed);
      monthsObj[m.ym] = { paid: prePaid, discount: 0, clearedOn: prePaid >= unitFee ? asOf : null };
    } else if (m.ym < currentYm) {
      // Already settled past months in current Apr-Mar session
      monthsObj[m.ym] = { paid: unitFee, discount: 0, clearedOn: `${m.ym}-10` };
    } else {
      // Open/upcoming months (current & future through March next year) available to pay
      monthsObj[m.ym] = { paid: 0, discount: 0, clearedOn: null };
    }
  });

  s.feeLedger = {
    session: sessKey,
    annual: annualCleared,
    months: monthsObj,
    fines: {},
    billedMonths: billedObj
  };
  return s.feeLedger;
}

function buildStudentFeeYearStatement(s, asOfDateStr = null) {
  const startYear = getAcademicSessionStartYear(asOfDateStr);
  const sessKey = _iesGetSessionKey(startYear);
  const sessionMonths = getAcademicSessionMonths(startYear);
  const asOf = (asOfDateStr && /^\d{4}-\d{2}-\d{2}$/.test(String(asOfDateStr).trim()))
    ? String(asOfDateStr).trim()
    : (typeof today === "function" ? today() : iesGetSchoolIsoDate());
  const currentYm = asOf.slice(0, 7);

  if (!s || typeof s !== "object") {
    return { session: sessKey, rows: [], totalFee: 0, totalFine: 0, totalPaid: 0, totalDiscount: 0, totalPayable: 0, billedPrincipalDue: 0, billedFineDue: 0 };
  }

  const ledger = ensureStudentFeeYearLedger(s, asOf);
  const isRTE = s.fundingType === "rte";
  const unitFee = isRTE ? 0 : ((typeof getMonthlyFee === "function" ? getMonthlyFee(s.cls) : 450) || 450);
  const annualFee = isRTE ? 0 : _iesGetStudentAnnualFeeAmount(s);
  const billed = (ledger && ledger.billedMonths) ? ledger.billedMonths : {};

  const rows = [];

  // 1. Annual / Admission Fee row
  const annEntry = ledger.annual || { paid: 0, discount: 0, clearedOn: null };
  const annPaid = Math.max(0, Number(annEntry.paid) || 0);
  const annDisc = Math.max(0, Number(annEntry.discount) || 0);
  const annRem = isRTE ? 0 : Math.max(0, annualFee - annPaid - annDisc);
  const annLabel = s.admType === "renewal" ? "Annual Renewal Fee (Annually)" : "Admission Fee (Annually)";
  rows.push({
    key: "annual",
    kind: "annual",
    ym: null,
    particular: annLabel,
    tenure: `01.04.${startYear} - 31.03.${startYear + 1}`,
    dueDateIso: `${startYear}-05-01`,
    dueDateDisplay: `01-05-${startYear}`,
    total: annualFee,
    paid: annPaid,
    discount: annDisc,
    adjustedTotal: annPaid + annDisc,
    remaining: annRem,
    cleared: isRTE || (annualFee > 0 ? annRem <= 0 : true),
    clearedOn: annEntry.clearedOn || null,
    clearedOnDisplay: annEntry.clearedOn ? _iesFormatDMYStrict(annEntry.clearedOn) : null,
    isBilledDue: Boolean(s.annualFeePending) && annRem > 0
  });

  // 2. 12 Monthly Tuition Rows (April -> March) + Automatic Late Fine Sub-rows
  sessionMonths.forEach(m => {
    const mEntry = (ledger.months && ledger.months[m.ym]) || { paid: 0, discount: 0, clearedOn: null };
    const mPaid = Math.max(0, Number(mEntry.paid) || 0);
    const mDisc = Math.max(0, Number(mEntry.discount) || 0);
    const mRem = isRTE ? 0 : Math.max(0, unitFee - mPaid - mDisc);
    const lastDay = _iesGetDaysInMonth(m.year, m.month);
    const mm = String(m.month).padStart(2, "0");
    const nextM = m.month === 12 ? 1 : m.month + 1;
    const nextY = m.month === 12 ? m.year + 1 : m.year;
    const dueIso = `${nextY}-${String(nextM).padStart(2, "0")}-${String(getLateFineConfig().dueDay).padStart(2, "0")}`;
    const fullMonthName = IES_MONTH_FULL_NAMES[m.month - 1];
    const isCleared = isRTE || mRem <= 0;
    const isBilledMonth = Boolean(billed[m.ym]) || m.ym < currentYm;

    rows.push({
      key: `month_${m.ym}`,
      kind: "month",
      ym: m.ym,
      particular: `Tuition Fee (${fullMonthName}${m.year})`,
      tenure: `01.${mm}.${m.year} - ${String(lastDay).padStart(2, "0")}.${mm}.${m.year}`,
      dueDateIso: dueIso,
      dueDateDisplay: _iesFormatDMYStrict(dueIso),
      total: unitFee,
      paid: mPaid,
      discount: mDisc,
      adjustedTotal: mPaid + mDisc,
      remaining: mRem,
      cleared: isCleared,
      clearedOn: mEntry.clearedOn || null,
      clearedOnDisplay: mEntry.clearedOn ? _iesFormatDMYStrict(mEntry.clearedOn) : null,
      isBilledDue: mRem > 0 && isBilledMonth
    });

    // Dynamic or historical Late Fine row directly below this month
    const fineHist = (ledger.fines && ledger.fines[m.ym]) ? ledger.fines[m.ym] : null;
    const finePaid = fineHist ? Math.max(0, Number(fineHist.paid) || 0) : 0;
    const fineDisc = fineHist ? Math.max(0, Number(fineHist.discount) || 0) : 0;
    const fineCalc = !isRTE && mRem > 0
      ? calculateLateFineForMonth(m.ym, asOf)
      : { fine: 0, overdueMonths: 0, finePerMonth: getLateFineConfig().finePerMonth, dueDay: getLateFineConfig().dueDay, cutoffDate: dueIso };

    const settledFineSoFar = finePaid + fineDisc;
    const frozenTotal = fineHist && fineHist.frozenTotal !== undefined ? Number(fineHist.frozenTotal) || 0 : 0;
    const fineTotal = mRem > 0
      ? Math.max(fineCalc.fine, settledFineSoFar)
      : Math.max(frozenTotal, settledFineSoFar);

    if (!isRTE && (fineTotal > 0 || settledFineSoFar > 0)) {
      const fineRem = Math.max(0, fineTotal - settledFineSoFar);
      const fineCleared = fineRem <= 0;
      rows.push({
        key: `fine_${m.ym}`,
        kind: "fine",
        ym: m.ym,
        particular: `Tuition Fee ${fullMonthName}${m.year} (Fine)`,
        tenure: `Fine @ ${getLateFineConfig().finePerMonth.toFixed(2)}`,
        dueDateIso: dueIso,
        dueDateDisplay: "",
        total: fineTotal,
        paid: finePaid,
        discount: fineDisc,
        adjustedTotal: settledFineSoFar,
        remaining: fineRem,
        cleared: fineCleared,
        clearedOn: (fineHist && fineHist.clearedOn) || (fineCleared ? mEntry.clearedOn : null),
        clearedOnDisplay: (fineHist && fineHist.clearedOn)
          ? _iesFormatDMYStrict(fineHist.clearedOn)
          : (fineCleared && mEntry.clearedOn ? _iesFormatDMYStrict(mEntry.clearedOn) : null),
        overdueMonths: fineCalc.overdueMonths || Math.round(fineTotal / (getLateFineConfig().finePerMonth || 20)),
        isBilledDue: fineRem > 0
      });
    }
  });

  let totalFee = 0;
  let totalFine = 0;
  let totalPaid = 0;
  let totalDiscount = 0;
  let totalPayable = 0;
  let billedPrincipalDue = 0;
  let billedFineDue = 0;

  rows.forEach(r => {
    if (r.kind === "fine") {
      totalFine += r.total;
      if (r.remaining > 0) billedFineDue += r.remaining;
    } else {
      totalFee += r.total;
      if (r.isBilledDue && r.remaining > 0) billedPrincipalDue += r.remaining;
    }
    totalPaid += r.paid;
    totalDiscount += r.discount;
    totalPayable += r.remaining;
  });

  return {
    session: sessKey,
    asOfDate: asOf,
    rows,
    totalFee,
    totalFine,
    totalGrand: totalFee + totalFine,
    totalPaid,
    totalDiscount,
    totalAdjusted: totalPaid + totalDiscount,
    totalPayable,
    billedPrincipalDue,
    billedFineDue
  };
}

function syncStudentDueFromFeeLedger(s, asOfDateStr = null) {
  if (!s || typeof s !== "object") return 0;
  if (s.fundingType === "rte") {
    s.due = 0;
    s.unpaidMonths = [];
    return 0;
  }
  const stmt = buildStudentFeeYearStatement(s, asOfDateStr);
  const unpaidBilledMonths = [];
  let principalDue = 0;
  stmt.rows.forEach(r => {
    if (r.kind === "annual" && r.isBilledDue && r.remaining > 0) {
      principalDue += r.remaining;
    } else if (r.kind === "month" && r.isBilledDue && r.remaining > 0) {
      principalDue += r.remaining;
      if (r.ym) unpaidBilledMonths.push(r.ym);
    }
  });
  s.due = Math.max(0, Math.round(principalDue));
  s.unpaidMonths = unpaidBilledMonths.sort();
  return s.due;
}

function calculateStudentLateFine(s, asOfDateStr = null) {
  const { finePerMonth, dueDay } = getLateFineConfig();
  if (!s || s.fundingType === "rte") {
    return {
      fine: 0,
      overdueMonths: 0,
      unpaidMonths: [],
      earliestYm: null,
      finePerMonth,
      dueDay,
      cutoffDate: null,
      summaryText: "No pending fee dues"
    };
  }
  const stmt = buildStudentFeeYearStatement(s, asOfDateStr);
  const unpaidMonths = getStudentUnpaidMonths(s, asOfDateStr);
  const fineRows = stmt.rows.filter(r => r.kind === "fine" && r.remaining > 0);
  const totalFine = fineRows.reduce((sum, r) => sum + r.remaining, 0);
  const totalOverdueSteps = fineRows.reduce((sum, r) => sum + (r.overdueMonths || 0), 0);

  if (!unpaidMonths.length && totalFine <= 0) {
    return {
      fine: 0,
      overdueMonths: 0,
      unpaidMonths: [],
      earliestYm: null,
      finePerMonth,
      dueDay,
      cutoffDate: null,
      summaryText: "No pending fee dues"
    };
  }

  const earliestYm = (fineRows[0] && fineRows[0].ym) || unpaidMonths[0] || null;
  const earliestCalc = earliestYm ? calculateLateFineForMonth(earliestYm, asOfDateStr) : { cutoffDate: null };
  const cutoffFormatted = earliestCalc.cutoffDate
    ? (typeof iesFormatDateDMY === "function" ? iesFormatDateDMY(earliestCalc.cutoffDate, earliestCalc.cutoffDate) : earliestCalc.cutoffDate)
    : "-";
  const earliestLabel = earliestYm ? formatAcademicFeeMonthLabel(earliestYm, true) : "-";
  const summaryText = totalFine > 0
    ? `${earliestLabel} overdue past ${cutoffFormatted} (${totalOverdueSteps} mo fine × Rs. ${finePerMonth})`
    : `Grace period until ${cutoffFormatted} (Rs. ${finePerMonth}/mo thereafter)`;

  return {
    fine: totalFine,
    overdueMonths: totalOverdueSteps,
    unpaidMonths,
    earliestYm,
    finePerMonth,
    dueDay,
    cutoffDate: earliestCalc.cutoffDate,
    summaryText
  };
}

function settleStudentUnpaidMonthsAfterPayment(s, principalPaid, settleDateStr = null) {
  if (!s || typeof s !== "object") return;
  const paidAmt = Math.max(0, Number(principalPaid) || 0);
  const dt = (settleDateStr && /^\d{4}-\d{2}-\d{2}$/.test(String(settleDateStr).trim()))
    ? String(settleDateStr).trim()
    : (typeof today === "function" ? today() : iesGetSchoolIsoDate());
  const stmt = buildStudentFeeYearStatement(s, dt);
  const ledger = s.feeLedger;
  if (!ledger || paidAmt <= 0) {
    syncStudentDueFromFeeLedger(s, dt);
    return;
  }
  let left = paidAmt;
  // Settle billed due items first, then remaining open months in order
  const orderedRows = [
    ...stmt.rows.filter(r => r.kind !== "fine" && r.isBilledDue && r.remaining > 0),
    ...stmt.rows.filter(r => r.kind !== "fine" && !r.isBilledDue && r.remaining > 0)
  ];
  orderedRows.forEach(r => {
    if (left <= 0) return;
    const apply = Math.min(r.remaining, left);
    left -= apply;
    if (r.key === "annual") {
      ledger.annual.paid = (Number(ledger.annual.paid) || 0) + apply;
      if (r.remaining - apply <= 0) {
        ledger.annual.clearedOn = dt;
        s.annualFeePending = false;
      }
    } else if (r.kind === "month" && r.ym) {
      const mEntry = ledger.months[r.ym] || { paid: 0, discount: 0, clearedOn: null };
      mEntry.paid = (Number(mEntry.paid) || 0) + apply;
      if (r.remaining - apply <= 0) mEntry.clearedOn = dt;
      ledger.months[r.ym] = mEntry;
    }
  });
  syncStudentDueFromFeeLedger(s, dt);
}

function applyHeadwiseFeePayment(s, opts) {
  if (!s || typeof s !== "object") return null;
  const o = opts || {};
  const txnDate = (o.txnDate && /^\d{4}-\d{2}-\d{2}$/.test(String(o.txnDate).trim()))
    ? String(o.txnDate).trim()
    : (typeof today === "function" ? today() : iesGetSchoolIsoDate());
  const stmt = buildStudentFeeYearStatement(s, txnDate);
  const ledger = s.feeLedger;
  const selectedItems = Array.isArray(o.selectedRows) ? o.selectedRows : [];
  const rowMap = {};
  stmt.rows.forEach(r => { rowMap[r.key] = r; });

  const normalizedTargets = [];
  selectedItems.forEach(item => {
    const r = rowMap[item && item.key];
    if (!r || r.remaining <= 0) return;
    const reqAmt = Math.min(r.remaining, Math.max(0, Math.round(Number(item.payNow) || 0)));
    if (reqAmt > 0) {
      normalizedTargets.push({ row: r, cap: reqAmt });
    }
  });

  if (!normalizedTargets.length) return null;

  const totalSelected = normalizedTargets.reduce((sum, t) => sum + t.cap, 0);
  const cash = Math.max(0, Number(o.cash) || 0);
  const card = Math.max(0, Number(o.card) || 0);
  const cheque = Math.max(0, Number(o.cheque) || 0);
  const online = Math.max(0, Number(o.online) || 0);
  const totalCashIn = cash + card + cheque + online;
  const discountTotal = Math.min(totalSelected, Math.max(0, Number(o.discount) || 0));

  let remPaid = Math.min(totalSelected, totalCashIn);
  let remDisc = Math.min(Math.max(0, totalSelected - remPaid), discountTotal);

  const allocations = [];
  let feeBasePaid = 0;
  let fineBasePaid = 0;
  const paidMonthLabels = [];

  normalizedTargets.forEach(({ row, cap }) => {
    let slotLeft = cap;
    const discHere = Math.min(slotLeft, remDisc);
    slotLeft -= discHere;
    remDisc -= discHere;

    const paidHere = Math.min(slotLeft, remPaid);
    slotLeft -= paidHere;
    remPaid -= paidHere;

    const totalSettledHere = paidHere + discHere;
    if (totalSettledHere <= 0) return;

    if (row.key === "annual") {
      ledger.annual.paid = (Number(ledger.annual.paid) || 0) + paidHere;
      ledger.annual.discount = (Number(ledger.annual.discount) || 0) + discHere;
      if (row.remaining - totalSettledHere <= 0) {
        ledger.annual.clearedOn = txnDate;
        s.annualFeePending = false;
      }
      feeBasePaid += paidHere;
      paidMonthLabels.push("Admission Fee");
    } else if (row.kind === "month" && row.ym) {
      const mEntry = ledger.months[row.ym] || { paid: 0, discount: 0, clearedOn: null };
      mEntry.paid = (Number(mEntry.paid) || 0) + paidHere;
      mEntry.discount = (Number(mEntry.discount) || 0) + discHere;
      if (row.remaining - totalSettledHere <= 0) {
        mEntry.clearedOn = txnDate;
      }
      ledger.months[row.ym] = mEntry;
      feeBasePaid += paidHere;
      paidMonthLabels.push(formatAcademicFeeMonthLabel(row.ym, true));
    } else if (row.kind === "fine" && row.ym) {
      const fEntry = ledger.fines[row.ym] || { paid: 0, discount: 0, clearedOn: null, frozenTotal: row.total };
      fEntry.paid = (Number(fEntry.paid) || 0) + paidHere;
      fEntry.discount = (Number(fEntry.discount) || 0) + discHere;
      fEntry.frozenTotal = Math.max(Number(fEntry.frozenTotal) || 0, row.total);
      if (row.remaining - totalSettledHere <= 0) {
        fEntry.clearedOn = txnDate;
      }
      ledger.fines[row.ym] = fEntry;
      fineBasePaid += paidHere;
    }

    allocations.push({
      key: row.key,
      kind: row.kind,
      ym: row.ym || null,
      particular: row.particular,
      paidAmt: paidHere,
      discountAmt: discHere
    });
  });

  if (!allocations.length) return null;

  // Determine remaining unpaid fine if month principal got paid while fine didn't
  // Ensure fine row freezes its assessed amount if month principal becomes 0
  allocations.forEach(a => {
    if (a.kind === "month" && a.ym) {
      const mEntry = ledger.months[a.ym];
      const settled = (Number(mEntry && mEntry.paid) || 0) + (Number(mEntry && mEntry.discount) || 0);
      const unitFee = s.fundingType === "rte" ? 0 : ((typeof getMonthlyFee === "function" ? getMonthlyFee(s.cls) : 450) || 450);
      if (settled >= unitFee) {
        const fc = calculateLateFineForMonth(a.ym, txnDate);
        if (fc.fine > 0 && (!ledger.fines[a.ym] || (ledger.fines[a.ym].frozenTotal || 0) < fc.fine)) {
          ledger.fines[a.ym] = ledger.fines[a.ym] || { paid: 0, discount: 0, clearedOn: null, frozenTotal: 0 };
          ledger.fines[a.ym].frozenTotal = Math.max(Number(ledger.fines[a.ym].frozenTotal) || 0, fc.fine);
        }
      }
    }
  });

  syncStudentDueFromFeeLedger(s, txnDate);

  const activeModes = [];
  if (cash > 0) activeModes.push("Cash");
  if (card > 0) activeModes.push("Card");
  if (cheque > 0) activeModes.push("Cheque/DD");
  if (online > 0) activeModes.push("Online");
  const modeStr = activeModes.length ? activeModes.join(" + ") : "Discount";

  return {
    allocations,
    baseAmt: feeBasePaid,
    fineAmt: fineBasePaid,
    discountAmt: allocations.reduce((sum, a) => sum + a.discountAmt, 0),
    amt: allocations.reduce((sum, a) => sum + a.paidAmt, 0),
    feeMonth: [...new Set(paidMonthLabels)].join(", ") || "Headwise Fee",
    mode: modeStr,
    modeBreakdown: { cash, card, cheque, online }
  };
}

function reverseHeadwiseFeePayment(receiptNo, reason) {
  if (typeof S === "undefined" || !S || !Array.isArray(S.pays)) return null;
  const idx = S.pays.findIndex(p => Number(p.no) === Number(receiptNo));
  if (idx < 0) return null;
  const rec = S.pays[idx];
  const s = (S.stu || []).find(x => Number(x.id) === Number(rec.id));

  if (s && s.feeLedger && Array.isArray(rec.allocations) && rec.allocations.length) {
    const ledger = ensureStudentFeeYearLedger(s, rec.date);
    rec.allocations.forEach(a => {
      if (a.key === "annual" && ledger.annual) {
        ledger.annual.paid = Math.max(0, (Number(ledger.annual.paid) || 0) - (Number(a.paidAmt) || 0));
        ledger.annual.discount = Math.max(0, (Number(ledger.annual.discount) || 0) - (Number(a.discountAmt) || 0));
        const annualFee = _iesGetStudentAnnualFeeAmount(s);
        if ((ledger.annual.paid + ledger.annual.discount) < annualFee) {
          ledger.annual.clearedOn = null;
        }
      } else if (a.kind === "month" && a.ym && ledger.months && ledger.months[a.ym]) {
        const mEntry = ledger.months[a.ym];
        mEntry.paid = Math.max(0, (Number(mEntry.paid) || 0) - (Number(a.paidAmt) || 0));
        mEntry.discount = Math.max(0, (Number(mEntry.discount) || 0) - (Number(a.discountAmt) || 0));
        const unitFee = s.fundingType === "rte" ? 0 : ((typeof getMonthlyFee === "function" ? getMonthlyFee(s.cls) : 450) || 450);
        if ((mEntry.paid + mEntry.discount) < unitFee) {
          mEntry.clearedOn = null;
        }
      } else if (a.kind === "fine" && a.ym && ledger.fines && ledger.fines[a.ym]) {
        const fEntry = ledger.fines[a.ym];
        fEntry.paid = Math.max(0, (Number(fEntry.paid) || 0) - (Number(a.paidAmt) || 0));
        fEntry.discount = Math.max(0, (Number(fEntry.discount) || 0) - (Number(a.discountAmt) || 0));
        if ((fEntry.paid + fEntry.discount) < (Number(fEntry.frozenTotal) || 0)) {
          fEntry.clearedOn = null;
        }
      }
    });
    syncStudentDueFromFeeLedger(s);
  } else if (s && (Number(rec.amt) || 0) > 0) {
    const revPrincipal = Number(rec.baseAmt !== undefined ? rec.baseAmt : rec.amt) || 0;
    s.due = Math.max(0, (Number(s.due) || 0) + revPrincipal);
  }

  S.pays.splice(idx, 1);
  return { receipt: rec, student: s, reason: String(reason || "").trim() };
}

function canCurrentUserEditFeeDiscount(roleOverride = null) {
  const role = roleOverride || (typeof currentRole === "string" ? currentRole : "");
  if (role === "SuperAdmin" || role === "Admin") return true;
  if (!roleOverride && typeof sa_hasPermission === "function") {
    return sa_hasPermission("fee", "approve");
  }
  return role === "Accounts";
}

function canCurrentUserDeleteFeeReceipt(roleOverride = null) {
  const role = roleOverride || (typeof currentRole === "string" ? currentRole : "");
  return ["SuperAdmin", "Admin"].includes(role);
}



// Format date strings as DD-MM-YYYY for official certificates & marksheets
function iesFormatDateDMY(dateStr, fallback = "-") {
  const clean = String(dateStr || "").trim();
  if (!clean) return fallback;
  const iso = clean.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (iso) return `${iso[3]}-${iso[2]}-${iso[1]}`;
  const dmy = clean.match(/^(\d{2})[.\/-](\d{2})[.\/-](\d{4})$/);
  if (dmy) return `${dmy[1]}-${dmy[2]}-${dmy[3]}`;
  return clean;
}

// Official Grading Scale: A+ (90-100), A (80-89), B+ (70-79), B (60-69), C (50-59), D (35-49), E (below 35)
function iesGetProgressGrade(pct) {
  if (pct === null || pct === undefined || isNaN(Number(pct))) {
    return { grade: "-", remark: "Evaluations pending." };
  }
  const p = Number(pct);
  if (p >= 90) return { grade: "A+", remark: "Outstanding performance! Keep excelling." };
  if (p >= 80) return { grade: "A", remark: "Excellent performance. Keep up the high standard." };
  if (p >= 70) return { grade: "B+", remark: "Very good performance. Keep up the effort." };
  if (p >= 60) return { grade: "B", remark: "Good performance. Can aim even higher." };
  if (p >= 50) return { grade: "C", remark: "Satisfactory progress. Steady practice recommended." };
  if (p >= 35) return { grade: "D", remark: "Needs more consistent focus and revision." };
  return { grade: "E", remark: "Needs extra academic support and remedial guidance." };
}

function iesIsAbsentMark(rawVal) {
  const s = String(rawVal === undefined || rawVal === null ? "" : rawVal).trim().toUpperCase();
  return s === "AB" || s === "A" || s === "ABSENT";
}

// Calculate 4-Evaluation Results for student (supports AB marks, column totals & custom subjects)
const getStudentEvalResult = studentId => {
  const studentMarks = (typeof S !== "undefined" && S && S.ev && S.ev[studentId]) ? S.ev[studentId] : {};
  const schemeList = (typeof EVS_SCHEME !== "undefined" && Array.isArray(EVS_SCHEME)) ? EVS_SCHEME : [];
  const schemeSubjects = schemeList.map(item => ({ s: item.s, F: item.F, isExtra: false }));
  const seenKeys = new Set(schemeSubjects.map(x => String(x.s).trim().toUpperCase()));

  // Include any extra entered subjects recorded under S.ev[studentId]
  Object.keys(studentMarks).forEach(subKey => {
    const norm = String(subKey || "").trim().toUpperCase();
    if (!norm || seenKeys.has(norm)) return;
    const vals = studentMarks[subKey];
    if (Array.isArray(vals) && vals.some(v => v !== undefined && v !== null && String(v).trim() !== "")) {
      seenKeys.add(norm);
      schemeSubjects.push({ s: norm, F: [50, 50, 50, 50], isExtra: true });
    }
  });

  let totalFm = 0;
  let totalMo = 0;
  let schemeFm = 0;
  let totalCount = 0;
  let slotCount = 0;
  const colMo = [0, 0, 0, 0];
  const colFm = [0, 0, 0, 0];
  const colSchemeFm = [0, 0, 0, 0];

  const rows = schemeSubjects.map(item => {
    const vals = Array.isArray(studentMarks[item.s]) ? studentMarks[item.s] : [];
    let rowFm = 0;
    let rowMo = 0;
    let rowSchemeFm = 0;
    let rowEntered = 0;
    item.F.forEach((full, idx) => {
      const fNum = Number(full) || 0;
      rowSchemeFm += fNum;
      colSchemeFm[idx] += fNum;
      slotCount++;
      const raw = vals[idx];
      const hasVal = raw !== undefined && raw !== null && String(raw).trim() !== "";
      if (hasVal) {
        rowFm += fNum;
        colFm[idx] += fNum;
        totalCount++;
        rowEntered++;
        if (!iesIsAbsentMark(raw)) {
          const num = Number(raw);
          if (!isNaN(num)) {
            rowMo += num;
            colMo[idx] += num;
          }
        }
      }
    });
    totalFm += rowFm;
    totalMo += rowMo;
    schemeFm += rowSchemeFm;

    const rowPct = rowFm > 0 ? (rowMo / rowFm) * 100 : null;
    const rowGrade = iesGetProgressGrade(rowPct).grade;

    return {
      s: item.s,
      F: item.F,
      vals: vals,
      rowFm: rowFm,
      rowMo: rowMo,
      rowSchemeFm: rowSchemeFm,
      rowEntered: rowEntered,
      rowPct: rowPct,
      rowGrade: rowGrade,
      isExtra: Boolean(item.isExtra)
    };
  });

  const pct = totalFm > 0 ? (totalMo / totalFm) * 100 : null;
  const gradeInfo = iesGetProgressGrade(pct);
  const isPassed = pct !== null && pct >= 35;
  const resultLabel = totalCount === 0 ? "PENDING" : (isPassed ? "PASSED" : "FAIL");

  return {
    rows: rows,
    totalFm: totalFm,
    totalMo: totalMo,
    schemeFm: schemeFm,
    colMo: colMo,
    colFm: colFm,
    colSchemeFm: colSchemeFm,
    totalCount: totalCount,
    slotCount: slotCount,
    pct: pct,
    grade: gradeInfo.grade,
    gradeRemark: gradeInfo.remark,
    resultLabel: resultLabel,
    isComplete: slotCount > 0 && totalCount >= slotCount,
    isPassed: isPassed
  };
};

// Attendance Summary from S.att for Official Progress Report
function getStudentAttendanceSummary(studentId) {
  const stuList = (typeof S !== "undefined" && S && Array.isArray(S.stu)) ? S.stu : [];
  const s = stuList.find(x => Number(x.id) === Number(studentId));
  if (!s || typeof S === "undefined" || !S || !S.att) {
    return { present: 0, total: 0, pct: null, text: "-" };
  }
  const clsStr = String(s.cls || "");
  let total = 0;
  let present = 0;
  Object.entries(S.att).forEach(([key, rec]) => {
    const parts = String(key || "").split("|");
    if (!rec || (parts.length > 1 && parts[1] !== clsStr)) return;
    const status = rec[s.id] !== undefined ? rec[s.id] : rec[String(s.id)];
    if (!status) return;
    total++;
    const code = String(status).trim().toUpperCase();
    if (code === "P" || code === "T" || code === "L") present++;
  });
  const pct = total > 0 ? Math.round((present / total) * 100) : null;
  return {
    present,
    total,
    pct,
    text: total > 0 ? `${present} / ${total}` : "-"
  };
}

// Compute Class Rank (1-based competition ranking among classmates with marks)
function getStudentClassRank(studentId) {
  const stuList = (typeof S !== "undefined" && S && Array.isArray(S.stu)) ? S.stu : [];
  const target = stuList.find(x => Number(x.id) === Number(studentId));
  if (!target) return "-";
  const targetRes = getStudentEvalResult(target.id);
  if (!targetRes || targetRes.pct === null || targetRes.totalFm <= 0) return "-";

  const peers = stuList
    .filter(x => String(x.cls) === String(target.cls))
    .map(x => {
      const r = getStudentEvalResult(x.id);
      return { id: x.id, pct: r.pct, totalMo: r.totalMo, totalFm: r.totalFm };
    })
    .filter(x => x.pct !== null && x.totalFm > 0)
    .sort((a, b) => (b.pct - a.pct) || (b.totalMo - a.totalMo));

  if (!peers.length) return "-";
  let rank = 1;
  for (let i = 0; i < peers.length; i++) {
    if (i > 0 && (peers[i].pct < peers[i - 1].pct || peers[i].totalMo < peers[i - 1].totalMo)) {
      rank = i + 1;
    }
    if (Number(peers[i].id) === Number(studentId)) {
      return String(rank);
    }
  }
  return "-";
}

// Next Class Label for Promotion on Passed Marksheet
function getNextClassLabel(cls) {
  const order = (typeof CLS !== "undefined" && Array.isArray(CLS))
    ? CLS
    : ["Nursery", "LKG", "UKG", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10"];
  const idx = order.indexOf(String(cls));
  if (idx < 0) return "";
  if (idx === order.length - 1) return "Class X Passed (Graduated)";
  const next = order[idx + 1];
  return typeof rom === "function" ? String(rom(next)) : String(next);
}

// Payroll calculation helper
const calculateStaffSalary = (staffMember, monthStr) => {
  const absentDays = Object.keys(S.sa || {}).filter(d => d.startsWith(monthStr) && S.sa[d][staffMember.id] === "A").length;
  const absentDeduction = Math.round((staffMember.basic / 26) * absentDays);
  const pfDeduction = S.cfg.pf ? Math.round(staffMember.basic * 0.12) : 0;
  const totalDeductions = (staffMember.ded || 0) + (staffMember.adv || 0) + absentDeduction + pfDeduction;
  const grossPay = staffMember.basic + (staffMember.allow || 0);
  const netPay = Math.max(0, grossPay - totalDeductions);

  return {
    absentDays,
    absentDeduction,
    pfDeduction,
    totalDeductions,
    grossPay,
    netPay
  };
};

// Format YYYY-MM-DD (or DD-MM-YYYY) DOB into DDMMYYYY initial password
function iesFormatDobPassword(dob, fallback = "01012010") {
  const clean = String(dob || "").trim();
  const iso = clean.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (iso) {
    return `${iso[3]}${iso[2]}${iso[1]}`;
  }
  const dmy = clean.match(/^(\d{2})[.\/-](\d{2})[.\/-](\d{4})$/);
  if (dmy) {
    return `${dmy[1]}${dmy[2]}${dmy[3]}`;
  }
  return fallback;
}

// Standardized Staff Employee Code (IES-EMP-XXX)
function getStaffEmpCode(f) {
  if (!f) return "IES-EMP-001";
  if (f.empCode) return String(f.empCode).toUpperCase();
  return `IES-EMP-${String(f.id || 1).padStart(3, "0")}`;
}

// Map staff category/designation to RBAC role
function determineStaffRole(f) {
  const desig = String((f && f.desig) || "").toUpperCase();
  const type = String((f && f.type) || "Teaching");
  if (desig.includes("HEADMASTER") || desig.includes("PRINCIPAL")) return "Principal";
  if (desig.includes("ACCOUNTANT") || desig.includes("CASHIER")) return "Accounts";
  if (type.toLowerCase() === "non-teaching" || desig.includes("CLERK") || desig.includes("OPERATOR")) return "DataOperator";
  return "Teacher";
}

// Active session user helper
function getActiveSessionUser() {
  if (window.HOSTINGER_SESSION_USER && window.HOSTINGER_SESSION_USER.username) {
    return window.HOSTINGER_SESSION_USER;
  }
  try {
    const raw = sessionStorage.getItem("ies_active_session");
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  return null;
}

// Resolve logged-in student record strictly from session
function getActiveSessionStudent() {
  const store = (typeof S !== "undefined" && S) ? S : window.S;
  const stuList = (store && Array.isArray(store.stu)) ? store.stu : [];
  if (!stuList.length) return null;
  const sess = getActiveSessionUser();
  if (sess) {
    if (sess.studentId) {
      const byId = stuList.find(x => Number(x.id) === Number(sess.studentId));
      if (byId) return byId;
    }
    if (sess.username) {
      const uname = String(sess.username).trim().toLowerCase();
      const byAdm = stuList.find(x => String(x.adm || "").trim().toLowerCase() === uname);
      if (byAdm) return byAdm;
    }
  }
  return stuList[0];
}

// Resolve logged-in staff/teacher record strictly from session
function getActiveSessionStaff() {
  const store = (typeof S !== "undefined" && S) ? S : window.S;
  const stfList = (store && Array.isArray(store.stf)) ? store.stf : [];
  if (!stfList.length) return null;
  const sess = getActiveSessionUser();
  if (sess) {
    if (sess.staffId) {
      const byId = stfList.find(x => Number(x.id) === Number(sess.staffId));
      if (byId) return byId;
    }
    if (sess.username) {
      const uname = String(sess.username).trim().toLowerCase();
      const byCode = stfList.find(x => getStaffEmpCode(x).toLowerCase() === uname);
      if (byCode) return byCode;
    }
    if (sess.name) {
      const sname = String(sess.name).trim().toLowerCase();
      const byName = stfList.find(x => String(x.name || "").trim().toLowerCase() === sname);
      if (byName) return byName;
    }
  }
  return stfList.find(x => x.type === "Teaching" && !String(x.desig || "").toUpperCase().includes("HEADMASTER")) || stfList[1] || stfList[0];
}

// Resolve assigned Class Teacher class for a Teaching staff member (returns class string or null)
function getTeacherClassTeacherClass(staffObj = null) {
  const store = (typeof S !== "undefined" && S) ? S : window.S;
  const f = staffObj || (typeof getActiveSessionStaff === "function" ? getActiveSessionStaff() : null);
  if (!f || String(f.type || "").toLowerCase() !== "teaching") return null;

  const mappedRole = typeof determineStaffRole === "function" ? determineStaffRole(f) : "Teacher";
  if (mappedRole === "Principal") return null;

  if (f.teacherRole === "Teacher") return null;
  if (f.teacherRole === "Class Teacher") {
    return f.assignedClass ? String(f.assignedClass) : null;
  }

  if (store && Array.isArray(store.clsData)) {
    const matches = store.clsData.filter(c => Number(c.teacherId) === Number(f.id));
    if (matches.length === 1) return String(matches[0].cls);
    if (matches.length > 1) {
      const preferred = matches.find(c => String(c.cls) === "1") || matches[0];
      return preferred ? String(preferred.cls) : null;
    }
  }
  return null;
}

function isActiveTeacherClassTeacher() {
  return Boolean(getTeacherClassTeacherClass());
}

function canCurrentUserAccessStudentAttendance() {
  const role = typeof currentRole === "string" ? currentRole : "";
  if (["SuperAdmin", "Admin", "Principal", "DataOperator"].includes(role)) return true;
  if (role === "Teacher") return isActiveTeacherClassTeacher();
  return false;
}

function canCurrentUserMarkClassAttendance(clsName = null) {
  const role = typeof currentRole === "string" ? currentRole : "";
  if (["SuperAdmin", "Admin", "Principal", "DataOperator"].includes(role)) return true;
  if (role === "Teacher") {
    const assignedCls = getTeacherClassTeacherClass();
    if (!assignedCls) return false;
    if (clsName === null || clsName === undefined || clsName === "") return true;
    return String(assignedCls) === String(clsName);
  }
  return false;
}

function getTeacherRoleLabel(f) {
  if (!f) return "Staff";
  const mappedRole = typeof determineStaffRole === "function" ? determineStaffRole(f) : "Teacher";
  if (String(f.type || "").toLowerCase() !== "teaching") return mappedRole;
  if (mappedRole === "Principal") return "Principal / Headmaster";
  const cls = getTeacherClassTeacherClass(f);
  if (cls) {
    const clsText = typeof rom === "function" ? rom(cls) : cls;
    return `Class Teacher · Class ${clsText}`;
  }
  return "Teacher (Subject Faculty)";
}

// ==========================================
// ATTENDANCE HALF-DAY LOCK & HIGHER-POST POLICY
// ==========================================
function getAttendanceCutoffTime() {
  const raw = (typeof S !== "undefined" && S && S.cfg && S.cfg.attCutoffTime) ? String(S.cfg.attCutoffTime).trim() : "13:00";
  const m = raw.match(/^(\d{2}):(\d{2})$/);
  if (!m) return "13:00";
  const hh = parseInt(m[1], 10);
  const mm = parseInt(m[2], 10);
  if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return "13:00";
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

function isCurrentUserHigherPostForAttendance(roleOverride = null) {
  const role = roleOverride || (typeof currentRole === "string" ? currentRole : "");
  return ["SuperAdmin", "Admin", "Principal"].includes(role);
}

function getAttendanceEditPolicy(dateStr, clsName = null, nowDate = null, roleOverride = null) {
  const role = roleOverride || (typeof currentRole === "string" ? currentRole : "");
  const cutoffTime = getAttendanceCutoffTime();
  const cutoffLabel = typeof iesFormatCutoffTime12h === "function" ? iesFormatCutoffTime12h(cutoffTime) : cutoffTime;
  const nowInfo = typeof iesGetSchoolNow === "function"
    ? iesGetSchoolNow(nowDate)
    : { dateStr: today(), timeStr: "09:00", minutes: 540 };
  const targetDate = /^\d{4}-\d{2}-\d{2}$/.test(String(dateStr || "")) ? String(dateStr) : nowInfo.dateStr;
  const [ch, cm] = cutoffTime.split(":").map(n => parseInt(n, 10));
  const cutoffMinutes = ch * 60 + cm;
  const isPast = targetDate < nowInfo.dateStr;
  const isFuture = targetDate > nowInfo.dateStr;
  const isToday = targetDate === nowInfo.dateStr;
  const isCutoffPassed = isToday && nowInfo.minutes >= cutoffMinutes;

  if (isCurrentUserHigherPostForAttendance(role)) {
    return {
      allowed: true,
      locked: false,
      isHigherPost: true,
      isPast,
      isFuture,
      isToday,
      isCutoffPassed,
      cutoffTime,
      cutoffLabel,
      todayStr: nowInfo.dateStr,
      nowTimeStr: nowInfo.timeStr,
      reason: "Admin / Higher-Post Full Access (Any-Day Edit & Low-Attendance Adjustment)"
    };
  }

  if (role === "Teacher") {
    const assignedCls = getTeacherClassTeacherClass();
    if (!assignedCls) {
      return {
        allowed: false,
        locked: true,
        isHigherPost: false,
        isPast,
        isFuture,
        isToday,
        isCutoffPassed,
        cutoffTime,
        cutoffLabel,
        todayStr: nowInfo.dateStr,
        nowTimeStr: nowInfo.timeStr,
        reason: "Only designated Class Teachers can mark student attendance."
      };
    }
    if (clsName && String(assignedCls) !== String(clsName)) {
      return {
        allowed: false,
        locked: true,
        isHigherPost: false,
        isPast,
        isFuture,
        isToday,
        isCutoffPassed,
        cutoffTime,
        cutoffLabel,
        todayStr: nowInfo.dateStr,
        nowTimeStr: nowInfo.timeStr,
        reason: `Class Teacher access is restricted to Class ${typeof rom === "function" ? rom(assignedCls) : assignedCls} only.`
      };
    }
    if (isPast) {
      return {
        allowed: false,
        locked: true,
        isHigherPost: false,
        isPast: true,
        isFuture: false,
        isToday: false,
        isCutoffPassed: true,
        cutoffTime,
        cutoffLabel,
        todayStr: nowInfo.dateStr,
        nowTimeStr: nowInfo.timeStr,
        reason: "Past-day attendance records are permanently saved & locked. Only Admin or Principal can edit previous dates."
      };
    }
    if (isFuture) {
      return {
        allowed: false,
        locked: true,
        isHigherPost: false,
        isPast: false,
        isFuture: true,
        isToday: false,
        isCutoffPassed: false,
        cutoffTime,
        cutoffLabel,
        todayStr: nowInfo.dateStr,
        nowTimeStr: nowInfo.timeStr,
        reason: "Future date attendance cannot be marked in advance."
      };
    }
    if (isCutoffPassed) {
      return {
        allowed: false,
        locked: true,
        isHigherPost: false,
        isPast: false,
        isFuture: false,
        isToday: true,
        isCutoffPassed: true,
        cutoffTime,
        cutoffLabel,
        todayStr: nowInfo.dateStr,
        nowTimeStr: nowInfo.timeStr,
        reason: `Half-day edit window closed at ${cutoffLabel}. Today's record is saved & locked; ask Admin or Principal to adjust.`
      };
    }
    return {
      allowed: true,
      locked: false,
      isHigherPost: false,
      isPast: false,
      isFuture: false,
      isToday: true,
      isCutoffPassed: false,
      cutoffTime,
      cutoffLabel,
      minutesRemaining: Math.max(0, cutoffMinutes - nowInfo.minutes),
      todayStr: nowInfo.dateStr,
      nowTimeStr: nowInfo.timeStr,
      reason: `Editable today until ${cutoffLabel} (Half-Day Lock)`
    };
  }

  if (role === "DataOperator") {
    if (isPast || isFuture || isCutoffPassed) {
      return {
        allowed: false,
        locked: true,
        isHigherPost: false,
        isPast,
        isFuture,
        isToday,
        isCutoffPassed,
        cutoffTime,
        cutoffLabel,
        todayStr: nowInfo.dateStr,
        nowTimeStr: nowInfo.timeStr,
        reason: `Locked: Only Admin, Principal, or SuperAdmin can edit past or post-cutoff (${cutoffLabel}) attendance.`
      };
    }
    return {
      allowed: true,
      locked: false,
      isHigherPost: false,
      isPast: false,
      isFuture: false,
      isToday: true,
      isCutoffPassed: false,
      cutoffTime,
      cutoffLabel,
      todayStr: nowInfo.dateStr,
      nowTimeStr: nowInfo.timeStr,
      reason: `Editable today until ${cutoffLabel}`
    };
  }

  return {
    allowed: false,
    locked: true,
    isHigherPost: false,
    isPast,
    isFuture,
    isToday,
    isCutoffPassed,
    cutoffTime,
    cutoffLabel,
    todayStr: nowInfo.dateStr,
    nowTimeStr: nowInfo.timeStr,
    reason: "Permission denied for student attendance."
  };
}

function getClassAvailableSections(clsName = "all") {
  const secSet = new Set(typeof SEC !== "undefined" && Array.isArray(SEC) ? SEC : ["A", "B"]);
  if (typeof S !== "undefined" && S) {
    if (Array.isArray(S.clsData)) {
      S.clsData.forEach(c => {
        if (clsName === "all" || String(c.cls) === String(clsName)) {
          (Array.isArray(c.sections) ? c.sections : []).forEach(sec => {
            const clean = String(sec || "").trim().toUpperCase();
            if (clean) secSet.add(clean);
          });
        }
      });
    }
    if (Array.isArray(S.stu)) {
      S.stu.forEach(s => {
        if (clsName === "all" || String(s.cls) === String(clsName)) {
          const clean = String(s.sec || "").trim().toUpperCase();
          if (clean) secSet.add(clean);
        }
      });
    }
  }
  return [...secSet].sort();
}

function getAttendanceMeta(dateStr, clsName) {
  if (typeof S === "undefined" || !S || !S.attMeta) return null;
  return S.attMeta[`${dateStr}|${clsName}`] || null;
}

function recordAttendanceMeta(dateStr, clsName, markedCount = null) {
  if (typeof S === "undefined" || !S) return null;
  S.attMeta = (S.attMeta && typeof S.attMeta === "object") ? S.attMeta : {};
  const key = `${dateStr}|${clsName}`;
  const sess = typeof getActiveSessionUser === "function" ? getActiveSessionUser() : null;
  const staff = typeof getActiveSessionStaff === "function" ? getActiveSessionStaff() : null;
  const role = typeof currentRole === "string" ? currentRole : ((sess && sess.role) || "Admin");
  const actorName = (sess && sess.name) || (role === "Teacher" && staff && staff.name) || role;
  const nowInfo = typeof iesGetSchoolNow === "function" ? iesGetSchoolNow() : { dateStr: today(), timeStr: "09:00" };
  const stamp = `${nowInfo.dateStr} ${nowInfo.timeStr}`;
  const existing = S.attMeta[key];
  const recCount = markedCount !== null
    ? markedCount
    : (S.att && S.att[key] ? Object.keys(S.att[key]).length : 0);

  S.attMeta[key] = {
    date: dateStr,
    cls: String(clsName),
    markedBy: (existing && existing.markedBy) ? existing.markedBy : actorName,
    markedRole: (existing && existing.markedRole) ? existing.markedRole : role,
    markedAt: (existing && existing.markedAt) ? existing.markedAt : stamp,
    lastEditedBy: actorName,
    lastEditedRole: role,
    lastEditedAt: stamp,
    count: recCount
  };
  return S.attMeta[key];
}

// ==========================================
// SUBJECT-TEACHER MARKS PERMISSION & 4 EXAM TYPES ENGINE
// ==========================================
function getExamTypesList() {
  if (typeof EXAM_TYPES !== "undefined" && Array.isArray(EXAM_TYPES) && EXAM_TYPES.length === 4) {
    return EXAM_TYPES;
  }
  return [
    { idx: 0, code: "E1", name: "1ST UNIT TEST", short: "1st Unit Test" },
    { idx: 1, code: "E2", name: "HALF YEARLY", short: "Half Yearly" },
    { idx: 2, code: "E3", name: "2ND UNIT TEST", short: "2nd Unit Test" },
    { idx: 3, code: "E4", name: "ANNUAL EXAMINATION", short: "Annual Exam" }
  ];
}

function normalizeSubjectKeyForMarks(subName) {
  const raw = String(subName || "").trim().toUpperCase().replace(/\s+/g, " ");
  if (!raw) return "";
  if (raw === "EVS / SCIENCE" || raw === "EVS/SCIENCE" || raw === "ENVIRONMENTAL STUDIES" || raw === "EVS & SCIENCE" || raw === "SCIENCE") {
    return "EVS";
  }
  if (raw === "G.K." || raw === "GK" || raw === "GENERAL KNOWLEDGE") {
    return "G.K";
  }
  if (raw === "MATH" || raw === "MATHS" || raw === "MATHEMATICS") {
    return "MATHEMATICS";
  }
  if (raw === "ENG" || raw === "ENGLISH") {
    return "ENGLISH";
  }
  if (raw === "BEN" || raw === "BENGALI") {
    return "BENGALI";
  }
  if (raw === "HIN" || raw === "HINDI") {
    return "HINDI";
  }
  if (raw === "DRW" || raw === "DRAWING" || raw === "ART" || raw === "ART & DRAWING") {
    return "DRAWING";
  }
  return raw;
}

function getMarkableSubjectsList() {
  const seen = new Set();
  const list = [];
  if (typeof EVS_SCHEME !== "undefined" && Array.isArray(EVS_SCHEME)) {
    EVS_SCHEME.forEach(item => {
      const key = normalizeSubjectKeyForMarks(item.s);
      if (key && !seen.has(key)) {
        seen.add(key);
        list.push(key);
      }
    });
  }
  const store = (typeof S !== "undefined" && S) ? S : window.S;
  if (store && Array.isArray(store.sub)) {
    store.sub.forEach(sub => {
      if (!sub || sub.status === "Inactive") return;
      const nameRaw = String(sub.name || "").trim();
      if (!nameRaw || nameRaw.toLowerCase() === "lunch") return;
      const key = normalizeSubjectKeyForMarks(nameRaw);
      if (key && !seen.has(key)) {
        seen.add(key);
        list.push(key);
      }
    });
  }
  return list;
}

function getTeacherSubjectAssignments(staffObj = null) {
  const f = staffObj || (typeof getActiveSessionStaff === "function" ? getActiveSessionStaff() : null);
  if (!f || String(f.type || "").toLowerCase() !== "teaching") return [];
  const rawList = Array.isArray(f.assigned) ? f.assigned : [];
  const seen = new Set();
  const out = [];
  rawList.forEach(item => {
    if (!item || typeof item !== "object") return;
    const cls = String(item.cls || "").trim();
    const sub = normalizeSubjectKeyForMarks(item.sub || item.subject || "");
    if (!cls || !sub) return;
    const dedupeKey = `${cls}::${sub}`;
    if (!seen.has(dedupeKey)) {
      seen.add(dedupeKey);
      out.push({ cls, sub });
    }
  });
  return out;
}

function getTeacherAssignedClassesForMarks(staffObj = null) {
  const list = getTeacherSubjectAssignments(staffObj);
  const set = new Set(list.map(a => String(a.cls)));
  const clsOrder = (typeof CLS !== "undefined" && Array.isArray(CLS)) ? CLS : [];
  return [...set].sort((a, b) => {
    const ia = clsOrder.indexOf(a);
    const ib = clsOrder.indexOf(b);
    if (ia >= 0 && ib >= 0) return ia - ib;
    if (ia >= 0) return -1;
    if (ib >= 0) return 1;
    return a.localeCompare(b);
  });
}

function getTeacherAssignedSubjectsForClass(clsName, staffObj = null) {
  const targetCls = String(clsName || "").trim();
  if (!targetCls) return [];
  const list = getTeacherSubjectAssignments(staffObj);
  const subOrder = getMarkableSubjectsList();
  const matched = list.filter(a => String(a.cls) === targetCls).map(a => a.sub);
  return [...new Set(matched)].sort((a, b) => {
    const ia = subOrder.indexOf(a);
    const ib = subOrder.indexOf(b);
    if (ia >= 0 && ib >= 0) return ia - ib;
    if (ia >= 0) return -1;
    if (ib >= 0) return 1;
    return a.localeCompare(b);
  });
}

function isCurrentUserHigherPostForMarks(roleOverride = null) {
  const role = roleOverride || (typeof currentRole === "string" ? currentRole : "");
  return ["SuperAdmin", "Admin", "Principal", "DataOperator"].includes(role);
}

function isCurrentUserAdminMarksOverride(roleOverride = null) {
  const role = roleOverride || (typeof currentRole === "string" ? currentRole : "");
  return ["SuperAdmin", "Admin", "Principal"].includes(role);
}

function canCurrentUserEditSubjectMarks(clsName, subName, roleOverride = null, staffObj = null) {
  const role = roleOverride || (typeof currentRole === "string" ? currentRole : "");
  if (["SuperAdmin", "Admin", "Principal", "DataOperator"].includes(role)) {
    return true;
  }
  if (role === "Teacher") {
    const targetCls = String(clsName || "").trim();
    const targetSub = normalizeSubjectKeyForMarks(subName);
    if (!targetCls || !targetSub) return false;
    const assigned = getTeacherSubjectAssignments(staffObj);
    return assigned.some(a => String(a.cls) === targetCls && normalizeSubjectKeyForMarks(a.sub) === targetSub);
  }
  return false;
}

function getExamSubjectMaxMarks(subName, evIdx) {
  const norm = normalizeSubjectKeyForMarks(subName);
  const idx = Math.max(0, Math.min(3, parseInt(evIdx, 10) || 0));
  if (typeof EVS_SCHEME !== "undefined" && Array.isArray(EVS_SCHEME)) {
    const found = EVS_SCHEME.find(item => normalizeSubjectKeyForMarks(item.s) === norm);
    if (found && Array.isArray(found.F) && found.F[idx] !== undefined) {
      return Number(found.F[idx]) || 50;
    }
  }
  return 50;
}

function getMarksEditMeta(studentId, subName) {
  if (typeof S === "undefined" || !S || !S.evMeta) return null;
  const norm = normalizeSubjectKeyForMarks(subName);
  return S.evMeta[`${studentId}|${norm}`] || null;
}

function recordMarksEditMeta(studentId, subName) {
  if (typeof S === "undefined" || !S) return null;
  const norm = normalizeSubjectKeyForMarks(subName);
  if (!norm) return null;
  S.evMeta = (S.evMeta && typeof S.evMeta === "object") ? S.evMeta : {};
  const key = `${studentId}|${norm}`;
  const sess = typeof getActiveSessionUser === "function" ? getActiveSessionUser() : null;
  const staff = typeof getActiveSessionStaff === "function" ? getActiveSessionStaff() : null;
  const role = typeof currentRole === "string" ? currentRole : ((sess && sess.role) || "Admin");
  const actorName = (sess && sess.name) || (role === "Teacher" && staff && staff.name) || role;
  const nowInfo = typeof iesGetSchoolNow === "function" ? iesGetSchoolNow() : { dateStr: today(), timeStr: "09:00" };
  const stamp = `${nowInfo.dateStr} ${nowInfo.timeStr}`;
  S.evMeta[key] = {
    studentId: Number(studentId),
    sub: norm,
    lastEditedBy: actorName,
    lastEditedRole: role,
    lastEditedAt: stamp
  };
  return S.evMeta[key];
}



