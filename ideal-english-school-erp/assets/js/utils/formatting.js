// Formatting, Server-Calibrated School Clock & Time Zone Helpers

const IES_TIMEZONES = [
  { id: "Asia/Kolkata", label: "India Standard Time (IST, UTC+05:30) — Assam / Kolkata" },
  { id: "Asia/Dhaka", label: "Bangladesh Standard Time (BST, UTC+06:00) — Dhaka" },
  { id: "Asia/Kathmandu", label: "Nepal Time (NPT, UTC+05:45) — Kathmandu" },
  { id: "Asia/Colombo", label: "Sri Lanka Time (IST, UTC+05:30) — Colombo" },
  { id: "Asia/Dubai", label: "Gulf Standard Time (GST, UTC+04:00) — Dubai" },
  { id: "Asia/Singapore", label: "Singapore Time (SGT, UTC+08:00) — Singapore" },
  { id: "Asia/Tokyo", label: "Japan Standard Time (JST, UTC+09:00) — Tokyo" },
  { id: "Europe/London", label: "UK Time (GMT/BST) — London" },
  { id: "UTC", label: "Coordinated Universal Time (UTC)" },
  { id: "America/New_York", label: "US Eastern Time (ET) — New York" },
  { id: "America/Los_Angeles", label: "US Pacific Time (PT) — Los Angeles" }
];

let _iesClockOffsetMs = (typeof window !== "undefined" && Number.isFinite(Number(window.IES_SERVER_BOOT_MS)) && Number.isFinite(Number(window.IES_CLIENT_BOOT_MS)))
  ? (Number(window.IES_SERVER_BOOT_MS) - Number(window.IES_CLIENT_BOOT_MS))
  : 0;
let _iesLastTimeSyncAt = 0;
let _iesLastServerDateStr = "";
let _iesClockTimer = null;

function iesIsValidTimeZone(tz) {
  const candidate = String(tz || "").trim();
  if (!candidate) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: candidate }).format(new Date());
    return true;
  } catch (e) {
    return false;
  }
}

function iesGetSchoolTimeZone(tzOverride) {
  if (tzOverride && iesIsValidTimeZone(tzOverride)) return String(tzOverride).trim();
  if (typeof S !== "undefined" && S && S.cfg && iesIsValidTimeZone(S.cfg.timezone)) {
    return String(S.cfg.timezone).trim();
  }
  if (typeof window !== "undefined" && iesIsValidTimeZone(window.IES_SERVER_TIMEZONE)) {
    return String(window.IES_SERVER_TIMEZONE).trim();
  }
  return "Asia/Kolkata";
}

function iesUpdateServerClockOffset(serverEpochMs, roundTripMs = 0) {
  const srv = Number(serverEpochMs);
  if (!Number.isFinite(srv) || srv <= 0) return _iesClockOffsetMs;
  const halfRtt = Math.max(0, Math.min(5000, Number(roundTripMs) || 0)) / 2;
  _iesClockOffsetMs = (srv + halfRtt) - Date.now();
  _iesLastTimeSyncAt = Date.now();
  return _iesClockOffsetMs;
}

function iesGetClockSyncInfo() {
  return {
    offsetMs: _iesClockOffsetMs,
    lastSyncAt: _iesLastTimeSyncAt,
    timezone: iesGetSchoolTimeZone(),
    deviceTimezone: (typeof Intl !== "undefined" && Intl.DateTimeFormat)
      ? (Intl.DateTimeFormat().resolvedOptions().timeZone || "Local")
      : "Local"
  };
}

function iesGetCalibratedNow(nowDate) {
  if (nowDate instanceof Date && !isNaN(nowDate.getTime())) {
    return new Date(nowDate.getTime());
  }
  return new Date(Date.now() + _iesClockOffsetMs);
}

function iesGetSchoolTimeZoneShort(dt = iesGetCalibratedNow(), tzOverride) {
  const tz = iesGetSchoolTimeZone(tzOverride);
  if (tz === "Asia/Kolkata" || tz === "Asia/Calcutta") return "IST";
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      timeZoneName: "short"
    }).formatToParts(dt);
    const val = parts.find(p => p.type === "timeZoneName")?.value;
    if (val) return val;
  } catch (e) {}
  return tz;
}

function iesGetSchoolTimeZoneOffsetLabel(dt = iesGetCalibratedNow(), tzOverride) {
  const tz = iesGetSchoolTimeZone(tzOverride);
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      timeZoneName: "longOffset"
    }).formatToParts(dt);
    const val = parts.find(p => p.type === "timeZoneName")?.value;
    if (val) return val.replace("GMT", "UTC");
  } catch (e) {}
  return tz === "Asia/Kolkata" ? "UTC+05:30" : tz;
}

function iesGetSchoolTimeZoneLabel(tzOverride) {
  const tz = iesGetSchoolTimeZone(tzOverride);
  const found = IES_TIMEZONES.find(item => item.id === tz);
  if (found) return found.label;
  return `${tz} (${iesGetSchoolTimeZoneOffsetLabel(iesGetCalibratedNow(), tz)})`;
}

function iesGetSchoolNow(nowDate, tzOverride) {
  const dt = iesGetCalibratedNow(nowDate);
  const tz = iesGetSchoolTimeZone(tzOverride);
  const tzShort = iesGetSchoolTimeZoneShort(dt, tz);
  const offsetLabel = iesGetSchoolTimeZoneOffsetLabel(dt, tz);
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: tz,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23"
    }).formatToParts(dt);
    const map = {};
    parts.forEach(p => { map[p.type] = p.value; });
    if (map.year && map.month && map.day && map.hour && map.minute) {
      const h = parseInt(map.hour, 10) === 24 ? 0 : parseInt(map.hour, 10);
      const m = parseInt(map.minute, 10);
      const s = parseInt(map.second || "0", 10);
      const dateStr = `${map.year}-${map.month}-${map.day}`;
      const timeStr = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
      const secondStr = String(s).padStart(2, "0");
      const h12 = h % 12 === 0 ? 12 : h % 12;
      const ampm = h >= 12 ? "PM" : "AM";
      const time12 = `${h12}:${String(m).padStart(2, "0")} ${ampm}`;
      const time12Full = `${h12}:${String(m).padStart(2, "0")}:${secondStr} ${ampm}`;
      const longDate = new Intl.DateTimeFormat("en-IN", {
        timeZone: tz,
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric"
      }).format(dt);
      const weekday = new Intl.DateTimeFormat("en-US", {
        timeZone: tz,
        weekday: "long"
      }).format(dt);
      return {
        dateStr,
        timeStr,
        secondStr,
        time12,
        time12Full,
        minutes: h * 60 + m,
        weekday,
        longDate,
        stampStr: `${dateStr} ${time12} ${tzShort}`,
        timezone: tz,
        tzShort,
        offsetLabel
      };
    }
  } catch (e) {}
  const y = dt.getFullYear();
  const mo = String(dt.getMonth() + 1).padStart(2, "0");
  const d = String(dt.getDate()).padStart(2, "0");
  const hh = dt.getHours();
  const mm = dt.getMinutes();
  const ss = dt.getSeconds();
  const h12 = hh % 12 === 0 ? 12 : hh % 12;
  const ampm = hh >= 12 ? "PM" : "AM";
  const dateStr = `${y}-${mo}-${d}`;
  const time12 = `${h12}:${String(mm).padStart(2, "0")} ${ampm}`;
  return {
    dateStr,
    timeStr: `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`,
    secondStr: String(ss).padStart(2, "0"),
    time12,
    time12Full: `${h12}:${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")} ${ampm}`,
    minutes: hh * 60 + mm,
    weekday: dt.toLocaleDateString("en-US", { weekday: "long" }),
    longDate: dt.toLocaleDateString("en-IN", { weekday: "long", year: "numeric", month: "long", day: "numeric" }),
    stampStr: `${dateStr} ${time12} ${tzShort}`,
    timezone: tz,
    tzShort,
    offsetLabel
  };
}

function iesGetSchoolIsoDate(dateInput, tzOverride) {
  if (typeof dateInput === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dateInput.trim())) {
    return dateInput.trim();
  }
  const dt = dateInput instanceof Date ? dateInput : (dateInput ? new Date(dateInput) : iesGetCalibratedNow());
  return iesGetSchoolNow(dt, tzOverride).dateStr;
}

function iesFormatSchoolDate(dateInput, options = { year: "numeric", month: "short", day: "numeric" }, tzOverride) {
  if (!dateInput) return iesGetSchoolNow(undefined, tzOverride).longDate;
  const str = String(dateInput).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    const [y, m, d] = str.split("-").map(n => parseInt(n, 10));
    const utcAnchor = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
    try {
      return new Intl.DateTimeFormat("en-IN", Object.assign({ timeZone: "UTC" }, options)).format(utcAnchor);
    } catch (e) {
      return str;
    }
  }
  const dt = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (isNaN(dt.getTime())) return str;
  const tz = iesGetSchoolTimeZone(tzOverride);
  try {
    return new Intl.DateTimeFormat("en-IN", Object.assign({ timeZone: tz }, options)).format(dt);
  } catch (e) {
    return dt.toLocaleDateString("en-IN");
  }
}

function iesFormatSchoolTime(dateInput, withSeconds = false, tzOverride) {
  const dt = dateInput instanceof Date ? dateInput : (dateInput ? new Date(dateInput) : iesGetCalibratedNow());
  const info = iesGetSchoolNow(dt, tzOverride);
  return withSeconds ? `${info.time12Full} ${info.tzShort}` : `${info.time12} ${info.tzShort}`;
}

function iesFormatSchoolDateTime(dateInput, tzOverride) {
  const dt = dateInput instanceof Date ? dateInput : (dateInput ? new Date(dateInput) : iesGetCalibratedNow());
  const tz = iesGetSchoolTimeZone(tzOverride);
  const tzShort = iesGetSchoolTimeZoneShort(dt, tz);
  try {
    const fmt = new Intl.DateTimeFormat("en-IN", {
      timeZone: tz,
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true
    }).format(dt);
    return `${fmt} ${tzShort}`;
  } catch (e) {
    const info = iesGetSchoolNow(dt, tz);
    return `${info.dateStr} ${info.time12} ${info.tzShort}`;
  }
}

function iesFormatCutoffTime12h(hhmm = "13:00") {
  const m = String(hhmm || "13:00").match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return "1:00 PM";
  const h24 = Math.min(23, Math.max(0, parseInt(m[1], 10)));
  const min = Math.min(59, Math.max(0, parseInt(m[2], 10)));
  const ampm = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(min).padStart(2, "0")} ${ampm}`;
}

function iesRefreshLiveClockDom() {
  if (typeof document === "undefined") return;
  const nowInfo = iesGetSchoolNow();

  // Midnight rollover in school timezone for daily registers
  if (_iesLastServerDateStr && _iesLastServerDateStr !== nowInfo.dateStr) {
    if (typeof window !== "undefined" && window.activeDate === _iesLastServerDateStr) {
      window.activeDate = nowInfo.dateStr;
    }
  }
  _iesLastServerDateStr = nowInfo.dateStr;

  document.querySelectorAll("[data-ies-live-clock-nav]").forEach(el => {
    el.textContent = `${nowInfo.time12} ${nowInfo.tzShort}`;
  });
  document.querySelectorAll("[data-ies-live-clock]").forEach(el => {
    el.textContent = `${nowInfo.time12Full} ${nowInfo.tzShort}`;
  });
  document.querySelectorAll("[data-ies-live-date]").forEach(el => {
    el.textContent = nowInfo.longDate;
  });
  document.querySelectorAll("[data-ies-live-tz]").forEach(el => {
    el.textContent = `${nowInfo.timezone} (${nowInfo.offsetLabel})`;
  });
  document.querySelectorAll("[data-ies-live-cutoff]").forEach(el => {
    const cutoff = (typeof S !== "undefined" && S && S.cfg && /^\d{2}:\d{2}$/.test(String(S.cfg.attCutoffTime || "")))
      ? S.cfg.attCutoffTime
      : "13:00";
    const [ch, cm] = cutoff.split(":").map(n => parseInt(n, 10));
    const cutoffMin = ch * 60 + cm;
    const diffMin = cutoffMin - nowInfo.minutes;
    if (diffMin > 0) {
      const hrs = Math.floor(diffMin / 60);
      const mins = diffMin % 60;
      el.textContent = `Attendance open (${hrs ? hrs + "h " : ""}${mins}m left until ${iesFormatCutoffTime12h(cutoff)} ${nowInfo.tzShort})`;
    } else {
      el.textContent = `Half-day lock active (${iesFormatCutoffTime12h(cutoff)} ${nowInfo.tzShort} passed)`;
    }
  });

  const modalSchoolEl = document.getElementById("calModalLiveSchoolTime");
  if (modalSchoolEl) {
    modalSchoolEl.textContent = `${nowInfo.time12Full} ${nowInfo.tzShort}`;
  }
  const modalSchoolDateEl = document.getElementById("calModalLiveSchoolDate");
  if (modalSchoolDateEl) {
    modalSchoolDateEl.textContent = `${nowInfo.longDate} (${nowInfo.dateStr})`;
  }
  const modalDeviceEl = document.getElementById("calModalLiveDeviceTime");
  if (modalDeviceEl) {
    const devNow = new Date();
    const devTz = Intl.DateTimeFormat().resolvedOptions().timeZone || "Local";
    modalDeviceEl.textContent = `${devNow.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", second: "2-digit", hour12: true })} (${devTz})`;
  }
}

async function iesSyncServerTime(tzOverride) {
  if (typeof fetch !== "function") return null;
  const tz = iesGetSchoolTimeZone(tzOverride);
  const t0 = Date.now();
  try {
    const resp = await fetch(`api/time?tz=${encodeURIComponent(tz)}&_t=${t0}`, {
      cache: "no-store",
      credentials: "same-origin"
    });
    if (!resp.ok) return null;
    const data = await resp.json().catch(() => null);
    if (data && data.success && data.serverEpochMs) {
      iesUpdateServerClockOffset(data.serverEpochMs, Date.now() - t0);
      if (data.timezone && typeof window !== "undefined") {
        window.IES_SERVER_TIMEZONE = data.timezone;
      }
      iesRefreshLiveClockDom();
      return data;
    }
  } catch (e) {}
  return null;
}

function iesStartLiveSchoolClock() {
  iesRefreshLiveClockDom();
  if (_iesClockTimer) clearInterval(_iesClockTimer);
  _iesClockTimer = setInterval(() => {
    iesRefreshLiveClockDom();
    if (Date.now() - _iesLastTimeSyncAt > 60000) {
      iesSyncServerTime().catch(() => {});
    }
  }, 1000);
}

const today = () => iesGetSchoolNow().dateStr;
const rs = n => "Rs. " + Number(n || 0).toLocaleString("en-IN");
const rom = c => ({ 1: "I", 2: "II", 3: "III", 4: "IV", 5: "V", 6: "VI", 7: "VII", 8: "VIII", 9: "IX", 10: "X" })[c] || c;
