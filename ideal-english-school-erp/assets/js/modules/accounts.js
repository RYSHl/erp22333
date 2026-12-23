// ==========================================
// MODULE 6: EXPENSE & HEAD-WISE TRANSACTION LEDGER
// ==========================================
const IES_DEFAULT_EXPENSE_HEADS = [
  "School Stationeries",
  "Utilities",
  "Supplies",
  "Repairs",
  "Transport",
  "Events",
  "Salary",
  "Cleaning & Maintenance",
  "Exam & Printing",
  "Staff Welfare & Tiffin",
  "Miscellaneous"
];

const _iesExpUi = {
  startDate: "",
  endDate: "",
  head: "all",
  mode: "all",
  search: "",
  allDates: false,
  initialized: false
};

function _iesEnsureExpenseHeads() {
  if (typeof S === "undefined" || !S) return [...IES_DEFAULT_EXPENSE_HEADS];
  if (!Array.isArray(S.expHeads) || S.expHeads.length === 0) {
    S.expHeads = [...IES_DEFAULT_EXPENSE_HEADS];
  }
  const seen = new Set(S.expHeads.map(h => String(h || "").trim().toLowerCase()).filter(Boolean));
  IES_DEFAULT_EXPENSE_HEADS.forEach(defH => {
    const key = defH.toLowerCase();
    if (!seen.has(key)) {
      S.expHeads.push(defH);
      seen.add(key);
    }
  });
  (S.exp || []).forEach(e => {
    const cat = String(e && e.cat ? e.cat : "").trim();
    if (cat && !seen.has(cat.toLowerCase())) {
      S.expHeads.push(cat);
      seen.add(cat.toLowerCase());
    }
  });
  return S.expHeads;
}

function _iesInitExpenseDatesIfNeeded() {
  if (_iesExpUi.initialized) return;
  const curDate = typeof today === "function" ? today() : "2026-12-17";
  _iesExpUi.endDate = curDate;
  _iesExpUi.startDate = /^\d{4}-\d{2}-\d{2}$/.test(curDate) ? `${curDate.slice(0, 7)}-01` : curDate;
  _iesExpUi.allDates = false;
  _iesExpUi.initialized = true;
}

function _iesGetExpensePermissions() {
  const role = typeof currentRole === "string" ? currentRole : "";
  const isMaster = role === "SuperAdmin" || role === "Admin";
  const hasPermFn = typeof sa_hasPermission === "function";
  return {
    canCreate: isMaster || (hasPermFn ? sa_hasPermission("exp", "create") : role === "Accounts"),
    canEdit: isMaster || (hasPermFn ? sa_hasPermission("exp", "edit") : role === "Accounts"),
    canDelete: isMaster || (hasPermFn && sa_hasPermission("exp", "delete")),
    canExport: isMaster || (hasPermFn ? (sa_hasPermission("exp", "export") || sa_hasPermission("exp", "print") || sa_hasPermission("exp", "download")) : role === "Accounts")
  };
}

function _iesExpFmtDec(n) {
  return (Number(n) || 0).toFixed(2);
}

function _iesExpFmtDate(isoDate) {
  return typeof iesFormatDateDMY === "function" ? iesFormatDateDMY(isoDate, isoDate || "-") : (isoDate || "-");
}

function _iesGetFilteredExpenses() {
  _iesInitExpenseDatesIfNeeded();
  const list = Array.isArray(S && S.exp) ? S.exp : [];
  const start = _iesExpUi.allDates ? "" : (_iesExpUi.startDate || "");
  const end = _iesExpUi.allDates ? "" : (_iesExpUi.endDate || "");
  const head = _iesExpUi.head || "all";
  const mode = _iesExpUi.mode || "all";
  const q = (_iesExpUi.search || "").trim().toLowerCase();

  const filtered = list.filter(e => {
    if (!e) return false;
    const dt = String(e.date || "").trim();
    if (start && dt && dt < start) return false;
    if (end && dt && dt > end) return false;
    if (head !== "all" && String(e.cat || "").trim().toLowerCase() !== head.toLowerCase()) return false;
    if (mode !== "all" && String(e.mode || "").trim().toLowerCase() !== mode.toLowerCase()) return false;
    if (q) {
      const voucher = `exp-${1000 + (Number(e.id) || 0)}`;
      const dmy = _iesExpFmtDate(dt).toLowerCase();
      const hay = [
        e.cat,
        e.payee,
        e.desc,
        e.by,
        e.mode,
        String(e.amt || ""),
        voucher,
        dmy
      ].join(" ").toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  filtered.sort((a, b) => {
    const dCmp = String(a.date || "").localeCompare(String(b.date || ""));
    if (dCmp !== 0) return dCmp;
    return (Number(a.id) || 0) - (Number(b.id) || 0);
  });

  let totalDebit = 0;
  let totalCredit = 0;
  filtered.forEach(e => {
    const amt = Math.max(0, Number(e.amt) || 0);
    if (e.type === "credit") totalCredit += amt;
    else totalDebit += amt;
  });

  return {
    rows: filtered,
    totalDebit,
    totalCredit,
    netOutflow: totalDebit - totalCredit
  };
}

function _iesGetExpenseFilterSummaryText() {
  const headLabel = _iesExpUi.head === "all" ? "All Expense Heads" : _iesExpUi.head;
  const modeSuffix = _iesExpUi.mode && _iesExpUi.mode !== "all" ? ` (${_iesExpUi.mode})` : "";
  if (_iesExpUi.allDates || (!_iesExpUi.startDate && !_iesExpUi.endDate)) {
    return `All Transactions under "${headLabel}" Account${modeSuffix}`;
  }
  const sDisp = _iesExpUi.startDate ? _iesExpFmtDate(_iesExpUi.startDate) : "Beginning";
  const eDisp = _iesExpUi.endDate ? _iesExpFmtDate(_iesExpUi.endDate) : "Today";
  return `Transactions from ${sDisp} to ${eDisp} under "${headLabel}" Account${modeSuffix}`;
}

function renderExpenseTableSection() {
  const perms = _iesGetExpensePermissions();
  const isSensitiveRestricted = typeof core_isSensitiveFinancialRestricted === "function" && core_isSensitiveFinancialRestricted();
  const res = _iesGetFilteredExpenses();

  const rangeLineEl = document.getElementById("expRangeSummaryLine");
  if (rangeLineEl) {
    rangeLineEl.innerHTML = esc(_iesGetExpenseFilterSummaryText());
  }

  const filteredStatEl = document.getElementById("expFilteredStatVal");
  if (filteredStatEl) {
    filteredStatEl.textContent = isSensitiveRestricted ? "Restricted" : rs(res.totalDebit);
  }
  const filteredCountEl = document.getElementById("expFilteredStatCount");
  if (filteredCountEl) {
    filteredCountEl.textContent = `${res.rows.length} ${res.rows.length === 1 ? "entry" : "entries"} matched`;
  }

  const tbody = document.getElementById("expLedgerTbody");
  const tfoot = document.getElementById("expLedgerTfoot");
  const infoEl = document.getElementById("expEntriesInfo");

  if (tbody) {
    tbody.innerHTML = res.rows.length ? res.rows.map((e, idx) => {
      const isCredit = e.type === "credit";
      const amt = Math.max(0, Number(e.amt) || 0);
      const debit = isCredit ? 0 : amt;
      const credit = isCredit ? amt : 0;
      const remarksText = e.desc
        ? (e.mode ? `${e.desc} (${e.mode})` : e.desc)
        : (e.mode || "-");
      const particularText = e.payee || e.desc || "-";

      return `
        <tr>
          <td>${idx + 1}</td>
          <td style="white-space:nowrap;">${esc(_iesExpFmtDate(e.date))}</td>
          <td><span class="badge badge-warning">${esc(e.cat || "General")}</span></td>
          <td><b>${esc(particularText)}</b></td>
          <td>${esc(e.by || "Counter")}</td>
          <td style="max-width:260px;"><small style="color:var(--text-muted); font-weight:500;">${esc(remarksText)}</small></td>
          <td style="text-align:right; font-weight:700; color:${debit > 0 ? "var(--danger)" : "var(--text-muted)"};">${_iesExpFmtDec(debit)}</td>
          <td style="text-align:right; font-weight:700; color:${credit > 0 ? "var(--success)" : "var(--text-muted)"};">${_iesExpFmtDec(credit)}</td>
          <td>
            <div style="display:flex; align-items:center; gap:6px; flex-wrap:nowrap;">
              <button type="button" class="btn btn-primary btn-sm" onclick="openExpenseReceiptModal(${Number(e.id)})">Receipt</button>
              ${perms.canEdit ? `<button type="button" class="btn btn-outline btn-sm" onclick="openExpenseEntryModal(${Number(e.id)})">Edit</button>` : ""}
              ${perms.canDelete ? `<button type="button" class="btn btn-danger btn-sm" onclick="deleteExpenseRecord(${Number(e.id)})">Delete</button>` : ""}
            </div>
          </td>
        </tr>
      `;
    }).join("") : `
      <tr>
        <td colspan="9" style="text-align:center; padding:28px; color:var(--text-muted);">
          No expense transactions match the selected date range, transaction head, or search query.
        </td>
      </tr>
    `;
  }

  if (tfoot) {
    tfoot.innerHTML = res.rows.length ? `
      <tr style="background: var(--bg-subtle-panel); font-weight: 800; border-top: 2px solid var(--border-subtle);">
        <td colspan="6" style="text-align:right;">Total (${res.rows.length} Transaction${res.rows.length === 1 ? "" : "s"}):</td>
        <td style="text-align:right; color: var(--danger);">${_iesExpFmtDec(res.totalDebit)}</td>
        <td style="text-align:right; color: var(--success);">${_iesExpFmtDec(res.totalCredit)}</td>
        <td style="font-size:0.78rem; color:var(--text-muted); white-space:nowrap;">Net: ${rs(res.netOutflow)}</td>
      </tr>
    ` : "";
  }

  if (infoEl) {
    const totalAll = (S.exp || []).length;
    infoEl.textContent = res.rows.length
      ? `Showing 1 to ${res.rows.length} of ${res.rows.length} filtered entries (${totalAll} total recorded)`
      : `Showing 0 entries (${totalAll} total recorded)`;
  }
}

function iesApplyExpenseFilters() {
  const sEl = document.getElementById("expStartDate");
  const eEl = document.getElementById("expEndDate");
  const hEl = document.getElementById("expHeadFilter");
  const mEl = document.getElementById("expModeFilter");

  _iesExpUi.startDate = sEl ? (sEl.value || "") : "";
  _iesExpUi.endDate = eEl ? (eEl.value || "") : "";
  _iesExpUi.allDates = !_iesExpUi.startDate && !_iesExpUi.endDate;
  _iesExpUi.head = hEl ? (hEl.value || "all") : "all";
  _iesExpUi.mode = mEl ? (mEl.value || "all") : "all";
  renderExpenseTableSection();
}

function iesResetExpenseDatePreset(preset) {
  const curDate = typeof today === "function" ? today() : "2026-12-17";
  const sEl = document.getElementById("expStartDate");
  const eEl = document.getElementById("expEndDate");
  if (preset === "all") {
    _iesExpUi.allDates = true;
    _iesExpUi.startDate = "";
    _iesExpUi.endDate = "";
  } else {
    _iesExpUi.allDates = false;
    _iesExpUi.endDate = curDate;
    _iesExpUi.startDate = /^\d{4}-\d{2}-\d{2}$/.test(curDate) ? `${curDate.slice(0, 7)}-01` : curDate;
  }
  if (sEl) sEl.value = _iesExpUi.startDate;
  if (eEl) eEl.value = _iesExpUi.endDate;
  renderExpenseTableSection();
}

function iesExportExpensesExcel() {
  const res = _iesGetFilteredExpenses();
  if (!res.rows.length) {
    showToast("No expense transactions in the current filter to export.", "warning");
    return;
  }
  const summaryText = _iesGetExpenseFilterSummaryText();
  const rows = [
    [typeof SCHOOL_NAME === "string" ? SCHOOL_NAME : "Ideal English School", "Expense Register"],
    [summaryText],
    [],
    ["Sl", "Transaction Date", "Transaction Head", "Payment Particular", "Paid/Received By", "Remarks", "Payment Mode", "Debit (Rs.)", "Credit (Rs.)"]
  ];

  res.rows.forEach((e, idx) => {
    const isCredit = e.type === "credit";
    const amt = Math.max(0, Number(e.amt) || 0);
    rows.push([
      idx + 1,
      _iesExpFmtDate(e.date),
      e.cat || "General",
      e.payee || e.desc || "-",
      e.by || "Counter",
      e.desc || "-",
      e.mode || "-",
      _iesExpFmtDec(isCredit ? 0 : amt),
      _iesExpFmtDec(isCredit ? amt : 0)
    ]);
  });

  rows.push([
    "",
    "",
    "",
    "",
    "",
    `Total (${res.rows.length} Entries)`,
    "",
    _iesExpFmtDec(res.totalDebit),
    _iesExpFmtDec(res.totalCredit)
  ]);

  const csv = rows.map(line => line.map(cell => `"${String(cell ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a");
  const headSlug = (_iesExpUi.head === "all" ? "all_heads" : _iesExpUi.head).replace(/[^a-z0-9]+/gi, "_").toLowerCase();
  const dateSlug = _iesExpUi.allDates ? "all_dates" : `${_iesExpUi.startDate || "start"}_to_${_iesExpUi.endDate || "end"}`;
  a.href = URL.createObjectURL(blob);
  a.download = `expense_${headSlug}_${dateSlug}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
  logAction(`Exported Expense Excel (${res.rows.length} entries): ${summaryText}`);
  showToast(`Exported ${res.rows.length} filtered expense entries to Excel CSV.`, "success");
}

function iesCopyExpensesClipboard() {
  const res = _iesGetFilteredExpenses();
  if (!res.rows.length) {
    showToast("No expense transactions to copy.", "warning");
    return;
  }
  const summaryText = _iesGetExpenseFilterSummaryText();
  const lines = [
    summaryText,
    "Sl\tTransaction Date\tTransaction Head\tPayment Particular\tPaid/Received By\tRemarks\tDebit\tCredit",
    ...res.rows.map((e, idx) => {
      const isCredit = e.type === "credit";
      const amt = Math.max(0, Number(e.amt) || 0);
      const remarksText = e.desc ? (e.mode ? `${e.desc} (${e.mode})` : e.desc) : (e.mode || "-");
      return [
        idx + 1,
        _iesExpFmtDate(e.date),
        e.cat || "General",
        e.payee || e.desc || "-",
        e.by || "Counter",
        remarksText,
        _iesExpFmtDec(isCredit ? 0 : amt),
        _iesExpFmtDec(isCredit ? amt : 0)
      ].join("\t");
    }),
    `Total\t\t\t\t\t${res.rows.length} Entries\t${_iesExpFmtDec(res.totalDebit)}\t${_iesExpFmtDec(res.totalCredit)}`
  ];
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(lines.join("\n")).then(() => {
      showToast("Copied filtered expense sheet to clipboard.", "success");
    }).catch(() => {
      showToast("Clipboard copy blocked by browser.", "warning");
    });
  } else {
    showToast("Clipboard API not available in this browser.", "warning");
  }
}

function iesPrintExpensesSheet() {
  const res = _iesGetFilteredExpenses();
  const summaryText = _iesGetExpenseFilterSummaryText();
  const html = `
    <div style="font-family: 'Inter', Arial, sans-serif; color:#111; padding:12px;">
      <div style="text-align:center; margin-bottom:14px;">
        <h2 style="margin:0;">${esc(typeof SCHOOL_NAME === "string" ? SCHOOL_NAME : "Ideal English School")}</h2>
        <div style="font-size:12px; color:#555;">${esc(typeof SCHOOL_FULL_ADDR === "string" ? SCHOOL_FULL_ADDR : "")}</div>
        <h3 style="margin:8px 0 4px;">Head-Wise Expense Statement</h3>
        <div style="font-size:12.5px; color:#334155;"><b>${esc(summaryText)}</b></div>
      </div>
      <table style="width:100%; border-collapse:collapse; font-size:11.5px;">
        <thead>
          <tr style="background:#f1f5f9;">
            <th style="border:1px solid #cbd5e1; padding:6px; text-align:left;">Sl</th>
            <th style="border:1px solid #cbd5e1; padding:6px; text-align:left;">Transaction Date</th>
            <th style="border:1px solid #cbd5e1; padding:6px; text-align:left;">Transaction Head</th>
            <th style="border:1px solid #cbd5e1; padding:6px; text-align:left;">Payment Particular</th>
            <th style="border:1px solid #cbd5e1; padding:6px; text-align:left;">Paid/Received By</th>
            <th style="border:1px solid #cbd5e1; padding:6px; text-align:left;">Remarks</th>
            <th style="border:1px solid #cbd5e1; padding:6px; text-align:right;">Debit</th>
            <th style="border:1px solid #cbd5e1; padding:6px; text-align:right;">Credit</th>
          </tr>
        </thead>
        <tbody>
          ${res.rows.length ? res.rows.map((e, idx) => {
            const isCredit = e.type === "credit";
            const amt = Math.max(0, Number(e.amt) || 0);
            const remarksText = e.desc ? (e.mode ? `${e.desc} (${e.mode})` : e.desc) : (e.mode || "-");
            return `
              <tr>
                <td style="border:1px solid #cbd5e1; padding:5px;">${idx + 1}</td>
                <td style="border:1px solid #cbd5e1; padding:5px; white-space:nowrap;">${esc(_iesExpFmtDate(e.date))}</td>
                <td style="border:1px solid #cbd5e1; padding:5px;">${esc(e.cat || "General")}</td>
                <td style="border:1px solid #cbd5e1; padding:5px;"><b>${esc(e.payee || e.desc || "-")}</b></td>
                <td style="border:1px solid #cbd5e1; padding:5px;">${esc(e.by || "Counter")}</td>
                <td style="border:1px solid #cbd5e1; padding:5px;">${esc(remarksText)}</td>
                <td style="border:1px solid #cbd5e1; padding:5px; text-align:right;">${_iesExpFmtDec(isCredit ? 0 : amt)}</td>
                <td style="border:1px solid #cbd5e1; padding:5px; text-align:right;">${_iesExpFmtDec(isCredit ? amt : 0)}</td>
              </tr>
            `;
          }).join("") : `<tr><td colspan="8" style="border:1px solid #cbd5e1; padding:14px; text-align:center;">No transactions in selected range.</td></tr>`}
        </tbody>
        <tfoot>
          <tr style="font-weight:700; background:#f8fafc;">
            <td colspan="6" style="border:1px solid #cbd5e1; padding:6px; text-align:right;">Total (${res.rows.length} Entries)</td>
            <td style="border:1px solid #cbd5e1; padding:6px; text-align:right;">${_iesExpFmtDec(res.totalDebit)}</td>
            <td style="border:1px solid #cbd5e1; padding:6px; text-align:right;">${_iesExpFmtDec(res.totalCredit)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  `;
  if (typeof printElementHtml === "function") {
    printElementHtml(html, "Expense Statement");
  }
}

function openExpenseReceiptModal(expenseId) {
  const e = (S.exp || []).find(x => Number(x.id) === Number(expenseId));
  if (!e) {
    showToast("Expense entry not found.", "warning");
    return;
  }
  const perms = _iesGetExpensePermissions();
  const isCredit = e.type === "credit";
  const amt = Math.max(0, Number(e.amt) || 0);
  const voucherNo = e.voucherNo || `EXP-${1000 + (Number(e.id) || 0)}`;
  const remarksText = e.desc || "-";

  showModal(`
    <div class="modal-content" style="max-width: 520px;">
      <div class="modal-header">
        <div class="modal-title">Expense Payment Voucher</div>
        <button class="modal-close" onclick="closeModal()">&times;</button>
      </div>
      <div class="modal-body" id="printableExpenseVoucherArea">
        <div style="border: 2px dashed #172b4d; padding: 18px; border-radius: 8px; background: #fff; color: #172b4d; position: relative;">
          <div style="position: absolute; right: 15px; top: 15px; width: 68px; height: 68px; border: 1.5px dashed ${isCredit ? "#2dce89" : "#e55353"}; border-radius: 50%; display: flex; align-items: center; justify-content: center; transform: rotate(-15deg); color: ${isCredit ? "#2dce89" : "#e55353"}; font-weight: 800; font-size: 9.5px; text-align: center; pointer-events: none;">
            ${isCredit ? "CREDIT<br>VOUCHER" : "PAID<br>VOUCHER"}
          </div>

          <div style="text-align: center; margin-bottom: 12px;">
            ${typeof LOGO === "string" && LOGO ? `<img src="${LOGO}" style="width: 44px; height: 44px; border-radius: 50%;" alt="IES">` : ""}
            <h3 style="font-family: 'Playfair Display', Georgia, serif; font-size: 18px; margin: 4px 0 2px;">${esc(typeof SCHOOL_NAME === "string" ? SCHOOL_NAME : "Ideal English School")}</h3>
            <small style="color: #525f7f; font-size: 11px;">${esc(typeof SCHOOL_FULL_ADDR === "string" ? SCHOOL_FULL_ADDR : "")}</small>
          </div>

          <hr style="border: 0; border-top: 1px solid #ddd; margin: 10px 0;">

          <table style="width: 100%; font-size: 13px; line-height: 1.65;">
            <tr>
              <td style="color: #64748b;">Voucher Number:</td>
              <td style="text-align: right;"><b>#${esc(voucherNo)}</b></td>
            </tr>
            <tr>
              <td style="color: #64748b;">Transaction Date:</td>
              <td style="text-align: right;">${esc(_iesExpFmtDate(e.date))}</td>
            </tr>
            <tr>
              <td style="color: #64748b;">Transaction Head:</td>
              <td style="text-align: right;"><b>${esc(e.cat || "General")}</b></td>
            </tr>
            <tr>
              <td style="color: #64748b;">Payment Particular:</td>
              <td style="text-align: right;"><b>${esc(e.payee || e.desc || "-")}</b></td>
            </tr>
            <tr>
              <td style="color: #64748b;">Payment Mode:</td>
              <td style="text-align: right;"><span class="badge badge-info">${esc(e.mode || "Cash")}</span></td>
            </tr>
            <tr>
              <td style="color: #64748b;">Paid / Received By:</td>
              <td style="text-align: right;">${esc(e.by || "Counter")}</td>
            </tr>
            <tr>
              <td style="color: #64748b;">Remarks / Bill Note:</td>
              <td style="text-align: right;">${esc(remarksText)}</td>
            </tr>
            <tr style="border-top: 1.5px solid #222; font-size: 15px;">
              <td style="padding-top: 8px;"><b>${isCredit ? "Credit Amount:" : "Debit (Paid) Amount:"}</b></td>
              <td style="text-align: right; padding-top: 8px;"><b style="color: ${isCredit ? "#2dce89" : "#e55353"}; font-size: 17px;">${rs(amt)}</b></td>
            </tr>
          </table>

          <div style="display: flex; justify-content: space-between; align-items: flex-end; margin-top: 34px; font-size: 11px; color: #555;">
            <div style="text-align: center; border-top: 1px solid #444; padding-top: 3px; width: 130px;">
              Receiver Signature
            </div>
            <div style="text-align: center; border-top: 1px solid #444; padding-top: 3px; width: 130px;">
              Cashier / Authorized Seal
            </div>
          </div>
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-secondary btn-sm" onclick="closeModal()">Close</button>
        ${perms.canEdit ? `<button type="button" class="btn btn-outline btn-sm" onclick="openExpenseEntryModal(${Number(e.id)})">Edit Entry</button>` : ""}
        <button type="button" class="btn btn-primary btn-sm" onclick="printElementHtml($('#printableExpenseVoucherArea').innerHTML, 'Voucher #' + '${esc(voucherNo)}')">
          Print Voucher
        </button>
      </div>
    </div>
  `);
}

function openExpenseEntryModal(expenseId = null) {
  const perms = _iesGetExpensePermissions();
  const isEdit = expenseId !== null && expenseId !== undefined;
  if (isEdit && !perms.canEdit) {
    showToast("You do not have permission to edit expense entries.", "danger");
    return;
  }
  if (!isEdit && !perms.canCreate) {
    showToast("You do not have permission to record expense entries.", "danger");
    return;
  }

  const existing = isEdit ? (S.exp || []).find(x => Number(x.id) === Number(expenseId)) : null;
  if (isEdit && !existing) {
    showToast("Expense entry not found.", "warning");
    return;
  }

  const heads = _iesEnsureExpenseHeads();
  const curDate = (existing && existing.date) || (typeof today === "function" ? today() : "2026-12-17");
  const defaultBy = (existing && existing.by)
    || (typeof getActiveSessionUser === "function" && getActiveSessionUser()?.name)
    || (currentRole === "Admin" || currentRole === "SuperAdmin" ? "Administrator" : currentRole === "Accounts" ? "Sunita Devi" : currentRole);
  const selectedHead = existing ? existing.cat : (_iesExpUi.head !== "all" ? _iesExpUi.head : heads[0]);
  const selectedMode = existing ? (existing.mode || "Cash") : "Cash";
  const selectedType = existing && existing.type === "credit" ? "credit" : "debit";

  showModal(`
    <div class="modal-content" style="max-width: 560px;">
      <div class="modal-header">
        <div class="modal-title">${isEdit ? "Edit Expense Entry" : "Record New Expense"}</div>
        <button class="modal-close" onclick="closeModal()">&times;</button>
      </div>
      <form onsubmit="saveExpenseEntryForm(event, ${isEdit ? Number(existing.id) : "null"})">
        <div class="modal-body" style="padding: 18px 20px;">
          <div class="form-grid-2" style="margin-bottom: 12px;">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label" for="expModalDate">Transaction Date *</label>
              <input type="date" class="form-control" id="expModalDate" value="${esc(curDate)}" required>
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label" for="expModalType">Transaction Type</label>
              <select class="form-select" id="expModalType">
                <option value="debit" ${selectedType === "debit" ? "selected" : ""}>Debit (Expense Outflow)</option>
                <option value="credit" ${selectedType === "credit" ? "selected" : ""}>Credit (Refund / Return)</option>
              </select>
            </div>
          </div>

          <div class="form-grid-2" style="margin-bottom: 12px;">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label" for="expModalHead">Transaction Head *</label>
              <select class="form-select" id="expModalHead" required>
                ${heads.map(h => `<option value="${esc(h)}" ${String(selectedHead || "").toLowerCase() === h.toLowerCase() ? "selected" : ""}>${esc(h)}</option>`).join("")}
              </select>
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label" for="expModalNewHead">Or Create New Head <small style="color:var(--text-muted); font-weight:400;">(optional)</small></label>
              <input type="text" class="form-control" id="expModalNewHead" placeholder="e.g. Exam Question Bill">
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="expModalPayee">Payment Particular / Paid To *</label>
            <input type="text" class="form-control" id="expModalPayee" value="${esc(existing ? (existing.payee || "") : "")}" placeholder="e.g. Dholai Stationers / Vendor Name" required>
          </div>

          <div class="form-grid-2" style="margin-bottom: 12px;">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label" for="expModalAmt">Amount (Rs.) *</label>
              <input type="number" class="form-control" id="expModalAmt" min="1" value="${existing ? Math.round(Number(existing.amt) || 0) : ""}" placeholder="Enter amount" required>
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label" for="expModalMode">Payment Mode</label>
              <select class="form-select" id="expModalMode">
                ${["Cash", "Bank Transfer", "UPI", "Card", "Cheque/DD"].map(m => `<option value="${m}" ${selectedMode === m ? "selected" : ""}>${m}</option>`).join("")}
              </select>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="expModalBy">Paid / Received By *</label>
            <input type="text" class="form-control" id="expModalBy" value="${esc(defaultBy)}" required>
          </div>

          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" for="expModalDesc">Remarks / Bill Details *</label>
            <input type="text" class="form-control" id="expModalDesc" value="${esc(existing ? (existing.desc || "") : "")}" placeholder="e.g. Exam question print bill, stationery purchase..." required>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary btn-sm" onclick="closeModal()">Cancel</button>
          <button type="submit" class="btn btn-danger btn-sm">${isEdit ? "Save Changes" : "Post Expense Entry"}</button>
        </div>
      </form>
    </div>
  `);
}

function saveExpenseEntryForm(e, expenseId = null) {
  if (e && e.preventDefault) e.preventDefault();
  const perms = _iesGetExpensePermissions();
  const isEdit = expenseId !== null && expenseId !== undefined;
  if (isEdit && !perms.canEdit) {
    showToast("You do not have permission to edit expense entries.", "danger");
    return;
  }
  if (!isEdit && !perms.canCreate) {
    showToast("You do not have permission to record expense entries.", "danger");
    return;
  }

  const dt = (document.getElementById("expModalDate")?.value || "").trim() || (typeof today === "function" ? today() : "2026-12-17");
  const entryType = (document.getElementById("expModalType")?.value || "debit") === "credit" ? "credit" : "debit";
  const newHeadRaw = (document.getElementById("expModalNewHead")?.value || "").trim();
  const chosenHead = newHeadRaw || (document.getElementById("expModalHead")?.value || "Miscellaneous").trim();
  const payee = (document.getElementById("expModalPayee")?.value || "").trim();
  const amt = Math.round(Number(document.getElementById("expModalAmt")?.value) || 0);
  const mode = (document.getElementById("expModalMode")?.value || "Cash").trim();
  const by = (document.getElementById("expModalBy")?.value || "").trim() || currentRole;
  const desc = (document.getElementById("expModalDesc")?.value || "").trim();

  if (!desc || !payee || !(amt > 0)) {
    showToast("Please enter a valid payee, remarks, and amount.", "warning");
    return;
  }

  const heads = _iesEnsureExpenseHeads();
  if (chosenHead && !heads.some(h => h.toLowerCase() === chosenHead.toLowerCase())) {
    S.expHeads.push(chosenHead);
  }

  S.exp = S.exp || [];
  if (isEdit) {
    const rec = S.exp.find(x => Number(x.id) === Number(expenseId));
    if (!rec) {
      showToast("Expense entry not found.", "warning");
      return;
    }
    rec.date = dt;
    rec.type = entryType;
    rec.cat = chosenHead;
    rec.payee = payee;
    rec.amt = amt;
    rec.mode = mode;
    rec.by = by;
    rec.desc = desc;
    logAction(`Edited Expense #${rec.id} (${chosenHead}): ${payee} — ${rs(amt)} (${desc})`);
    showToast(`&#10003; Expense entry updated (${esc(chosenHead)} &middot; ${rs(amt)}).`, "success");
  } else {
    const nextId = S.exp.reduce((mx, x) => Math.max(mx, Number(x && x.id) || 0), 0) + 1;
    S.exp.push({
      id: nextId,
      date: dt,
      type: entryType,
      cat: chosenHead,
      desc,
      amt,
      mode,
      payee,
      by
    });
    logAction(`Recorded ${entryType === "credit" ? "credit" : "expense"} of ${rs(amt)} under ${chosenHead} (${payee}: ${desc})`);
    showToast(`&#10003; Expense entry posted (${esc(chosenHead)} &middot; ${rs(amt)}).`, "success");
  }

  // Ensure the newly posted/edited date falls inside active date filter so user immediately sees it
  if (!_iesExpUi.allDates) {
    if (_iesExpUi.startDate && dt < _iesExpUi.startDate) _iesExpUi.startDate = dt;
    if (_iesExpUi.endDate && dt > _iesExpUi.endDate) _iesExpUi.endDate = dt;
  }

  saveState();
  closeModal();
  renderExpenses();
}

function deleteExpenseRecord(expenseId) {
  const perms = _iesGetExpensePermissions();
  if (!perms.canDelete) {
    showToast("Only Admin / SuperAdmin can delete expense records.", "danger");
    return;
  }
  const idx = (S.exp || []).findIndex(x => Number(x.id) === Number(expenseId));
  if (idx < 0) return;
  const rec = S.exp[idx];
  S.exp.splice(idx, 1);
  saveState();
  logAction(`Deleted Expense #${rec.id} (${rec.cat} · ${rec.payee || rec.desc} · ${rs(rec.amt)})`);
  showToast(`&#10003; Expense entry deleted.`, "info");
  renderExpenses();
}

function openExpenseHeadsModal() {
  const perms = _iesGetExpensePermissions();
  if (!perms.canCreate && !perms.canEdit) {
    showToast("Permission required to manage Transaction Heads.", "danger");
    return;
  }
  const heads = _iesEnsureExpenseHeads();
  const counts = {};
  (S.exp || []).forEach(e => {
    const key = String(e && e.cat ? e.cat : "").trim().toLowerCase();
    if (key) counts[key] = (counts[key] || 0) + 1;
  });

  showModal(`
    <div class="modal-content" style="max-width: 500px;">
      <div class="modal-header">
        <div class="modal-title">Manage Transaction Heads</div>
        <button class="modal-close" onclick="closeModal()">&times;</button>
      </div>
      <div class="modal-body" style="padding: 18px 20px;">
        <div style="display:flex; gap:8px; margin-bottom:16px;">
          <input type="text" class="form-control" id="newExpenseHeadInput" placeholder="Add new head (e.g. School Stationeries, Electricity)">
          <button type="button" class="btn btn-primary btn-sm" onclick="addCustomExpenseHead()" style="white-space:nowrap;">+ Add Head</button>
        </div>
        <div class="table-responsive" style="max-height: 290px; border:1px solid var(--border-subtle); border-radius:8px;">
          <table class="argon-table" style="margin:0; font-size:0.84rem;">
            <thead>
              <tr>
                <th>Transaction Head</th>
                <th style="text-align:center;">Entries</th>
                <th style="text-align:right;">Action</th>
              </tr>
            </thead>
            <tbody>
              ${heads.map((h, idx) => {
                const cnt = counts[h.toLowerCase()] || 0;
                return `
                  <tr>
                    <td><b>${esc(h)}</b></td>
                    <td style="text-align:center;"><span class="badge badge-secondary">${cnt}</span></td>
                    <td style="text-align:right;">
                      ${cnt === 0 && perms.canDelete
                        ? `<button type="button" class="btn btn-danger btn-sm" onclick="removeUnusedExpenseHead(${idx})">Remove</button>`
                        : `<small style="color:var(--text-muted);">${cnt > 0 ? "In Use" : "Protected"}</small>`}
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-secondary btn-sm" onclick="closeModal()">Done</button>
      </div>
    </div>
  `);
}

function addCustomExpenseHead() {
  const inp = document.getElementById("newExpenseHeadInput");
  const name = (inp ? inp.value : "").trim();
  if (!name) {
    showToast("Enter a Transaction Head name.", "warning");
    return;
  }
  const heads = _iesEnsureExpenseHeads();
  if (heads.some(h => h.toLowerCase() === name.toLowerCase())) {
    showToast(`"${esc(name)}" already exists.`, "info");
    return;
  }
  S.expHeads.push(name);
  saveState();
  logAction(`Added Expense Transaction Head: ${name}`);
  showToast(`&#10003; Added head "${esc(name)}".`, "success");
  openExpenseHeadsModal();
  renderExpenses();
}

function removeUnusedExpenseHead(idx) {
  const heads = _iesEnsureExpenseHeads();
  if (idx < 0 || idx >= heads.length) return;
  const removed = heads.splice(idx, 1)[0];
  saveState();
  logAction(`Removed unused Expense Head: ${removed}`);
  openExpenseHeadsModal();
  renderExpenses();
}

function renderExpenses() {
  _iesInitExpenseDatesIfNeeded();
  const heads = _iesEnsureExpenseHeads();
  const perms = _iesGetExpensePermissions();
  const totalCollections = (S.pays || []).reduce((acc, p) => acc + (p.amt || 0), 0);
  const totalExpenses = (S.exp || []).reduce((acc, e) => acc + (e.type === "credit" ? -(Number(e.amt) || 0) : (Number(e.amt) || 0)), 0);
  const netBalance = totalCollections - totalExpenses;
  const isSensitiveRestricted = typeof core_isSensitiveFinancialRestricted === "function" && core_isSensitiveFinancialRestricted();

  $("#headerBanner").innerHTML = `
    <div class="banner-top">
      <div>
        <h1 class="banner-title">Expense</h1>
        <p class="banner-sub">Head-Wise Transaction Details &middot; Date &amp; Head Filters, Excel/Print Downloads &amp; Payment Vouchers</p>
      </div>
      <div class="banner-actions">
        ${perms.canCreate ? `
          <button type="button" class="btn btn-danger btn-sm" onclick="openExpenseEntryModal()">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
            Record Expense
          </button>
        ` : ""}
        ${(perms.canCreate || perms.canEdit) ? `
          <button type="button" class="btn btn-white btn-sm" onclick="openExpenseHeadsModal()">
            Manage Heads
          </button>
        ` : ""}
      </div>
    </div>
  `;
  $("#statCards").innerHTML = "";

  $("#pageContent").innerHTML = `
    ${isSensitiveRestricted ? `
      <div style="background: rgba(245, 54, 92, 0.1); border: 1px solid rgba(245, 54, 92, 0.35); border-left: 4px solid var(--danger); border-radius: 10px; padding: 10px 14px; margin-bottom: 14px; font-size: 12.5px; color: var(--text-main);">
        &#128274; Summary financial totals are hidden by Super Admin (<b>Restrict Sensitive Financial Reports</b>).
      </div>
    ` : ""}

    <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 14px; margin-bottom: 20px;">
      <div class="card" style="padding: 1.1rem 1.25rem;">
        <div style="font-size: 0.72rem; font-weight: 700; color: var(--text-muted); text-transform: uppercase;">Total Fee Inflow</div>
        <div style="font-size: 1.35rem; font-weight: 700; color: var(--success); margin-top: 4px;">${isSensitiveRestricted ? "Restricted" : rs(totalCollections)}</div>
      </div>
      <div class="card" style="padding: 1.1rem 1.25rem;">
        <div style="font-size: 0.72rem; font-weight: 700; color: var(--text-muted); text-transform: uppercase;">Filtered Expense (Debit)</div>
        <div id="expFilteredStatVal" style="font-size: 1.35rem; font-weight: 700; color: var(--danger); margin-top: 4px;">--</div>
        <small id="expFilteredStatCount" style="color: var(--text-muted); font-weight: 600;"></small>
      </div>
      <div class="card" style="padding: 1.1rem 1.25rem;">
        <div style="font-size: 0.72rem; font-weight: 700; color: var(--text-muted); text-transform: uppercase;">Total All-Time Expense</div>
        <div style="font-size: 1.35rem; font-weight: 700; color: var(--warning); margin-top: 4px;">${isSensitiveRestricted ? "Restricted" : rs(totalExpenses)}</div>
      </div>
      <div class="card" style="padding: 1.1rem 1.25rem;">
        <div style="font-size: 0.72rem; font-weight: 700; color: var(--text-muted); text-transform: uppercase;">Net Cash Balance</div>
        <div style="font-size: 1.35rem; font-weight: 700; color: ${netBalance >= 0 ? 'var(--primary)' : 'var(--danger)'}; margin-top: 4px;">${isSensitiveRestricted ? "Restricted" : rs(netBalance)}</div>
      </div>
    </div>

    <!-- HEAD WISE TRANSACTION DETAILS CARD -->
    <div class="card">
      <div class="card-header" style="flex-wrap:wrap; gap:10px;">
        <div>
          <div class="card-title">Head Wise Transaction Details</div>
          <div class="card-subtitle">Manage Expenses &amp; Filter by Date Range, Transaction Head or Payment Mode</div>
        </div>
      </div>
      <div class="card-body" style="padding: 1.25rem 1.4rem;">
        <!-- Date & Head Filter Bar -->
        <div class="exp-filter-grid" style="background: var(--bg-subtle-panel); border: 1px solid var(--border-subtle); border-radius: 10px; padding: 14px 16px; margin-bottom: 18px;">
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" for="expStartDate" style="font-weight:700;">Start Date</label>
            <input type="date" class="form-control" id="expStartDate" value="${esc(_iesExpUi.allDates ? "" : _iesExpUi.startDate)}">
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" for="expEndDate" style="font-weight:700;">End Date</label>
            <input type="date" class="form-control" id="expEndDate" value="${esc(_iesExpUi.allDates ? "" : _iesExpUi.endDate)}">
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" for="expHeadFilter" style="font-weight:700;">Transaction Head</label>
            <select class="form-select" id="expHeadFilter">
              <option value="all"${_iesExpUi.head === "all" ? " selected" : ""}>All Heads</option>
              ${heads.map(h => `<option value="${esc(h)}"${String(_iesExpUi.head || "").toLowerCase() === h.toLowerCase() ? " selected" : ""}>${esc(h)}</option>`).join("")}
            </select>
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" for="expModeFilter" style="font-weight:700;">Payment Mode</label>
            <select class="form-select" id="expModeFilter">
              <option value="all"${_iesExpUi.mode === "all" ? " selected" : ""}>All Modes</option>
              ${["Cash", "Bank Transfer", "UPI", "Card", "Cheque/DD"].map(m => `<option value="${m}"${_iesExpUi.mode === m ? " selected" : ""}>${m}</option>`).join("")}
            </select>
          </div>
          <div class="exp-filter-actions">
            <button type="button" class="btn btn-primary btn-sm" onclick="iesApplyExpenseFilters()" style="min-height:38px; padding:0 16px;">Apply</button>
            <button type="button" class="btn btn-secondary btn-sm" onclick="iesResetExpenseDatePreset('month')" style="min-height:38px;">This Month</button>
            <button type="button" class="btn btn-outline btn-sm" onclick="iesResetExpenseDatePreset('all')" style="min-height:38px;">All Dates</button>
          </div>
        </div>

        <!-- Active Filter Range Summary + Export/Search Toolbar -->
        <div id="expRangeSummaryLine" style="font-weight:700; font-size:0.92rem; color:var(--text-main); margin-bottom:10px;"></div>
        <div class="hw-table-toolbar" style="margin-bottom: 12px;">
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            ${perms.canExport ? `
              <div class="btn-group" style="display:inline-flex; border-radius:6px; overflow:hidden; box-shadow: 0 2px 6px rgba(94,114,228,0.18);">
                <button type="button" class="btn btn-primary btn-sm" style="border-radius:0;" onclick="iesExportExpensesExcel()">Excel</button>
                <button type="button" class="btn btn-primary btn-sm" style="border-radius:0; border-left:1px solid rgba(255,255,255,0.2);" onclick="iesCopyExpensesClipboard()">Copy</button>
                <button type="button" class="btn btn-primary btn-sm" style="border-radius:0; border-left:1px solid rgba(255,255,255,0.2);" onclick="iesPrintExpensesSheet()">Print</button>
              </div>
            ` : ""}
          </div>
          <div class="hw-table-search-wrap">
            <label for="expSearchInput" style="font-size:0.82rem; font-weight:600; color:var(--text-muted); margin:0;">Search:</label>
            <input type="text" class="form-control" id="expSearchInput" value="${esc(_iesExpUi.search)}" placeholder="Particular, remarks, mode...">
          </div>
        </div>

        <!-- Head-Wise Transactions Table -->
        <div class="table-responsive" style="border:1px solid var(--border-subtle); border-radius:8px; margin-bottom:10px;">
          <table class="argon-table" style="margin:0;">
            <thead>
              <tr>
                <th style="width:46px;">Sl</th>
                <th>Transaction Date</th>
                <th>Transaction Head</th>
                <th>Payment Particular</th>
                <th>Paid/Received By</th>
                <th>Remarks</th>
                <th style="text-align:right;">Debit</th>
                <th style="text-align:right;">Credit</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody id="expLedgerTbody"></tbody>
            <tfoot id="expLedgerTfoot"></tfoot>
          </table>
        </div>
        <div id="expEntriesInfo" style="font-size:0.78rem; color:var(--text-muted);"></div>
      </div>
    </div>
  `;

  ["expStartDate", "expEndDate", "expHeadFilter", "expModeFilter"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener("change", iesApplyExpenseFilters);
  });

  const searchEl = document.getElementById("expSearchInput");
  if (searchEl) {
    searchEl.addEventListener("input", () => {
      _iesExpUi.search = searchEl.value || "";
      renderExpenseTableSection();
    });
  }

  renderExpenseTableSection();
}
