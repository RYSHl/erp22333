// ==========================================
// MODULE 5: FEE COUNTER & CASHIER COLLECTION
// ==========================================
function feeClassCountMap() {
  const counts = {};
  (S.stu || []).forEach(s => {
    counts[s.cls] = (counts[s.cls] || 0) + 1;
  });
  return counts;
}

function feeStudentSortRank(s, q, qRoll) {
  if (!q) return 0;
  const rollStr = String(s.roll != null ? s.roll : "").toLowerCase();
  const nameStr = (s.name || "").toLowerCase();
  const admStr = (s.adm || "").toLowerCase();
  if (qRoll && rollStr === qRoll) return 0;
  if (qRoll && rollStr.startsWith(qRoll)) return 1;
  if (nameStr.startsWith(q)) return 2;
  if (admStr === q) return 3;
  return 4;
}

function filterFeeStudents(classVal, queryStr) {
  const q = (queryStr || "").trim().toLowerCase();
  const qRoll = q.replace(/^#/, "");
  return (S.stu || [])
    .filter(s => {
      if (classVal && classVal !== "all" && s.cls !== classVal) return false;
      if (!q) return true;
      const rollStr = String(s.roll != null ? s.roll : "").toLowerCase();
      const nameStr = (s.name || "").toLowerCase();
      const admStr = (s.adm || "").toLowerCase();
      return nameStr.includes(q) || (qRoll && rollStr.includes(qRoll)) || admStr.includes(q);
    })
    .sort((a, b) => {
      const rankDiff = feeStudentSortRank(a, q, qRoll) - feeStudentSortRank(b, q, qRoll);
      if (rankDiff !== 0) return rankDiff;
      const clsDiff = CLS.indexOf(a.cls) - CLS.indexOf(b.cls);
      if (clsDiff !== 0) return clsDiff;
      return (Number(a.roll) || 9999) - (Number(b.roll) || 9999) || (a.name || "").localeCompare(b.name || "");
    });
}

function buildFeeClassOptions(selectedVal) {
  const counts = feeClassCountMap();
  return [
    `<option value="all"${!selectedVal || selectedVal === "all" ? " selected" : ""}>All Classes (${(S.stu || []).length})</option>`,
    ...CLS.map(c => `<option value="${c}"${selectedVal === c ? " selected" : ""}>Class ${rom(c)} (${counts[c] || 0})</option>`)
  ].join("");
}

function populateFeeStudentSelect(selectEl, countEl, classVal, queryStr, preferredId) {
  if (!selectEl) return;
  const currentVal = preferredId != null ? String(preferredId) : selectEl.value;
  const matches = filterFeeStudents(classVal, queryStr);
  if (countEl) {
    countEl.textContent = `${matches.length} ${matches.length === 1 ? "student" : "students"} matched`;
  }
  if (!matches.length) {
    selectEl.innerHTML = `<option value="">No matching students found</option>`;
    return;
  }
  selectEl.innerHTML = matches.map(s => {
    const fineInfo = typeof calculateStudentLateFine === "function" ? calculateStudentLateFine(s) : { fine: 0 };
    const fineTag = fineInfo.fine > 0 ? ` + Fine ${rs(fineInfo.fine)}` : "";
    return `
      <option value="${s.id}">
        Roll #${s.roll != null ? s.roll : "-"} &middot; ${esc(s.name)} (Class ${rom(s.cls)}-${esc(s.sec || "A")}) &middot; ${esc(s.adm)} &middot; Dues: ${rs(s.due)}${fineTag}
      </option>
    `;
  }).join("");
  if (currentVal && matches.some(s => String(s.id) === currentVal)) {
    selectEl.value = currentVal;
  } else {
    selectEl.value = String(matches[0].id);
  }
}

function renderPendingDuesRows() {
  const tbody = $("#pendingDuesTbody");
  const titleEl = $("#pendingDuesTitle");
  if (!tbody) return;

  const clsVal = ($("#duesClassFilter") && $("#duesClassFilter").value) || "all";
  const q = ($("#duesSearchInput") && $("#duesSearchInput").value) || "";
  const allPending = (S.stu || []).filter(s => (s.due || 0) > 0);
  const filteredPending = filterFeeStudents(clsVal, q).filter(s => (s.due || 0) > 0);

  if (titleEl) {
    titleEl.textContent = clsVal === "all" && !q.trim()
      ? `Pending Fee Dues (${allPending.length} Students)`
      : `Pending Fee Dues (${filteredPending.length} of ${allPending.length} Students)`;
  }

  tbody.innerHTML = filteredPending.length ? filteredPending.map(s => {
    const fineInfo = typeof calculateStudentLateFine === "function"
      ? calculateStudentLateFine(s)
      : { fine: 0, overdueMonths: 0, unpaidMonths: [] };
    const monthsText = (fineInfo.unpaidMonths || []).length
      ? fineInfo.unpaidMonths.map(ym => typeof formatAcademicFeeMonthLabel === "function" ? formatAcademicFeeMonthLabel(ym, true) : ym).join(", ")
      : "Pending Balance";
    const totalPayable = (Number(s.due) || 0) + (fineInfo.fine || 0);
    return `
      <tr>
        <td><span class="badge badge-secondary">#${s.roll != null ? s.roll : "-"}</span></td>
        <td><code>${esc(s.adm)}</code></td>
        <td><b>${esc(s.name)}</b></td>
        <td>Class ${rom(s.cls)}-${esc(s.sec || "A")}</td>
        <td>${esc(s.father || s.guardian || "-")}</td>
        <td>${esc(s.phone || "-")}</td>
        <td><small style="color: var(--text-muted); font-weight: 600;">${esc(monthsText)}</small></td>
        <td><b style="color: var(--danger);">${rs(s.due)}</b></td>
        <td>
          ${fineInfo.fine > 0
            ? `<span class="badge badge-danger" title="${esc(fineInfo.summaryText || "")}">${rs(fineInfo.fine)} (${fineInfo.overdueMonths} mo)</span>`
            : `<span style="color: var(--text-muted); font-size: 0.8rem;">Rs. 0</span>`}
        </td>
        <td><b style="color: var(--primary);">${rs(totalPayable)}</b></td>
        <td>
          <button class="btn btn-primary btn-sm" onclick="quickSelectStudentForPayment(${s.id})">Collect</button>
        </td>
      </tr>
    `;
  }).join("") : `
    <tr><td colspan="11" style="text-align: center; color: ${allPending.length ? "var(--text-muted)" : "var(--success)"}; padding: 25px;">${allPending.length ? "No pending dues match the selected class or name/roll filter." : "All student fees are fully cleared!"}</td></tr>
  `;
}

function renderReceiptRegisterRows() {
  const tbody = $("#receiptRegisterTbody");
  const titleEl = $("#receiptRegisterTitle");
  if (!tbody) return;

  const clsVal = ($("#receiptClassFilter") && $("#receiptClassFilter").value) || "all";
  const q = (($("#receiptSearchInput") && $("#receiptSearchInput").value) || "").trim().toLowerCase();
  const qClean = q.replace(/^#/, "");
  const allPays = (S.pays || []).slice().reverse();

  const stuById = {};
  (S.stu || []).forEach(s => { stuById[s.id] = s; });

  const filtered = allPays.filter(p => {
    if (clsVal && clsVal !== "all" && p.cls !== clsVal) return false;
    if (!q) return true;
    const stu = stuById[p.id];
    const rollStr = stu && stu.roll != null ? String(stu.roll).toLowerCase() : "";
    const admStr = stu && stu.adm ? stu.adm.toLowerCase() : "";
    return (p.name || "").toLowerCase().includes(q)
      || String(p.no || "").toLowerCase().includes(qClean)
      || (qClean && rollStr.includes(qClean))
      || admStr.includes(q);
  });

  const shown = (clsVal === "all" && !q) ? filtered.slice(0, 25) : filtered;
  if (titleEl) {
    titleEl.textContent = (clsVal === "all" && !q)
      ? `Receipt Register (${allPays.length} Collections)`
      : `Receipt Register (${filtered.length} of ${allPays.length} Collections)`;
  }

  tbody.innerHTML = shown.length ? shown.map(p => {
    const stu = stuById[p.id];
    const rollLabel = stu && stu.roll != null ? ` (Roll #${stu.roll})` : "";
    const extras = [];
    if ((p.fineAmt || 0) > 0) extras.push(`Fine: ${rs(p.fineAmt)}`);
    if ((p.discountAmt || 0) > 0) extras.push(`Disc: -${rs(p.discountAmt)}`);
    const extraHtml = extras.length
      ? `<br><small style="color: var(--text-muted); font-size: 0.72rem;">${esc(extras.join(" · "))}</small>`
      : "";
    return `
      <tr>
        <td><b>#${p.no}</b></td>
        <td>${p.date}</td>
        <td><b>${esc(p.name)}</b><small style="color: var(--text-muted);">${esc(rollLabel)}</small></td>
        <td>Class ${rom(p.cls)}</td>
        <td><b style="color: ${p.amt < 0 ? "var(--danger)" : "var(--success)"};">${rs(p.amt)}</b>${extraHtml}</td>
        <td><span class="badge ${p.mode === "Refund" ? "badge-danger" : "badge-info"}">${p.mode}</span></td>
        <td>${esc(p.by || "Sunita Devi")}</td>
        <td><button class="btn btn-secondary btn-sm" onclick="viewReceiptModal(${p.no})">View / Print</button></td>
      </tr>
    `;
  }).join("") : `
    <tr><td colspan="8" style="text-align: center; color: var(--text-muted); padding: 24px;">No fee receipts match the current filter.</td></tr>
  `;
}

const _iesFeeUi = {
  selectedClass: "all",
  selectedStudentId: null,
  asOfDate: "",
  searchQuery: "",
  checkedKeys: {},
  payNowMap: {},
  paymentMode: "Cash",
  paidAmount: 0,
  discount: 0,
  remarks: "",
  manualPaid: false
};

function _iesGetFeeAsOfDate() {
  const fallback = typeof today === "function" ? today() : iesGetSchoolIsoDate();
  if (_iesFeeUi.asOfDate && /^\d{4}-\d{2}-\d{2}$/.test(_iesFeeUi.asOfDate)) {
    return _iesFeeUi.asOfDate;
  }
  _iesFeeUi.asOfDate = fallback;
  return fallback;
}

function _iesGetCurrentTime12hIST() {
  if (typeof iesGetSchoolNow === "function") {
    return iesGetSchoolNow().time12.replace(/\s+/g, "");
  }
  return "10:00AM";
}

function _iesFormatDisplayDateTime(isoDate) {
  const dmy = typeof iesFormatDateDMY === "function" ? iesFormatDateDMY(isoDate, isoDate) : isoDate;
  return `${dmy} ${_iesGetCurrentTime12hIST()}`;
}

function _iesFmtDec(n) {
  return (Number(n) || 0).toFixed(2);
}

function _iesPopulateHeadwiseStudentSelect(selectEl, classVal, preferredId) {
  if (!selectEl) return null;
  const students = filterFeeStudents(classVal, "");
  if (!students.length) {
    selectEl.innerHTML = `<option value="">No students in class</option>`;
    return null;
  }
  selectEl.innerHTML = students.map(s => {
    const pinLabel = s.adm ? `, Pin: ${esc(s.adm)}` : "";
    return `<option value="${s.id}">${esc(s.name)} (Class ${rom(s.cls)}-${esc(s.sec || "A")}, Roll ${s.roll != null ? s.roll : "-"}${pinLabel})</option>`;
  }).join("");

  let chosen = students.find(s => Number(s.id) === Number(preferredId));
  if (!chosen) {
    // Prefer a student with pending dues on initial load for immediate clarity, else first student
    chosen = students.find(s => (Number(s.due) || 0) > 0) || students[0];
  }
  selectEl.value = String(chosen.id);
  return chosen;
}

function _iesResetHeadwiseSelectionsForStudent(s, asOfDate) {
  _iesFeeUi.checkedKeys = {};
  _iesFeeUi.payNowMap = {};
  _iesFeeUi.paymentMode = "Cash";
  _iesFeeUi.paidAmount = 0;
  _iesFeeUi.discount = 0;
  _iesFeeUi.remarks = "";
  _iesFeeUi.manualPaid = false;

  if (!s) return;
  const stmt = typeof buildStudentFeeYearStatement === "function"
    ? buildStudentFeeYearStatement(s, asOfDate)
    : { rows: [] };
  stmt.rows.forEach(r => {
    if (r.remaining > 0) {
      _iesFeeUi.payNowMap[r.key] = Math.round(r.remaining);
    }
  });
}

function _iesGetSelectedLedgerRows(stmt) {
  const out = [];
  (stmt.rows || []).forEach(r => {
    if (r.remaining > 0 && _iesFeeUi.checkedKeys[r.key]) {
      const val = _iesFeeUi.payNowMap[r.key] !== undefined
        ? Math.min(r.remaining, Math.max(0, Math.round(Number(_iesFeeUi.payNowMap[r.key]) || 0)))
        : Math.round(r.remaining);
      if (val > 0) {
        out.push({ key: r.key, payNow: val, row: r });
      }
    }
  });
  return out;
}

function _iesRecalcHeadwisePaymentBar() {
  const s = (S.stu || []).find(x => Number(x.id) === Number(_iesFeeUi.selectedStudentId));
  const asOfDate = _iesGetFeeAsOfDate();
  const stmt = s && typeof buildStudentFeeYearStatement === "function"
    ? buildStudentFeeYearStatement(s, asOfDate)
    : { rows: [], totalPayable: 0 };

  const selectedItems = _iesGetSelectedLedgerRows(stmt);
  const selectedTotal = selectedItems.reduce((sum, item) => sum + item.payNow, 0);

  const canEditDiscount = typeof canCurrentUserEditFeeDiscount === "function"
    ? canCurrentUserEditFeeDiscount()
    : ["SuperAdmin", "Admin", "Accounts"].includes(currentRole);

  if (!canEditDiscount) {
    _iesFeeUi.discount = 0;
  } else {
    _iesFeeUi.discount = Math.min(selectedTotal, Math.max(0, Math.round(Number(_iesFeeUi.discount) || 0)));
  }

  if (!_iesFeeUi.manualPaid) {
    _iesFeeUi.paidAmount = Math.max(0, selectedTotal - _iesFeeUi.discount);
  }

  const totalTendered = Math.max(0, Math.round(Number(_iesFeeUi.paidAmount) || 0));
  const dueRemainder = Math.max(0, selectedTotal - (totalTendered + _iesFeeUi.discount));
  const netCollectionTotal = Math.max(0, selectedTotal - _iesFeeUi.discount);

  const setVal = (id, v) => {
    const el = document.getElementById(id);
    if (el && document.activeElement !== el) el.value = String(Math.round(v));
  };
  const setAlways = (id, v) => {
    const el = document.getElementById(id);
    if (el) el.value = String(Math.round(v));
  };

  setAlways("hwAmountInput", selectedTotal);
  const modeEl = document.getElementById("hwPaymentModeSelect");
  if (modeEl && document.activeElement !== modeEl) {
    modeEl.value = _iesFeeUi.paymentMode || "Cash";
  }
  setVal("hwPaidInput", totalTendered);
  setVal("hwDiscountInput", _iesFeeUi.discount);
  setAlways("hwDueInput", dueRemainder);
  setAlways("hwBalanceInput", netCollectionTotal);

  const selCountEl = document.getElementById("hwSelectedCountInfo");
  if (selCountEl) {
    selCountEl.textContent = selectedItems.length
      ? `${selectedItems.length} item(s) selected · Total: ${rs(selectedTotal)}`
      : "Tick [Pay] boxes above to collect";
  }

  const warnEl = document.getElementById("hwOverpayHint");
  if (warnEl) {
    if (selectedTotal > 0 && (totalTendered + _iesFeeUi.discount) > selectedTotal) {
      warnEl.textContent = `Paid + Discount (${rs(totalTendered + _iesFeeUi.discount)}) exceeds selected Amount (${rs(selectedTotal)}).`;
      warnEl.style.display = "block";
    } else {
      warnEl.style.display = "none";
    }
  }
}

function renderHeadwiseStudentSection() {
  const s = (S.stu || []).find(x => Number(x.id) === Number(_iesFeeUi.selectedStudentId));
  const asOfDate = _iesGetFeeAsOfDate();
  const canDeleteReceipt = typeof canCurrentUserDeleteFeeReceipt === "function"
    ? canCurrentUserDeleteFeeReceipt()
    : ["SuperAdmin", "Admin"].includes(currentRole);

  const headerEl = document.getElementById("hwStudentHeader");
  const tbodyEl = document.getElementById("hwLedgerTbody");
  const tfootEl = document.getElementById("hwLedgerTfoot");
  const entriesInfoEl = document.getElementById("hwEntriesInfo");
  const histTbodyEl = document.getElementById("hwStudentHistoryTbody");
  const histTitleEl = document.getElementById("hwStudentHistoryTitle");
  const pinInputEl = document.getElementById("hwStudentPinInput");
  const txnDateEl = document.getElementById("hwTxnDateInput");

  if (txnDateEl) {
    txnDateEl.value = _iesFormatDisplayDateTime(asOfDate);
  }
  if (pinInputEl && s && document.activeElement !== pinInputEl) {
    pinInputEl.value = s.adm || "";
  }

  if (!s) {
    if (headerEl) headerEl.innerHTML = `<span style="color: var(--danger); font-weight: 700;">No student selected.</span>`;
    if (tbodyEl) tbodyEl.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:24px; color:var(--text-muted);">Select a class and student above to load the full-year fee schedule.</td></tr>`;
    if (tfootEl) tfootEl.innerHTML = "";
    if (entriesInfoEl) entriesInfoEl.textContent = "Showing 0 entries";
    if (histTbodyEl) histTbodyEl.innerHTML = "";
    _iesRecalcHeadwisePaymentBar();
    return;
  }

  const stmt = typeof buildStudentFeeYearStatement === "function"
    ? buildStudentFeeYearStatement(s, asOfDate)
    : { rows: [], totalFee: 0, totalFine: 0, totalGrand: 0, totalPaid: 0, totalDiscount: 0, totalAdjusted: 0, totalPayable: 0, session: "2026-27" };

  if (headerEl) {
    const rteTag = s.fundingType === "rte"
      ? `<span class="badge badge-info" style="margin-left:8px;">RTE 25% Quota (Fee Exempt)</span>`
      : "";
    headerEl.innerHTML = `
      <div style="display:flex; align-items:center; flex-wrap:wrap; gap:12px;">
        <span style="color:#c53030; font-size:1.05rem; font-weight:800;">
          Fee Details for ${esc(String(s.name || "").toUpperCase())} (${esc(s.adm || "-")}) (Class: ${rom(s.cls)}, Roll: ${s.roll != null ? s.roll : "-"})
        </span>
        ${rteTag}
        <button type="button" class="btn btn-success btn-sm" onclick="openFeeStructureEditorModal({ type: '${s.admType === "renewal" ? "renewal" : "admission"}', cls: '${esc(s.cls)}' })">
          Update Fee Structure
        </button>
      </div>
      <div style="font-size:0.78rem; color:var(--text-muted); font-weight:600;">
        Session ${esc(stmt.session)} (Apr&ndash;Mar) &middot; Overdue Fine Rule: Rs. 20/mo after 10th of next month
      </div>
    `;
  }

  const q = (_iesFeeUi.searchQuery || "").trim().toLowerCase();
  const visibleRows = q
    ? stmt.rows.filter(r =>
        (r.particular || "").toLowerCase().includes(q)
        || (r.tenure || "").toLowerCase().includes(q)
        || (r.dueDateDisplay || "").toLowerCase().includes(q)
        || (r.clearedOnDisplay || "").toLowerCase().includes(q)
      )
    : stmt.rows;

  if (tbodyEl) {
    tbodyEl.innerHTML = visibleRows.length ? visibleRows.map(r => {
      const isFine = r.kind === "fine";
      const rowColorStyle = isFine ? "color: var(--danger); font-style: italic;" : "";
      const particularColor = isFine ? "color: var(--danger); font-style: italic;" : "color: var(--primary); font-weight: 600;";
      const tenureColor = isFine ? "color: var(--danger); font-style: italic;" : "color: var(--info); font-weight: 500;";
      const numColor = isFine ? "color: var(--danger); font-style: italic;" : "color: var(--primary); font-weight: 600;";

      const payNowVal = r.remaining > 0
        ? (_iesFeeUi.payNowMap[r.key] !== undefined ? _iesFeeUi.payNowMap[r.key] : Math.round(r.remaining))
        : 0;
      const isChecked = r.remaining > 0 && Boolean(_iesFeeUi.checkedKeys[r.key]);

      const payNowCell = r.cleared || r.remaining <= 0
        ? `<input type="number" class="form-control" value="0" readonly disabled style="width:82px; text-align:right; background:var(--bg-subtle-panel); color:var(--text-muted); padding:4px 8px; font-size:0.82rem;">`
        : `<input type="number" class="form-control" min="0" max="${Math.round(r.remaining)}" value="${payNowVal}"
             data-paynow-key="${esc(r.key)}"
             oninput="_iesOnPayNowInput('${esc(r.key)}', this.value, ${Math.round(r.remaining)})"
             style="width:82px; text-align:right; font-weight:700; padding:4px 8px; font-size:0.82rem; ${isFine ? "color:var(--danger); border-color:rgba(229,83,83,0.45);" : ""}">`;

      const statusCell = r.cleared || r.remaining <= 0
        ? `<span style="color:var(--primary); font-size:0.78rem; font-weight:600; white-space:nowrap;">Cleared On ${esc(r.clearedOnDisplay || "-")}</span>`
        : `<label style="display:inline-flex; align-items:center; gap:6px; cursor:pointer; font-weight:700; color:var(--primary); margin:0; white-space:nowrap;">
             <input type="checkbox" ${isChecked ? "checked" : ""} onchange="_iesToggleLedgerRowCheck('${esc(r.key)}', this.checked)" style="width:15px; height:15px; accent-color:var(--primary); cursor:pointer;">
             <span>Pay</span>
           </label>`;

      return `
        <tr style="${isFine ? "background: rgba(245, 54, 92, 0.035);" : ""}">
          <td style="${particularColor}">${esc(r.particular)}</td>
          <td style="${tenureColor} white-space:nowrap;">${esc(r.tenure)}</td>
          <td style="${rowColorStyle} white-space:nowrap;">${esc(r.dueDateDisplay)}</td>
          <td style="text-align:right; ${numColor}">${_iesFmtDec(r.total)}</td>
          <td style="text-align:right; ${numColor}">${_iesFmtDec(r.adjustedTotal)}</td>
          <td style="width:98px;">${payNowCell}</td>
          <td style="min-width:135px;">${statusCell}</td>
        </tr>
      `;
    }).join("") : `
      <tr><td colspan="7" style="text-align:center; padding:20px; color:var(--text-muted);">No fee rows match "${esc(_iesFeeUi.searchQuery)}".</td></tr>
    `;
  }

  if (tfootEl) {
    tfootEl.innerHTML = `
      <tr style="background: var(--bg-subtle-panel); font-weight: 800; border-top: 2px solid var(--border-subtle);">
        <td>Total</td>
        <td style="color: var(--primary);">
          Fee: ${_iesFmtDec(stmt.totalFee)}, Fine: ${_iesFmtDec(stmt.totalFine)}, Discount: ${_iesFmtDec(stmt.totalDiscount)}
        </td>
        <td></td>
        <td style="text-align:right; color: var(--primary);">${_iesFmtDec(stmt.totalGrand)}</td>
        <td style="text-align:right; color: var(--primary); line-height:1.35;">
          Paid: ${_iesFmtDec(stmt.totalPaid)}
          ${stmt.totalDiscount > 0 ? `<br><small style="color:var(--info);">Adjusted: ${_iesFmtDec(stmt.totalDiscount)}</small>` : ""}
        </td>
        <td style="text-align:right; color: var(--primary);">${_iesFmtDec(stmt.totalPayable)}</td>
        <td id="hwSelectedCountInfo" style="font-size:0.74rem; color:var(--text-muted); font-weight:600;"></td>
      </tr>
    `;
  }

  if (entriesInfoEl) {
    entriesInfoEl.textContent = visibleRows.length
      ? `Showing 1 to ${visibleRows.length} of ${stmt.rows.length} entries`
      : `Showing 0 of ${stmt.rows.length} entries`;
  }

  // Render Student Payment History strip with Reason + Delete reversal
  const stuPays = (S.pays || []).filter(p => Number(p.id) === Number(s.id)).slice().reverse();
  if (histTitleEl) {
    histTitleEl.textContent = `Payment History (${stuPays.length} Receipt${stuPays.length === 1 ? "" : "s"})`;
  }
  if (histTbodyEl) {
    histTbodyEl.innerHTML = stuPays.length ? stuPays.map(p => {
      const details = [
        p.feeMonth ? p.feeMonth : "",
        (p.fineAmt || 0) > 0 ? `Fine: ${rs(p.fineAmt)}` : "",
        (p.discountAmt || 0) > 0 ? `Disc: ${rs(p.discountAmt)}` : ""
      ].filter(Boolean).join(" · ");
      const deleteCtrl = canDeleteReceipt
        ? `<div style="display:flex; align-items:center; gap:6px; flex-wrap:nowrap;">
             <input type="text" class="form-control" id="hwDelReason_${p.no}" placeholder="Reason for deletion" style="min-width:155px; max-width:210px; padding:4px 8px; font-size:0.78rem;">
             <button type="button" class="btn btn-danger btn-sm" onclick="_iesDeleteStudentReceipt(${p.no})" style="white-space:nowrap;">Delete</button>
           </div>`
        : `<span style="font-size:0.74rem; color:var(--text-muted);">Admin Only</span>`;
      return `
        <tr>
          <td><b>#${p.no}</b></td>
          <td style="white-space:nowrap;">${esc(typeof iesFormatDateDMY === "function" ? iesFormatDateDMY(p.date, p.date) : p.date)}</td>
          <td><small style="color:var(--text-muted);">${esc(details || p.ref || "Fee Receipt")}</small></td>
          <td><span class="badge ${p.mode === "Refund" ? "badge-danger" : "badge-info"}">${esc(p.mode)}</span></td>
          <td><b style="color:${p.amt < 0 ? "var(--danger)" : "var(--success)"};">${rs(p.amt)}</b></td>
          <td>${esc(p.by || "Counter")}</td>
          <td>
            <div style="display:flex; align-items:center; gap:6px; justify-content:flex-end; flex-wrap:wrap;">
              <button type="button" class="btn btn-secondary btn-sm" onclick="viewReceiptModal(${p.no})">View / Print</button>
              ${deleteCtrl}
            </div>
          </td>
        </tr>
      `;
    }).join("") : `
      <tr><td colspan="7" style="text-align:center; padding:12px; color:var(--text-muted); font-size:0.82rem;">No receipts recorded for ${esc(s.name)} yet.</td></tr>
    `;
  }

  _iesRecalcHeadwisePaymentBar();
}

function _iesToggleLedgerRowCheck(rowKey, isChecked) {
  if (isChecked) {
    _iesFeeUi.checkedKeys[rowKey] = true;
  } else {
    delete _iesFeeUi.checkedKeys[rowKey];
  }
  _iesFeeUi.manualPaid = false;
  _iesRecalcHeadwisePaymentBar();
}

function _iesOnPayNowInput(rowKey, rawVal, maxRemaining) {
  const num = Math.max(0, Math.min(maxRemaining, Math.round(Number(rawVal) || 0)));
  _iesFeeUi.payNowMap[rowKey] = num;
  if (num > 0 && !_iesFeeUi.checkedKeys[rowKey]) {
    _iesFeeUi.checkedKeys[rowKey] = true;
    // Sync checkbox visually in same row
    const inp = document.querySelector(`[data-paynow-key="${CSS.escape(rowKey)}"]`);
    const tr = inp ? inp.closest("tr") : null;
    const cb = tr ? tr.querySelector('input[type="checkbox"]') : null;
    if (cb) cb.checked = true;
  }
  _iesFeeUi.manualPaid = false;
  _iesRecalcHeadwisePaymentBar();
}

function _iesSelectAllUnpaidRows(selectAll) {
  const s = (S.stu || []).find(x => Number(x.id) === Number(_iesFeeUi.selectedStudentId));
  if (!s) return;
  const stmt = typeof buildStudentFeeYearStatement === "function"
    ? buildStudentFeeYearStatement(s, _iesGetFeeAsOfDate())
    : { rows: [] };
  _iesFeeUi.checkedKeys = {};
  if (selectAll) {
    stmt.rows.forEach(r => {
      if (r.remaining > 0) {
        _iesFeeUi.checkedKeys[r.key] = true;
        _iesFeeUi.payNowMap[r.key] = Math.round(r.remaining);
      }
    });
  }
  _iesFeeUi.manualPaid = false;
  renderHeadwiseStudentSection();
}

function _iesDeleteStudentReceipt(receiptNo) {
  const canDeleteReceipt = typeof canCurrentUserDeleteFeeReceipt === "function"
    ? canCurrentUserDeleteFeeReceipt()
    : ["SuperAdmin", "Admin"].includes(currentRole);
  if (!canDeleteReceipt) {
    showToast("Only Admin / SuperAdmin can delete receipts.", "danger");
    return;
  }
  const reasonEl = document.getElementById(`hwDelReason_${receiptNo}`);
  const reason = (reasonEl ? reasonEl.value : "").trim();
  if (!reason) {
    showToast("Please enter a reason for deletion before deleting the receipt.", "warning");
    if (reasonEl) reasonEl.focus();
    return;
  }

  if (typeof reverseHeadwiseFeePayment !== "function") {
    showToast("Receipt reversal engine unavailable.", "danger");
    return;
  }
  const rev = reverseHeadwiseFeePayment(receiptNo, reason);
  if (!rev) {
    showToast(`Receipt #${receiptNo} not found.`, "warning");
    return;
  }

  const s = rev.student;
  _iesPersistFeeAction({
    action: "delete_receipt",
    receiptNo: Number(receiptNo),
    reason,
    studentId: s ? s.id : rev.receipt.id,
    adm: s ? s.adm : rev.receipt.adm,
    due: s ? s.due : 0,
    unpaidMonths: s && Array.isArray(s.unpaidMonths) ? s.unpaidMonths : [],
    feeLedger: s ? s.feeLedger : null
  }, "Receipt reversal");

  logAction(`Deleted Fee Receipt #${receiptNo} (${rs(rev.receipt.amt)}) for ${rev.receipt.name} — Reason: ${reason}`);
  showToast(`&#10003; Receipt #${receiptNo} deleted and dues restored.`, "info");
  _iesResetHeadwiseSelectionsForStudent(s, _iesGetFeeAsOfDate());
  renderFeeCounter();
}

function iesExportStudentLedgerExcel() {
  const s = (S.stu || []).find(x => Number(x.id) === Number(_iesFeeUi.selectedStudentId));
  if (!s) {
    showToast("Select a student first.", "warning");
    return;
  }
  const stmt = buildStudentFeeYearStatement(s, _iesGetFeeAsOfDate());
  const rows = [
    ["Student", s.name, "Admission No", s.adm, "Class", rom(s.cls), "Roll", s.roll || "-", "Session", stmt.session],
    [],
    ["Fee Particular", "Fee Tenure", "Due Date", "Total", "Paid/Adjusted", "Balance Payable", "Status"]
  ];
  stmt.rows.forEach(r => {
    rows.push([
      r.particular,
      r.tenure,
      r.dueDateDisplay || "-",
      _iesFmtDec(r.total),
      _iesFmtDec(r.adjustedTotal),
      _iesFmtDec(r.remaining),
      r.cleared ? `Cleared On ${r.clearedOnDisplay || "-"}` : "Unpaid"
    ]);
  });
  rows.push([
    "Total",
    `Fee: ${_iesFmtDec(stmt.totalFee)}, Fine: ${_iesFmtDec(stmt.totalFine)}, Discount: ${_iesFmtDec(stmt.totalDiscount)}`,
    "",
    _iesFmtDec(stmt.totalGrand),
    _iesFmtDec(stmt.totalAdjusted),
    _iesFmtDec(stmt.totalPayable),
    ""
  ]);
  const csv = rows.map(line => line.map(cell => `"${String(cell ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `fee_ledger_${s.adm}_${stmt.session}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
  showToast(`Exported ledger for ${esc(s.name)}.`, "success");
}

function iesCopyStudentLedgerClipboard() {
  const s = (S.stu || []).find(x => Number(x.id) === Number(_iesFeeUi.selectedStudentId));
  if (!s) return;
  const stmt = buildStudentFeeYearStatement(s, _iesGetFeeAsOfDate());
  const lines = [
    `Fee Details for ${s.name} (${s.adm}) - Class ${rom(s.cls)}, Roll ${s.roll || "-"}`,
    "Fee Particular\tFee Tenure\tDue Date\tTotal\tPaid/Adjusted\tRemaining\tStatus",
    ...stmt.rows.map(r => [
      r.particular,
      r.tenure,
      r.dueDateDisplay || "-",
      _iesFmtDec(r.total),
      _iesFmtDec(r.adjustedTotal),
      _iesFmtDec(r.remaining),
      r.cleared ? `Cleared On ${r.clearedOnDisplay || "-"}` : "Unpaid"
    ].join("\t")),
    `Total\tFee: ${_iesFmtDec(stmt.totalFee)}, Fine: ${_iesFmtDec(stmt.totalFine)}, Discount: ${_iesFmtDec(stmt.totalDiscount)}\t\t${_iesFmtDec(stmt.totalGrand)}\t${_iesFmtDec(stmt.totalAdjusted)}\t${_iesFmtDec(stmt.totalPayable)}\t`
  ];
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(lines.join("\n")).then(() => {
      showToast("Copied full-year fee ledger to clipboard.", "success");
    }).catch(() => {
      showToast("Clipboard copy blocked by browser.", "warning");
    });
  } else {
    showToast("Clipboard API not available in this browser.", "warning");
  }
}

function iesPrintStudentLedgerTable() {
  const s = (S.stu || []).find(x => Number(x.id) === Number(_iesFeeUi.selectedStudentId));
  if (!s) return;
  const stmt = buildStudentFeeYearStatement(s, _iesGetFeeAsOfDate());
  const html = `
    <div style="font-family: 'Inter', Arial, sans-serif; color:#111; padding:10px;">
      <div style="text-align:center; margin-bottom:14px;">
        <h2 style="margin:0;">${esc(SCHOOL_NAME)}</h2>
        <div style="font-size:12px; color:#555;">${esc(SCHOOL_FULL_ADDR)}</div>
        <h3 style="margin:8px 0 4px;">Student Full-Year Fee Statement (${esc(stmt.session)})</h3>
        <div style="font-size:13px;"><b>${esc(s.name)}</b> (${esc(s.adm)}) &middot; Class ${rom(s.cls)} &middot; Roll ${s.roll != null ? s.roll : "-"}</div>
      </div>
      <table style="width:100%; border-collapse:collapse; font-size:12px;">
        <thead>
          <tr style="background:#f1f5f9;">
            <th style="border:1px solid #cbd5e1; padding:6px; text-align:left;">Fee Particular</th>
            <th style="border:1px solid #cbd5e1; padding:6px; text-align:left;">Fee Tenure</th>
            <th style="border:1px solid #cbd5e1; padding:6px; text-align:left;">Due Date</th>
            <th style="border:1px solid #cbd5e1; padding:6px; text-align:right;">Total</th>
            <th style="border:1px solid #cbd5e1; padding:6px; text-align:right;">Paid/Adjusted</th>
            <th style="border:1px solid #cbd5e1; padding:6px; text-align:right;">Payable</th>
            <th style="border:1px solid #cbd5e1; padding:6px; text-align:left;">Status</th>
          </tr>
        </thead>
        <tbody>
          ${stmt.rows.map(r => `
            <tr style="${r.kind === "fine" ? "color:#c53030; font-style:italic;" : ""}">
              <td style="border:1px solid #cbd5e1; padding:5px;">${esc(r.particular)}</td>
              <td style="border:1px solid #cbd5e1; padding:5px;">${esc(r.tenure)}</td>
              <td style="border:1px solid #cbd5e1; padding:5px;">${esc(r.dueDateDisplay)}</td>
              <td style="border:1px solid #cbd5e1; padding:5px; text-align:right;">${_iesFmtDec(r.total)}</td>
              <td style="border:1px solid #cbd5e1; padding:5px; text-align:right;">${_iesFmtDec(r.adjustedTotal)}</td>
              <td style="border:1px solid #cbd5e1; padding:5px; text-align:right;">${_iesFmtDec(r.remaining)}</td>
              <td style="border:1px solid #cbd5e1; padding:5px;">${r.cleared ? `Cleared On ${esc(r.clearedOnDisplay || "-")}` : "Unpaid"}</td>
            </tr>
          `).join("")}
        </tbody>
        <tfoot>
          <tr style="font-weight:700; background:#f8fafc;">
            <td style="border:1px solid #cbd5e1; padding:6px;">Total</td>
            <td style="border:1px solid #cbd5e1; padding:6px;">Fee: ${_iesFmtDec(stmt.totalFee)}, Fine: ${_iesFmtDec(stmt.totalFine)}, Disc: ${_iesFmtDec(stmt.totalDiscount)}</td>
            <td style="border:1px solid #cbd5e1; padding:6px;"></td>
            <td style="border:1px solid #cbd5e1; padding:6px; text-align:right;">${_iesFmtDec(stmt.totalGrand)}</td>
            <td style="border:1px solid #cbd5e1; padding:6px; text-align:right;">Paid: ${_iesFmtDec(stmt.totalPaid)}</td>
            <td style="border:1px solid #cbd5e1; padding:6px; text-align:right;">${_iesFmtDec(stmt.totalPayable)}</td>
            <td style="border:1px solid #cbd5e1; padding:6px;"></td>
          </tr>
        </tfoot>
      </table>
    </div>
  `;
  if (typeof printElementHtml === "function") {
    printElementHtml(html, `Fee Statement - ${s.name}`);
  }
}

function iesPrintFullFeePage() {
  const s = (S.stu || []).find(x => Number(x.id) === Number(_iesFeeUi.selectedStudentId));
  if (!s) return;
  const stmt = buildStudentFeeYearStatement(s, _iesGetFeeAsOfDate());
  const stuPays = (S.pays || []).filter(p => Number(p.id) === Number(s.id));
  const histHtml = stuPays.length ? `
    <h4 style="margin:18px 0 8px;">Payment History</h4>
    <table style="width:100%; border-collapse:collapse; font-size:12px;">
      <thead>
        <tr style="background:#f1f5f9;">
          <th style="border:1px solid #cbd5e1; padding:6px; text-align:left;">Receipt #</th>
          <th style="border:1px solid #cbd5e1; padding:6px; text-align:left;">Date</th>
          <th style="border:1px solid #cbd5e1; padding:6px; text-align:left;">Particulars</th>
          <th style="border:1px solid #cbd5e1; padding:6px; text-align:left;">Mode</th>
          <th style="border:1px solid #cbd5e1; padding:6px; text-align:right;">Paid</th>
        </tr>
      </thead>
      <tbody>
        ${stuPays.map(p => `
          <tr>
            <td style="border:1px solid #cbd5e1; padding:5px;">#${p.no}</td>
            <td style="border:1px solid #cbd5e1; padding:5px;">${esc(p.date)}</td>
            <td style="border:1px solid #cbd5e1; padding:5px;">${esc(p.feeMonth || p.ref || "Fee Payment")}</td>
            <td style="border:1px solid #cbd5e1; padding:5px;">${esc(p.mode)}</td>
            <td style="border:1px solid #cbd5e1; padding:5px; text-align:right;">${_iesFmtDec(p.amt)}</td>
          </tr>
        `).join("")}
      </tbody>
    </table>
  ` : "";

  const html = `
    <div style="font-family: 'Inter', Arial, sans-serif; color:#111; padding:10px;">
      <div style="text-align:center; margin-bottom:14px;">
        <h2 style="margin:0;">${esc(SCHOOL_NAME)}</h2>
        <div style="font-size:12px; color:#555;">${esc(SCHOOL_FULL_ADDR)}</div>
        <h3 style="margin:8px 0 4px;">Complete Student Fee Dossier &middot; Session ${esc(stmt.session)}</h3>
        <div style="font-size:13px;"><b>${esc(s.name)}</b> (${esc(s.adm)}) &middot; Class ${rom(s.cls)} &middot; Roll ${s.roll != null ? s.roll : "-"} &middot; Guardian: ${esc(s.father || s.guardian || "-")}</div>
      </div>
      <table style="width:100%; border-collapse:collapse; font-size:11.5px;">
        <thead>
          <tr style="background:#f1f5f9;">
            <th style="border:1px solid #cbd5e1; padding:5px; text-align:left;">Fee Particular</th>
            <th style="border:1px solid #cbd5e1; padding:5px; text-align:left;">Fee Tenure</th>
            <th style="border:1px solid #cbd5e1; padding:5px; text-align:left;">Due Date</th>
            <th style="border:1px solid #cbd5e1; padding:5px; text-align:right;">Total</th>
            <th style="border:1px solid #cbd5e1; padding:5px; text-align:right;">Paid/Adjusted</th>
            <th style="border:1px solid #cbd5e1; padding:5px; text-align:right;">Balance</th>
            <th style="border:1px solid #cbd5e1; padding:5px; text-align:left;">Status</th>
          </tr>
        </thead>
        <tbody>
          ${stmt.rows.map(r => `
            <tr style="${r.kind === "fine" ? "color:#c53030; font-style:italic;" : ""}">
              <td style="border:1px solid #cbd5e1; padding:4px 5px;">${esc(r.particular)}</td>
              <td style="border:1px solid #cbd5e1; padding:4px 5px;">${esc(r.tenure)}</td>
              <td style="border:1px solid #cbd5e1; padding:4px 5px;">${esc(r.dueDateDisplay)}</td>
              <td style="border:1px solid #cbd5e1; padding:4px 5px; text-align:right;">${_iesFmtDec(r.total)}</td>
              <td style="border:1px solid #cbd5e1; padding:4px 5px; text-align:right;">${_iesFmtDec(r.adjustedTotal)}</td>
              <td style="border:1px solid #cbd5e1; padding:4px 5px; text-align:right;">${_iesFmtDec(r.remaining)}</td>
              <td style="border:1px solid #cbd5e1; padding:4px 5px;">${r.cleared ? `Cleared On ${esc(r.clearedOnDisplay || "-")}` : "Unpaid"}</td>
            </tr>
          `).join("")}
        </tbody>
        <tfoot>
          <tr style="font-weight:700; background:#f8fafc;">
            <td style="border:1px solid #cbd5e1; padding:5px;">Total</td>
            <td style="border:1px solid #cbd5e1; padding:5px;">Fee: ${_iesFmtDec(stmt.totalFee)}, Fine: ${_iesFmtDec(stmt.totalFine)}, Disc: ${_iesFmtDec(stmt.totalDiscount)}</td>
            <td style="border:1px solid #cbd5e1; padding:5px;"></td>
            <td style="border:1px solid #cbd5e1; padding:5px; text-align:right;">${_iesFmtDec(stmt.totalGrand)}</td>
            <td style="border:1px solid #cbd5e1; padding:5px; text-align:right;">Paid: ${_iesFmtDec(stmt.totalPaid)}</td>
            <td style="border:1px solid #cbd5e1; padding:5px; text-align:right;">${_iesFmtDec(stmt.totalPayable)}</td>
            <td style="border:1px solid #cbd5e1; padding:5px;"></td>
          </tr>
        </tfoot>
      </table>
      ${histHtml}
    </div>
  `;
  if (typeof printElementHtml === "function") {
    printElementHtml(html, `Full Fee Page - ${s.name}`);
  }
}

function renderFeeCounter() {
  if (typeof syncFromServerState === "function") {
    syncFromServerState(false).then(changed => {
      if (changed && typeof currentView === "string" && currentView === "fee" && (typeof _iesIsEditingInputActive !== "function" || !_iesIsEditingInputActive())) {
        renderFeeCounter();
      }
    }).catch(() => {});
  }

  const asOfDate = _iesGetFeeAsOfDate();
  const pendingStudents = (S.stu || []).filter(s => (s.due || 0) > 0);
  const totalPrincipalDueSum = pendingStudents.reduce((acc, s) => acc + (Number(s.due) || 0), 0);
  const totalFineSum = pendingStudents.reduce((acc, s) => {
    const fi = typeof calculateStudentLateFine === "function" ? calculateStudentLateFine(s, asOfDate) : { fine: 0 };
    return acc + (fi.fine || 0);
  }, 0);
  const totalDueSum = totalPrincipalDueSum + totalFineSum;

  const canEditDiscount = typeof canCurrentUserEditFeeDiscount === "function"
    ? canCurrentUserEditFeeDiscount()
    : ["SuperAdmin", "Admin", "Accounts"].includes(currentRole);
  const canChangeCalcDate = typeof canCurrentUserDeleteFeeReceipt === "function"
    ? canCurrentUserDeleteFeeReceipt()
    : ["SuperAdmin", "Admin"].includes(currentRole);

  $("#headerBanner").innerHTML = `
    <div class="banner-top">
      <div>
        <h1 class="banner-title">Student Fee &amp; Payment Ledger</h1>
        <p class="banner-sub">Manage Your Students Fee Efficiently &middot; Full-Year Apr&ndash;Mar Ledger, Auto Rs. 20/mo Late Fine after 10th &amp; Headwise Collection</p>
      </div>
      <div class="banner-actions">
        ${(typeof sa_hasPermission !== "function" || sa_hasPermission("adm", "create")) ? `
          <button class="btn btn-success btn-sm" onclick="openAddStudentModal()">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
            Admit New Student
          </button>
        ` : ""}
        <button class="btn btn-white btn-sm" onclick="openFeeStructureEditorModal({ type: 'admission', cls: '1' })">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
          Edit Fee Structure
        </button>
        <button class="btn btn-white btn-sm" onclick="bulkGenerateMonthlyFees()">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 14 14"></polyline></svg>
          Generate Monthly Dues (All Students)
        </button>
      </div>
    </div>
  `;
  $("#statCards").innerHTML = "";

  $("#pageContent").innerHTML = `
    <!-- Standard Fee Tier Strip -->
    <div class="card" style="margin-bottom: 18px;">
      <div class="card-body" style="padding: 0.9rem 1.4rem; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px;">
        <div style="font-size: 0.82rem; display: flex; align-items: center; flex-wrap: wrap; gap: 8px;">
          <b>Standard Monthly Fees:</b>
          <span>Nursery&ndash;UKG: <span class="badge badge-primary">${rs(getMonthlyFee("Nursery"))}</span></span>
          <span>Class 1&ndash;5: <span class="badge badge-primary">${rs(getMonthlyFee("1"))}</span></span>
          <span>Class 6&ndash;8: <span class="badge badge-primary">${rs(getMonthlyFee("6"))}</span></span>
          <span>Class 9&ndash;10: <span class="badge badge-primary">${rs(getMonthlyFee("9"))}</span></span>
          <span class="badge badge-warning" title="Academic session runs April to March. Unpaid monthly fees incur Rs. 20 fine on the 10th of the next month and add Rs. 20 every month until paid.">Late Fine: Rs. 20/mo after 10th</span>
          <button type="button" class="btn btn-outline btn-sm" onclick="openFeeStructureEditorModal({ type: 'admission', cls: '1', viewMode: 'matrix' })">
            View / Edit All Classes
          </button>
        </div>
        <div style="text-align: right;">
          <span style="font-size: 0.82rem; color: var(--text-muted);">Total Outstanding Across School: </span>
          <b style="color: var(--danger); font-size: 1.05rem;">${rs(totalDueSum)}</b>
          ${totalFineSum > 0 ? `<br><small style="color: var(--text-muted);">Fees: ${rs(totalPrincipalDueSum)} + Late Fines: ${rs(totalFineSum)}</small>` : ""}
        </div>
      </div>
    </div>

    <!-- MAIN FULL-YEAR HEADWISE FEE LEDGER CARD -->
    <div class="card" style="margin-bottom: 24px;" id="hwMainLedgerCard">
      <div class="card-body" style="padding: 1.4rem;">
        <!-- Top Selector Row (Class, Students, OR, Student PIN, Date) -->
        <div class="hw-selector-grid">
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" for="hwClassFilter" style="font-weight:700;">Class</label>
            <select class="form-select" id="hwClassFilter">
              ${buildFeeClassOptions(_iesFeeUi.selectedClass)}
            </select>
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" for="hwStudentSelect" style="font-weight:700;">Students</label>
            <select class="form-select" id="hwStudentSelect"></select>
          </div>
          <div class="hw-selector-or">OR</div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" for="hwStudentPinInput" style="font-weight:700;">Student PIN / Adm No.</label>
            <input type="text" class="form-control" id="hwStudentPinInput" placeholder="e.g. IES-2026-0001">
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" for="hwAsOfDateInput" style="font-weight:700;">Date</label>
            <input type="date" class="form-control" id="hwAsOfDateInput" value="${esc(asOfDate)}" ${canChangeCalcDate ? "" : "readonly title='Only Admin can change calculation date'"}>
          </div>
        </div>

        <!-- Student Header + Update Fee Structure Button -->
        <div id="hwStudentHeader" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; padding-bottom:14px; border-bottom:1px solid var(--border-subtle); margin-bottom:14px;"></div>

        <!-- Fees To Be Paid Toolbar -->
        <div style="margin-bottom:10px;">
          <div style="color: var(--success); font-weight: 700; font-size: 0.92rem; margin-bottom: 8px;">Fees To Be Paid</div>
          <div class="hw-table-toolbar">
            <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
              <div class="btn-group" style="display:inline-flex; border-radius:6px; overflow:hidden; box-shadow: 0 2px 6px rgba(94,114,228,0.18);">
                <button type="button" class="btn btn-primary btn-sm" style="border-radius:0;" onclick="iesExportStudentLedgerExcel()">Excel</button>
                <button type="button" class="btn btn-primary btn-sm" style="border-radius:0; border-left:1px solid rgba(255,255,255,0.2);" onclick="iesCopyStudentLedgerClipboard()">Copy</button>
                <button type="button" class="btn btn-primary btn-sm" style="border-radius:0; border-left:1px solid rgba(255,255,255,0.2);" onclick="iesPrintStudentLedgerTable()">Print</button>
              </div>
              <button type="button" class="btn btn-outline btn-sm" onclick="_iesSelectAllUnpaidRows(true)">Select All Unpaid</button>
              <button type="button" class="btn btn-secondary btn-sm" onclick="_iesSelectAllUnpaidRows(false)">Clear</button>
            </div>
            <div class="hw-table-search-wrap">
              <label for="hwTableSearchInput" style="font-size:0.82rem; font-weight:600; color:var(--text-muted); margin:0;">Search:</label>
              <input type="text" class="form-control" id="hwTableSearchInput" value="${esc(_iesFeeUi.searchQuery)}" placeholder="Filter month, fine...">
            </div>
          </div>
        </div>

        <!-- Full-Year Fees To Be Paid Table -->
        <div class="table-responsive" style="border:1px solid var(--border-subtle); border-radius:8px; margin-bottom:10px;">
          <table class="argon-table" style="margin:0;">
            <thead>
              <tr>
                <th>Fee Particular</th>
                <th>Fee Tenure</th>
                <th>Due Date</th>
                <th style="text-align:right;">Total</th>
                <th style="text-align:right;">Paid/Adjusted</th>
                <th style="width:104px;">Pay Now</th>
                <th style="min-width:140px;">Status</th>
              </tr>
            </thead>
            <tbody id="hwLedgerTbody"></tbody>
            <tfoot id="hwLedgerTfoot"></tfoot>
          </table>
        </div>
        <div id="hwEntriesInfo" style="font-size:0.78rem; color:var(--text-muted); margin-bottom:18px;"></div>

        <!-- Student Payment History (with Reason for Deletion & Delete Reversal) -->
        <div style="border:1px solid var(--border-subtle); border-radius:8px; overflow:hidden; margin-bottom:20px;">
          <div style="background:var(--bg-subtle-panel); padding:10px 14px; display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid var(--border-subtle);">
            <b id="hwStudentHistoryTitle" style="font-size:0.86rem; color:var(--text-main);">Payment History</b>
            <small style="color:var(--text-muted); font-size:0.76rem;">Admin can reverse an entry by specifying a deletion reason</small>
          </div>
          <div class="table-responsive">
            <table class="argon-table" style="margin:0; font-size:0.82rem;">
              <thead>
                <tr>
                  <th>Receipt #</th>
                  <th>Date</th>
                  <th>Particulars</th>
                  <th>Mode</th>
                  <th>Amount</th>
                  <th>Cashier</th>
                  <th style="text-align:right;">Action</th>
                </tr>
              </thead>
              <tbody id="hwStudentHistoryTbody"></tbody>
            </table>
          </div>
        </div>

        <!-- Collect Fee (Headwise Payment Bar) -->
        <form id="headwiseCollectForm" style="background:var(--bg-subtle-panel); border:1px solid var(--border-subtle); border-radius:10px; padding:16px 18px;">
          <div style="color: var(--success); font-weight: 700; font-size: 0.94rem; margin-bottom: 12px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <span>Collect Fee</span>
            <small style="color:var(--text-muted); font-weight:500; font-size:0.76rem;">Check <b>[Pay]</b> on one or all months above, choose payment mode &amp; optional discount</small>
          </div>

          <div class="hw-collect-amounts-grid">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label" for="hwAmountInput">Amount</label>
              <input type="number" class="form-control" id="hwAmountInput" value="0" readonly style="font-weight:700; background:var(--bg-card-header); color:var(--text-main);">
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label" for="hwPaymentModeSelect">Payment Mode</label>
              <select class="form-select" id="hwPaymentModeSelect">
                <option value="Cash" ${_iesFeeUi.paymentMode === "Cash" ? "selected" : ""}>Cash</option>
                <option value="Card" ${_iesFeeUi.paymentMode === "Card" ? "selected" : ""}>Card</option>
                <option value="Cheque/DD" ${_iesFeeUi.paymentMode === "Cheque/DD" ? "selected" : ""}>Cheque / DD</option>
                <option value="Online" ${_iesFeeUi.paymentMode === "Online" ? "selected" : ""}>UPI / Online</option>
              </select>
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label" for="hwPaidInput">Paid Amount</label>
              <input type="number" class="form-control" id="hwPaidInput" min="0" value="0" style="font-weight:700;">
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:4px;">
                <label class="form-label" for="hwDiscountInput">Discount</label>
                <span class="badge ${canEditDiscount ? "badge-info" : "badge-secondary"}" style="font-size:9px; margin-bottom:4px;">${canEditDiscount ? (currentRole === "Accounts" ? "Accounts" : "Admin") : "Locked"}</span>
              </div>
              <input type="number" class="form-control" id="hwDiscountInput" min="0" value="0" ${canEditDiscount ? "" : "disabled title='Only Admin / SuperAdmin / Accounts can grant discounts'"}>
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label" for="hwDueInput">Due</label>
              <input type="number" class="form-control" id="hwDueInput" value="0" readonly style="font-weight:700; background:var(--bg-card-header); color:var(--danger);">
            </div>
          </div>

          <div class="hw-collect-meta-grid">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label" for="hwBalanceInput">Total</label>
              <input type="number" class="form-control" id="hwBalanceInput" value="0" readonly title="Total = Amount - Discount (Paid Amount + Due)" style="font-weight:700; background:var(--bg-card-header); color:var(--primary);">
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label" for="hwTxnDateInput">Txn Date</label>
              <input type="text" class="form-control" id="hwTxnDateInput" value="${esc(_iesFormatDisplayDateTime(asOfDate))}" readonly style="background:var(--bg-card-header); font-size:0.84rem;">
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label" for="hwRemarksInput">Remarks</label>
              <input type="text" class="form-control" id="hwRemarksInput" value="${esc(_iesFeeUi.remarks)}" placeholder="Payment Remarks">
            </div>
            <button type="submit" class="btn btn-danger hw-submit-btn">
              Add Headwise Payment
            </button>
          </div>

          <small id="hwOverpayHint" style="display:none; color:var(--danger); margin-top:8px; font-weight:600;"></small>
        </form>

        <div style="margin-top:16px; display:flex; justify-content:flex-start; gap:10px;">
          <button type="button" class="btn btn-info btn-sm" onclick="iesPrintFullFeePage()">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 6 2 18 2 18 9"></polyline><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path><rect x="6" y="14" width="12" height="8"></rect></svg>
            Print Full Page
          </button>
        </div>
      </div>
    </div>

    <!-- School-Wide Outstanding Dues Table -->
    <div class="card" style="margin-bottom: 24px;">
      <div class="card-header" style="flex-wrap: wrap; gap: 12px;">
        <div class="card-title" id="pendingDuesTitle">Pending Fee Dues (${pendingStudents.length} Students)</div>
        <div class="toolbar-filters" style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
          <select class="form-select" id="duesClassFilter" style="width: auto; min-width: 140px;" aria-label="Filter Pending Dues by Class">
            ${buildFeeClassOptions("all")}
          </select>
          <input type="text" class="form-control" id="duesSearchInput" placeholder="Search name or roll no..." style="width: 210px;" aria-label="Search Pending Dues by Name or Roll Number">
          <button class="btn btn-outline btn-sm" onclick="exportDuesCsv()">Export Dues CSV</button>
        </div>
      </div>
      <div class="card-body" style="padding: 0;">
        <div class="table-responsive">
          <table class="argon-table">
            <thead>
              <tr>
                <th style="width: 70px;">Roll</th>
                <th>Admission No</th>
                <th>Student Name</th>
                <th>Class</th>
                <th>Guardian</th>
                <th>Contact Phone</th>
                <th>Pending Months</th>
                <th>Fee Due</th>
                <th>Late Fine</th>
                <th>Total Payable</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody id="pendingDuesTbody"></tbody>
          </table>
        </div>
      </div>
    </div>

    <div class="grid-2-1">
      <!-- Receipts Log -->
      <div class="card">
        <div class="card-header" style="flex-wrap: wrap; gap: 12px;">
          <div class="card-title" id="receiptRegisterTitle">Receipt Register (${(S.pays || []).length} Collections)</div>
          <div class="toolbar-filters" style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
            <select class="form-select" id="receiptClassFilter" style="width: auto; min-width: 140px;" aria-label="Filter Receipt Register by Class">
              ${buildFeeClassOptions("all")}
            </select>
            <input type="text" class="form-control" id="receiptSearchInput" placeholder="Search name, roll no, receipt #..." style="width: 220px;" aria-label="Search Receipts by Name, Roll Number, or Receipt Number">
          </div>
        </div>
        <div class="card-body" style="padding: 0;">
          <div class="table-responsive">
            <table class="argon-table">
              <thead>
                <tr>
                  <th>Receipt #</th>
                  <th>Date</th>
                  <th>Student Name</th>
                  <th>Class</th>
                  <th>Total Paid</th>
                  <th>Mode</th>
                  <th>Cashier</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody id="receiptRegisterTbody"></tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Concession & Refund Card -->
      <div class="card">
        <div class="card-header">
          <div class="card-title">Concessions &amp; Refund Adjustments</div>
          <span class="badge badge-warning">Admin / Accounts</span>
        </div>
        <div class="card-body">
          <p style="font-size: 0.8rem; color: #525f7f; margin-bottom: 14px;">
            Apply approved concessions (sibling, staff child, EWS) or record authorized refund reversals with full audit tracking.
          </p>

          <form id="concessionRefundForm">
            <div class="form-grid-2">
              <div class="form-group">
                <label class="form-label" for="crClassFilter">Filter Class</label>
                <select class="form-select" id="crClassFilter">
                  ${buildFeeClassOptions("all")}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="crStudentQuery">Name / Roll No.</label>
                <input type="text" class="form-control" id="crStudentQuery" placeholder="Name or Roll No...">
              </div>
            </div>

            <div class="form-group">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
                <label class="form-label" for="crStudentSelect" style="margin-bottom: 0;">Target Student</label>
                <small id="crMatchCount" style="color: var(--text-muted); font-weight: 600;"></small>
              </div>
              <select class="form-select" id="crStudentSelect"></select>
            </div>

            <div class="form-grid-2">
              <div class="form-group">
                <label class="form-label">Amount (Rs. )</label>
                <input type="number" class="form-control" id="crAmountInput" min="1" placeholder="Amount in Rs. ">
              </div>
              <div class="form-group">
                <label class="form-label">Reason / Justification</label>
                <input type="text" class="form-control" id="crReasonInput" placeholder="e.g. Merit, Sibling, Correction">
              </div>
            </div>

            <div style="display: flex; gap: 10px; margin-top: 14px;">
              <button type="button" class="btn btn-outline btn-sm" onclick="grantFeeConcession()">Apply Concession</button>
              <button type="button" class="btn btn-danger btn-sm" onclick="processFeeRefund()">Record Reversing Refund</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  `;

  // Wire Top Selectors for Headwise Fee Ledger
  const hwClassEl = $("#hwClassFilter");
  const hwStudentEl = $("#hwStudentSelect");
  const hwPinEl = $("#hwStudentPinInput");
  const hwDateEl = $("#hwAsOfDateInput");
  const hwSearchEl = $("#hwTableSearchInput");

  const initStu = _iesPopulateHeadwiseStudentSelect(
    hwStudentEl,
    _iesFeeUi.selectedClass,
    _iesFeeUi.selectedStudentId
  );
  const resolvedId = initStu ? initStu.id : null;
  if (_iesFeeUi.selectedStudentId !== resolvedId) {
    _iesFeeUi.selectedStudentId = resolvedId;
    _iesResetHeadwiseSelectionsForStudent(initStu, asOfDate);
  } else if (initStu && Object.keys(_iesFeeUi.payNowMap).length === 0) {
    _iesResetHeadwiseSelectionsForStudent(initStu, asOfDate);
  }
  renderHeadwiseStudentSection();

  if (hwClassEl) {
    hwClassEl.addEventListener("change", () => {
      _iesFeeUi.selectedClass = hwClassEl.value || "all";
      const s = _iesPopulateHeadwiseStudentSelect(hwStudentEl, _iesFeeUi.selectedClass, null);
      _iesFeeUi.selectedStudentId = s ? s.id : null;
      _iesResetHeadwiseSelectionsForStudent(s, _iesGetFeeAsOfDate());
      renderHeadwiseStudentSection();
    });
  }

  if (hwStudentEl) {
    hwStudentEl.addEventListener("change", () => {
      const sid = parseInt(hwStudentEl.value, 10);
      const s = !isNaN(sid) ? (S.stu || []).find(x => x.id === sid) : null;
      _iesFeeUi.selectedStudentId = s ? s.id : null;
      _iesResetHeadwiseSelectionsForStudent(s, _iesGetFeeAsOfDate());
      renderHeadwiseStudentSection();
    });
  }

  if (hwPinEl) {
    const matchStudentByPin = () => {
      const q = (hwPinEl.value || "").trim().toLowerCase();
      if (!q) return;
      const found = (S.stu || []).find(s => String(s.adm || "").toLowerCase() === q)
        || (S.stu || []).find(s => String(s.adm || "").toLowerCase().includes(q) || String(s.roll || "") === q);
      if (found) {
        _iesFeeUi.selectedClass = found.cls;
        if (hwClassEl) hwClassEl.value = found.cls;
        _iesPopulateHeadwiseStudentSelect(hwStudentEl, found.cls, found.id);
        _iesFeeUi.selectedStudentId = found.id;
        _iesResetHeadwiseSelectionsForStudent(found, _iesGetFeeAsOfDate());
        renderHeadwiseStudentSection();
      }
    };
    hwPinEl.addEventListener("change", matchStudentByPin);
    hwPinEl.addEventListener("keydown", e => {
      if (e.key === "Enter") {
        e.preventDefault();
        matchStudentByPin();
      }
    });
  }

  if (hwDateEl) {
    hwDateEl.addEventListener("change", () => {
      if (hwDateEl.value) {
        _iesFeeUi.asOfDate = hwDateEl.value;
        const s = (S.stu || []).find(x => Number(x.id) === Number(_iesFeeUi.selectedStudentId));
        if (s && typeof buildStudentFeeYearStatement === "function") {
          const stmt = buildStudentFeeYearStatement(s, _iesFeeUi.asOfDate);
          stmt.rows.forEach(r => {
            if (r.remaining > 0 && _iesFeeUi.payNowMap[r.key] === undefined) {
              _iesFeeUi.payNowMap[r.key] = Math.round(r.remaining);
            }
          });
        }
        renderHeadwiseStudentSection();
      }
    });
  }

  if (hwSearchEl) {
    hwSearchEl.addEventListener("input", () => {
      _iesFeeUi.searchQuery = hwSearchEl.value || "";
      renderHeadwiseStudentSection();
    });
  }

  // Wire Collect Fee mode, paid amount & discount inputs
  const hwModeSelEl = $("#hwPaymentModeSelect");
  if (hwModeSelEl) {
    hwModeSelEl.addEventListener("change", () => {
      _iesFeeUi.paymentMode = hwModeSelEl.value || "Cash";
    });
  }
  const hwPaidEl = $("#hwPaidInput");
  if (hwPaidEl) {
    hwPaidEl.addEventListener("input", () => {
      _iesFeeUi.paidAmount = Math.max(0, Math.round(Number(hwPaidEl.value) || 0));
      _iesFeeUi.manualPaid = true;
      _iesRecalcHeadwisePaymentBar();
    });
  }
  const hwDiscEl = $("#hwDiscountInput");
  if (hwDiscEl) {
    hwDiscEl.addEventListener("input", () => {
      _iesFeeUi.discount = Math.max(0, Math.round(Number(hwDiscEl.value) || 0));
      _iesRecalcHeadwisePaymentBar();
    });
  }

  const hwRemarksEl = $("#hwRemarksInput");
  if (hwRemarksEl) {
    hwRemarksEl.addEventListener("input", () => {
      _iesFeeUi.remarks = hwRemarksEl.value || "";
    });
  }

  // Wire Headwise Payment Submission
  const hwForm = $("#headwiseCollectForm");
  if (hwForm) {
    hwForm.addEventListener("submit", e => {
      e.preventDefault();
      if (typeof guardActionPerm === "function" && !guardActionPerm("create", "collect fee payment", "fee")) return;

      const s = (S.stu || []).find(x => Number(x.id) === Number(_iesFeeUi.selectedStudentId));
      if (!s) {
        showToast("Please select a valid student first.", "warning");
        return;
      }

      const txnDate = _iesGetFeeAsOfDate();
      const stmt = buildStudentFeeYearStatement(s, txnDate);
      const selectedRows = _iesGetSelectedLedgerRows(stmt);
      if (!selectedRows.length) {
        showToast("Tick [Pay] on at least one unpaid fee row in the table above.", "warning");
        return;
      }

      const selectedTotal = selectedRows.reduce((sum, item) => sum + item.payNow, 0);
      const modeSel = document.getElementById("hwPaymentModeSelect");
      const selectedMode = (modeSel && modeSel.value) || _iesFeeUi.paymentMode || "Cash";
      _iesFeeUi.paymentMode = selectedMode;
      const paidAmt = Math.max(0, Math.round(Number(_iesFeeUi.paidAmount) || 0));
      const cash = selectedMode === "Cash" ? paidAmt : 0;
      const card = selectedMode === "Card" ? paidAmt : 0;
      const cheque = selectedMode === "Cheque/DD" ? paidAmt : 0;
      const online = selectedMode === "Online" ? paidAmt : 0;
      const totalTendered = paidAmt;
      const allowDiscountNow = typeof canCurrentUserEditFeeDiscount === "function"
        ? canCurrentUserEditFeeDiscount()
        : ["SuperAdmin", "Admin", "Accounts"].includes(currentRole);
      const discountAmt = allowDiscountNow
        ? Math.min(selectedTotal, Math.max(0, Math.round(Number(_iesFeeUi.discount) || 0)))
        : 0;

      if ((totalTendered + discountAmt) <= 0) {
        showToast("Enter a Paid Amount or Discount.", "warning");
        return;
      }
      if ((totalTendered + discountAmt) > selectedTotal) {
        showToast(`Payment + Discount (${rs(totalTendered + discountAmt)}) cannot exceed selected Amount (${rs(selectedTotal)}).`, "warning");
        return;
      }

      const applied = applyHeadwiseFeePayment(s, {
        selectedRows: selectedRows.map(x => ({ key: x.key, payNow: x.payNow })),
        cash,
        card,
        cheque,
        online,
        discount: discountAmt,
        txnDate
      });

      if (!applied) {
        showToast("Unable to allocate payment across the selected rows.", "warning");
        return;
      }

      const receiptNo = S.cfg.rno++;
      const remarks = (_iesFeeUi.remarks || "").trim();
      const paymentRecord = {
        no: receiptNo,
        date: txnDate,
        id: s.id,
        adm: s.adm,
        roll: s.roll,
        name: s.name,
        cls: s.cls,
        baseAmt: applied.baseAmt,
        fineAmt: applied.fineAmt,
        discountAmt: applied.discountAmt,
        amt: applied.amt,
        feeMonth: applied.feeMonth,
        mode: applied.mode,
        modeBreakdown: applied.modeBreakdown,
        allocations: applied.allocations,
        ref: remarks || ("Counter-" + applied.mode),
        by: currentRole === "Admin" || currentRole === "SuperAdmin" ? "Administrator" : "Sunita Devi"
      };

      S.pays.push(paymentRecord);
      _iesPersistFeeAction({
        action: "collect",
        studentId: s.id,
        adm: s.adm,
        due: s.due,
        unpaidMonths: Array.isArray(s.unpaidMonths) ? s.unpaidMonths : [],
        feeLedger: s.feeLedger,
        payment: paymentRecord,
        nextReceiptNo: S.cfg.rno
      }, "Headwise fee collection");

      const breakdownLog = [
        applied.fineAmt > 0 ? `Fine ${rs(applied.fineAmt)}` : "",
        applied.discountAmt > 0 ? `Discount ${rs(applied.discountAmt)}` : ""
      ].filter(Boolean).join(", ");
      logAction(`Fee ${rs(applied.amt)} collected from ${s.name} [${applied.feeMonth}]${breakdownLog ? ` (${breakdownLog})` : ""} (Receipt #${receiptNo})`);
      showToast(`&#10003; Fee ${rs(applied.amt)} collected from ${esc(s.name)} (Receipt #${receiptNo})`, "success");

      _iesResetHeadwiseSelectionsForStudent(s, txnDate);
      renderFeeCounter();
      viewReceiptModal(receiptNo);
    });
  }

  // Wire Concession & Refund student selectors
  const crClassEl = $("#crClassFilter");
  const crQueryEl = $("#crStudentQuery");
  const crSelect = $("#crStudentSelect");
  const crCountEl = $("#crMatchCount");

  const refreshCrStudentDropdown = (preferredId) => {
    populateFeeStudentSelect(crSelect, crCountEl, crClassEl ? crClassEl.value : "all", crQueryEl ? crQueryEl.value : "", preferredId);
  };

  if (crClassEl) crClassEl.addEventListener("change", () => refreshCrStudentDropdown());
  if (crQueryEl) crQueryEl.addEventListener("input", () => refreshCrStudentDropdown());
  refreshCrStudentDropdown();

  // Wire Pending Fee Dues table filters
  const duesClassEl = $("#duesClassFilter");
  const duesSearchEl = $("#duesSearchInput");
  if (duesClassEl) duesClassEl.addEventListener("change", renderPendingDuesRows);
  if (duesSearchEl) duesSearchEl.addEventListener("input", renderPendingDuesRows);
  renderPendingDuesRows();

  // Wire Receipt Register table filters
  const receiptClassEl = $("#receiptClassFilter");
  const receiptSearchEl = $("#receiptSearchInput");
  if (receiptClassEl) receiptClassEl.addEventListener("change", renderReceiptRegisterRows);
  if (receiptSearchEl) receiptSearchEl.addEventListener("input", renderReceiptRegisterRows);
  renderReceiptRegisterRows();
}

async function _iesPersistFeeAction(payload, actionLabel) {
  if (typeof saveState === "function") {
    saveState({ immediate: true, skipServerSync: true });
  }
  try {
    if (typeof pushStateToServerNow === "function") {
      const pushRes = await pushStateToServerNow();
      if (pushRes && !pushRes.ok && !pushRes.skipped) {
        if (typeof reportServerSyncResult === "function") {
          reportServerSyncResult({ ok: false, status: pushRes.status || 0 }, pushRes.res, actionLabel);
        }
      } else if (pushRes && pushRes.res && pushRes.res.mode === "client-storage") {
        if (typeof reportServerSyncResult === "function") {
          reportServerSyncResult({ ok: true, status: 200 }, pushRes.res, actionLabel);
        }
        return;
      }
    }
    const resp = await fetch("api/fees/index.php", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      keepalive: true,
      body: JSON.stringify(payload)
    });
    const res = await resp.json().catch(() => null);
    if (typeof reportServerSyncResult === "function") {
      reportServerSyncResult(resp, res, actionLabel);
    }
  } catch (err) {
    if (typeof reportServerSyncResult === "function") {
      reportServerSyncResult(null, null, actionLabel);
    }
  }
}

function quickSelectStudentForPayment(id) {
  const s = (S.stu || []).find(x => Number(x.id) === Number(id));
  if (!s) return;
  _iesFeeUi.selectedClass = s.cls;
  _iesFeeUi.selectedStudentId = s.id;
  _iesResetHeadwiseSelectionsForStudent(s, _iesGetFeeAsOfDate());

  const hwClassEl = $("#hwClassFilter");
  const hwStudentEl = $("#hwStudentSelect");
  if (hwClassEl) hwClassEl.value = s.cls;
  if (hwStudentEl) {
    _iesPopulateHeadwiseStudentSelect(hwStudentEl, s.cls, s.id);
    hwStudentEl.value = String(s.id);
  }
  renderHeadwiseStudentSection();
  window.scrollTo({ top: 90, behavior: "smooth" });
}

function bulkGenerateMonthlyFees() {
  if (typeof guardActionPerm === "function" && !guardActionPerm("create", "generate monthly fee dues", "fee")) return;
  const sessionMonths = typeof getAcademicSessionMonths === "function" ? getAcademicSessionMonths() : [];
  const currentYm = (typeof today === "function" ? today() : iesGetSchoolIsoDate()).slice(0, 7);
  const defaultYm = sessionMonths.some(m => m.ym === currentYm) ? currentYm : (sessionMonths[0]?.ym || currentYm);
  const sessionLabel = (S.cfg && S.cfg.session) || (typeof AY !== "undefined" ? AY : "2026-27");

  showModal(`
    <div class="modal-content" style="max-width: 460px;">
      <div class="modal-header">
        <div class="modal-title">Generate Monthly Fee Dues</div>
        <button class="modal-close" onclick="closeModal()">&times;</button>
      </div>
      <div class="modal-body" style="padding: 18px 20px;">
        <p style="font-size: 0.84rem; color: var(--text-muted); margin-bottom: 14px;">
          Select the academic month (Session ${esc(sessionLabel)}, April &ndash; March) to bill every active student. Students who already paid this month in advance are skipped automatically. Unpaid fees past the <b>10th of the next month</b> incur <b>Rs. 20/month</b> late fine.
        </p>
        <div class="form-group" style="margin-bottom: 0;">
          <label class="form-label" for="bulkFeeMonthSelect">Billing Month (Apr&ndash;Mar) *</label>
          <select class="form-select" id="bulkFeeMonthSelect">
            ${sessionMonths.map(m => `<option value="${m.ym}" ${m.ym === defaultYm ? "selected" : ""}>${esc(m.label)} (Due by 10th next mo)</option>`).join("")}
          </select>
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-secondary btn-sm" onclick="closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary btn-sm" onclick="confirmBulkGenerateMonthlyFees()">Generate Dues</button>
      </div>
    </div>
  `);
}

function confirmBulkGenerateMonthlyFees() {
  if (typeof guardActionPerm === "function" && !guardActionPerm("create", "generate monthly fee dues", "fee")) return;
  const selEl = $("#bulkFeeMonthSelect");
  const targetYm = selEl ? selEl.value : (typeof today === "function" ? today().slice(0, 7) : "");
  const monthLabel = typeof formatAcademicFeeMonthLabel === "function" ? formatAcademicFeeMonthLabel(targetYm, false) : targetYm;

  let count = 0;
  let skipped = 0;
  (S.stu || []).forEach(s => {
    if (!s || s.status === "TC" || s.fundingType === "rte") {
      skipped++;
      return;
    }
    const ledger = typeof ensureStudentFeeYearLedger === "function"
      ? ensureStudentFeeYearLedger(s)
      : null;
    if (ledger && targetYm && ledger.months && ledger.months[targetYm]) {
      const mEntry = ledger.months[targetYm];
      const unitFee = getMonthlyFee(s.cls) || 450;
      const settled = (Number(mEntry.paid) || 0) + (Number(mEntry.discount) || 0);
      if (settled >= unitFee || (ledger.billedMonths && ledger.billedMonths[targetYm])) {
        skipped++;
        return;
      }
      ledger.billedMonths = ledger.billedMonths || {};
      ledger.billedMonths[targetYm] = true;
      if (typeof syncStudentDueFromFeeLedger === "function") {
        syncStudentDueFromFeeLedger(s);
      }
      count++;
      return;
    }
    if (typeof ensureStudentUnpaidMonths === "function") {
      ensureStudentUnpaidMonths(s);
    } else if (!Array.isArray(s.unpaidMonths)) {
      s.unpaidMonths = [];
    }
    if (targetYm && s.unpaidMonths.includes(targetYm)) {
      skipped++;
      return;
    }
    s.due = (Number(s.due) || 0) + getMonthlyFee(s.cls);
    if (targetYm) {
      s.unpaidMonths.push(targetYm);
      s.unpaidMonths = [...new Set(s.unpaidMonths)].sort();
    }
    count++;
  });

  closeModal();
  _iesPersistFeeAction({
    action: "bulk_due",
    dues: (S.stu || []).map(s => ({
      id: s.id,
      due: s.due,
      unpaidMonths: Array.isArray(s.unpaidMonths) ? s.unpaidMonths : [],
      feeLedger: s.feeLedger || null
    }))
  }, "Monthly fee generation");
  logAction(`Bulk generated monthly fee dues (${monthLabel}) for ${count} students`);
  showToast(`&#10003; Generated ${esc(monthLabel)} fees for ${count} students${skipped ? ` (${skipped} already paid/billed)` : ""}`, "success");
  renderFeeCounter();
}

function grantFeeConcession() {
  if (typeof guardActionPerm === "function" && !guardActionPerm("approve", "grant fee concession", "fee")) return;
  const sid = parseInt($("#crStudentSelect").value, 10);
  const amt = parseInt($("#crAmountInput").value, 10);
  const reason = ($("#crReasonInput").value || "").trim();
  const s = (S.stu || []).find(x => x.id === sid);
  if (!s || !(amt > 0) || !reason) {
    showToast("Please enter a valid concession amount and reason.", "warning");
    return;
  }
  if (typeof settleStudentUnpaidMonthsAfterPayment === "function") {
    settleStudentUnpaidMonthsAfterPayment(s, amt);
  } else {
    s.due = Math.max(0, (s.due || 0) - amt);
  }
  _iesPersistFeeAction({
    action: "concession",
    studentId: s.id,
    adm: s.adm,
    due: s.due,
    unpaidMonths: Array.isArray(s.unpaidMonths) ? s.unpaidMonths : [],
    feeLedger: s.feeLedger || null
  }, "Fee concession");
  logAction(`Concession of ${rs(amt)} granted to ${s.name}: ${reason}`);
  showToast(`&#10003; Concession of ${rs(amt)} applied to ${s.name}`, "info");
  if (_iesFeeUi.selectedStudentId === s.id) {
    _iesResetHeadwiseSelectionsForStudent(s, _iesGetFeeAsOfDate());
  }
  renderFeeCounter();
}

function processFeeRefund() {
  if (typeof guardActionPerm === "function" && !guardActionPerm("approve", "process fee refund", "fee")) return;
  const sid = parseInt($("#crStudentSelect").value, 10);
  const amt = parseInt($("#crAmountInput").value, 10);
  const reason = ($("#crReasonInput").value || "").trim();
  const s = (S.stu || []).find(x => x.id === sid);
  if (!s || !(amt > 0) || !reason) {
    showToast("Please enter a valid refund amount and reason.", "warning");
    return;
  }

  const receiptNo = S.cfg.rno++;
  const refundRecord = {
    no: receiptNo,
    date: today(),
    id: s.id,
    adm: s.adm,
    roll: s.roll,
    name: s.name,
    cls: s.cls,
    amt: -amt,
    mode: "Refund",
    ref: "Authorized Reversal: " + reason,
    by: (typeof getActiveSessionUser === "function" && getActiveSessionUser()?.name) || (currentRole === "Admin" || currentRole === "SuperAdmin" ? "Administrator" : currentRole === "Accounts" ? "Sunita Devi" : "Principal")
  };

  S.pays.push(refundRecord);
  _iesPersistFeeAction({
    action: "refund",
    studentId: s.id,
    adm: s.adm,
    due: s.due,
    unpaidMonths: Array.isArray(s.unpaidMonths) ? s.unpaidMonths : [],
    feeLedger: s.feeLedger || null,
    payment: refundRecord,
    nextReceiptNo: S.cfg.rno
  }, "Fee refund");
  logAction(`Authorized refund of ${rs(amt)} processed for ${s.name}: ${reason}`);
  showToast(`&#10003; Refund of ${rs(amt)} recorded for ${s.name}`, "warning");
  renderFeeCounter();
}

// Receipt Modal View
function viewReceiptModal(receiptNo) {
  const p = (S.pays || []).find(x => Number(x.no) === Number(receiptNo));
  if (!p) return;

  const hasBreakdown = p.baseAmt !== undefined || (p.fineAmt || 0) > 0 || (p.discountAmt || 0) > 0;
  const baseAmt = p.baseAmt !== undefined ? Number(p.baseAmt) : Number(p.amt || 0);
  const fineAmt = Number(p.fineAmt || 0);
  const discountAmt = Number(p.discountAmt || 0);
  const allocList = Array.isArray(p.allocations) ? p.allocations : [];
  const mb = p.modeBreakdown && typeof p.modeBreakdown === "object" ? p.modeBreakdown : null;
  const modeSplits = mb
    ? [
        mb.cash > 0 ? `Cash: ${rs(mb.cash)}` : "",
        mb.card > 0 ? `Card: ${rs(mb.card)}` : "",
        mb.cheque > 0 ? `Cheque/DD: ${rs(mb.cheque)}` : "",
        mb.online > 0 ? `Online: ${rs(mb.online)}` : ""
      ].filter(Boolean).join(" · ")
    : "";

  showModal(`
    <div class="modal-content" style="max-width: 520px;">
      <div class="modal-header">
        <div class="modal-title">Official Fee Receipt</div>
        <button class="modal-close" onclick="closeModal()">&times;</button>
      </div>
      <div class="modal-body" id="printableReceiptArea">
        <div style="border: 2px dashed #172b4d; padding: 18px; border-radius: 8px; background: #fff; color: #172b4d; position: relative;">
          <div style="position: absolute; right: 15px; top: 15px; width: 65px; height: 65px; border: 1.5px dashed #2dce89; border-radius: 50%; display: flex; align-items: center; justify-content: center; transform: rotate(-15deg); color: #2dce89; font-weight: 800; font-size: 10px; text-align: center; pointer-events: none;">
            FEE PAID<br>IES DHOLAI
          </div>

          <div style="text-align: center; margin-bottom: 12px;">
            <img src="${LOGO}" style="width: 44px; height: 44px; border-radius: 50%;" alt="IES">
            <h3 style="font-family: 'Playfair Display', Georgia, serif; font-size: 18px; margin: 4px 0 2px;">${SCHOOL_NAME}</h3>
            <small style="color: #525f7f; font-size: 11px;">${SCHOOL_FULL_ADDR}</small>
          </div>

          <hr style="border: 0; border-top: 1px solid #ddd; margin: 10px 0;">

          <table style="width: 100%; font-size: 13px; line-height: 1.6;">
            <tr>
              <td style="color: #64748b;">Receipt Number:</td>
              <td style="text-align: right;"><b>#${p.no}</b></td>
            </tr>
            <tr>
              <td style="color: #64748b;">Payment Date:</td>
              <td style="text-align: right;">${esc(typeof iesFormatDateDMY === "function" ? iesFormatDateDMY(p.date, p.date) : p.date)}</td>
            </tr>
            <tr>
              <td style="color: #64748b;">Student Name:</td>
              <td style="text-align: right;"><b>${esc(p.name)}</b> ${p.adm ? `<small>(${esc(p.adm)})</small>` : ""}</td>
            </tr>
            <tr>
              <td style="color: #64748b;">Class:</td>
              <td style="text-align: right;">Class ${rom(p.cls)}${p.roll != null ? ` (Roll ${p.roll})` : ""}</td>
            </tr>
            ${p.feeMonth ? `
              <tr>
                <td style="color: #64748b;">Fee Heads / Month(s):</td>
                <td style="text-align: right;">${esc(p.feeMonth)}</td>
              </tr>
            ` : ""}
            <tr>
              <td style="color: #64748b;">Payment Mode:</td>
              <td style="text-align: right;">
                <span class="badge badge-info">${esc(p.mode)}</span>
                ${modeSplits ? `<br><small style="color:#525f7f; font-size:11px;">${esc(modeSplits)}</small>` : ""}
              </td>
            </tr>
            <tr>
              <td style="color: #64748b;">Reference / Remarks:</td>
              <td style="text-align: right;">${esc(p.ref || "Counter")}</td>
            </tr>
          </table>

          ${allocList.length ? `
            <table style="width:100%; font-size:11.5px; border-collapse:collapse; margin-top:10px; border-top:1px dashed #cbd5e1;">
              <thead>
                <tr style="color:#525f7f; text-align:left;">
                  <th style="padding:5px 0;">Particular</th>
                  <th style="padding:5px 0; text-align:right;">Paid</th>
                  <th style="padding:5px 0; text-align:right;">Disc.</th>
                </tr>
              </thead>
              <tbody>
                ${allocList.map(a => `
                  <tr>
                    <td style="padding:3px 0; ${a.kind === "fine" ? "color:#c53030;" : ""}">${esc(a.particular)}</td>
                    <td style="padding:3px 0; text-align:right;">${rs(a.paidAmt)}</td>
                    <td style="padding:3px 0; text-align:right; color:#2b6cb0;">${a.discountAmt > 0 ? "-" + rs(a.discountAmt) : "-"}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          ` : ""}

          <table style="width: 100%; font-size: 13px; line-height: 1.6; margin-top:8px;">
            ${hasBreakdown ? `
              <tr style="border-top: 1px dashed #cbd5e1;">
                <td style="padding-top: 6px; color: #525f7f;">Fee Amount:</td>
                <td style="text-align: right; padding-top: 6px;"><b>${rs(baseAmt)}</b></td>
              </tr>
              <tr>
                <td style="color: #525f7f;">Late Fine:</td>
                <td style="text-align: right; color: ${fineAmt > 0 ? "#e55353" : "#525f7f"};">${rs(fineAmt)}</td>
              </tr>
              <tr>
                <td style="color: #525f7f;">Discount:</td>
                <td style="text-align: right; color: #2b6cb0;">${discountAmt > 0 ? "-" + rs(discountAmt) : rs(0)}</td>
              </tr>
            ` : ""}
            <tr style="border-top: 1.5px solid #222; font-size: 15px;">
              <td style="padding-top: 8px;"><b>Total Paid:</b></td>
              <td style="text-align: right; padding-top: 8px;"><b style="color: ${p.amt < 0 ? "#e55353" : "#2dce89"}; font-size: 17px;">${rs(p.amt)}</b></td>
            </tr>
          </table>

          <div style="display: flex; justify-content: space-between; align-items: flex-end; margin-top: 30px; font-size: 11px; color: #555;">
            <div>
              <span>Cashier: ${esc(p.by || "Sunita Devi")}</span><br>
              <small>Computer-generated receipt</small>
            </div>
            <div style="text-align: center; border-top: 1px solid #444; padding-top: 3px; width: 120px;">
              Authorized Seal
            </div>
          </div>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary btn-sm" onclick="closeModal()">Close</button>
        <button class="btn btn-primary btn-sm" onclick="printElementHtml($('#printableReceiptArea').innerHTML, 'Receipt #' + ${p.no})">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 6 2 18 2 18 9"></polyline><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path><rect x="6" y="14" width="12" height="8"></rect></svg>
          Print Receipt
        </button>
      </div>
    </div>
  `);
}

// ==========================================
// CLASS-WISE FEE STRUCTURE EDITOR MODAL
// Allows editing amounts per class, renaming/switching frequency, and adding/removing fee items
// ==========================================
let _feeEditorDraft = null;

function _cloneFeeScheduleData(src) {
  return (src || []).map(item => ({
    id: item.id,
    name: item.name,
    frequency: item.frequency === "Monthly" ? "Monthly" : "Annual / Once",
    locked: Boolean(item.locked),
    amounts: Object.assign({}, item.amounts || {})
  }));
}

function openFeeStructureEditorModal(opts) {
  const cfg = opts || {};
  const schedules = ensureFeeSchedules() || {
    admission: cloneDefaultFeeItems("admission"),
    renewal: cloneDefaultFeeItems("renewal")
  };

  _feeEditorDraft = {
    type: cfg.type === "renewal" ? "renewal" : "admission",
    cls: CLS.includes(String(cfg.cls)) ? String(cfg.cls) : "1",
    viewMode: cfg.viewMode === "matrix" ? "matrix" : "single",
    returnTo: cfg.returnTo || null,
    schedules: {
      admission: _cloneFeeScheduleData(schedules.admission),
      renewal: _cloneFeeScheduleData(schedules.renewal)
    }
  };

  renderFeeStructureEditorModal();
}

function closeFeeStructureEditorModal() {
  const returnTo = _feeEditorDraft ? _feeEditorDraft.returnTo : null;
  _feeEditorDraft = null;
  if (returnTo === "admission_step2" && typeof renderAdmissionStep === "function") {
    renderAdmissionStep(2);
    return;
  }
  if (returnTo === "promotion_step2" && typeof renderPromotionStep === "function") {
    renderPromotionStep(2);
    return;
  }
  closeModal();
}

function switchFeeEditorScheduleType(type) {
  if (!_feeEditorDraft) return;
  _feeEditorDraft.type = type === "renewal" ? "renewal" : "admission";
  renderFeeStructureEditorModal();
}

function switchFeeEditorViewMode(mode) {
  if (!_feeEditorDraft) return;
  _feeEditorDraft.viewMode = mode === "matrix" ? "matrix" : "single";
  renderFeeStructureEditorModal();
}

function selectFeeEditorClass(cls) {
  if (!_feeEditorDraft || !CLS.includes(String(cls))) return;
  _feeEditorDraft.cls = String(cls);
  renderFeeStructureEditorModal();
}

function _computeDraftClassTotals(list, cls) {
  let monthlyTotal = 0;
  let annualOnceTotal = 0;
  let monthlyTuition = 0;
  let admissionFee = 0;

  (list || []).forEach(item => {
    const val = Math.max(0, Number(item.amounts && item.amounts[cls]) || 0);
    if (item.frequency === "Monthly") monthlyTotal += val;
    else annualOnceTotal += val;
    if (item.id === "tuition") monthlyTuition = val;
    if (item.id === "admission") admissionFee = val;
  });

  return {
    monthlyTuition,
    admissionFee,
    monthlyTotal,
    annualOnceTotal,
    totalAnnualCost: monthlyTotal + annualOnceTotal,
    firstVoucherAmount: monthlyTuition + admissionFee
  };
}

function refreshFeeEditorLiveTotals() {
  if (!_feeEditorDraft) return;
  const list = _feeEditorDraft.schedules[_feeEditorDraft.type] || [];

  if (_feeEditorDraft.viewMode === "single") {
    const sums = _computeDraftClassTotals(list, _feeEditorDraft.cls);
    const elTuition = document.getElementById("feeEdSumTuition");
    const elAdm = document.getElementById("feeEdSumAdm");
    const elVoucher = document.getElementById("feeEdSumVoucher");
    const elTotal = document.getElementById("feeEdSumTotal");
    if (elTuition) elTuition.textContent = rs(sums.monthlyTuition);
    if (elAdm) elAdm.textContent = rs(sums.admissionFee);
    if (elVoucher) elVoucher.textContent = rs(sums.firstVoucherAmount);
    if (elTotal) elTotal.textContent = rs(sums.totalAnnualCost);
  } else {
    CLS.forEach(c => {
      const sums = _computeDraftClassTotals(list, c);
      const cell = document.getElementById("feeMatrixColTotal_" + c);
      if (cell) cell.textContent = rs(sums.totalAnnualCost);
    });
  }
}

function updateFeeDraftItemField(idx, field, val) {
  if (!_feeEditorDraft) return;
  const list = _feeEditorDraft.schedules[_feeEditorDraft.type];
  if (!list || !list[idx]) return;
  if (field === "name") {
    list[idx].name = String(val || "").trim() || list[idx].name;
  } else if (field === "frequency") {
    list[idx].frequency = val === "Monthly" ? "Monthly" : "Annual / Once";
    refreshFeeEditorLiveTotals();
  }
}

function updateFeeDraftAmount(idx, cls, rawVal) {
  if (!_feeEditorDraft) return;
  const list = _feeEditorDraft.schedules[_feeEditorDraft.type];
  if (!list || !list[idx]) return;
  if (!list[idx].amounts) list[idx].amounts = {};
  const num = Math.max(0, parseInt(rawVal, 10) || 0);
  list[idx].amounts[cls] = num;
  refreshFeeEditorLiveTotals();
}

function applyFeeAmountToAllClasses(idx) {
  if (!_feeEditorDraft) return;
  const list = _feeEditorDraft.schedules[_feeEditorDraft.type];
  if (!list || !list[idx]) return;
  const cls = _feeEditorDraft.cls;
  const val = Math.max(0, Number(list[idx].amounts && list[idx].amounts[cls]) || 0);
  CLS.forEach(c => {
    list[idx].amounts[c] = val;
  });
  showToast(`Applied ${rs(val)} for "${esc(list[idx].name)}" to all classes.`, "info");
  refreshFeeEditorLiveTotals();
}

function copyFeeClassAmountsFromSource() {
  if (!_feeEditorDraft) return;
  const srcSelect = document.getElementById("feeEditorCopySrcClass");
  if (!srcSelect) return;
  const srcCls = srcSelect.value;
  const targetCls = _feeEditorDraft.cls;
  if (!srcCls || srcCls === targetCls) {
    showToast("Choose a different source class to copy from.", "warning");
    return;
  }
  const list = _feeEditorDraft.schedules[_feeEditorDraft.type] || [];
  list.forEach(item => {
    if (!item.amounts) item.amounts = {};
    item.amounts[targetCls] = Math.max(0, Number(item.amounts[srcCls]) || 0);
  });
  showToast(`Copied Class ${rom(srcCls)} fee structure into Class ${rom(targetCls)}.`, "success");
  renderFeeStructureEditorModal();
}

function addFeeDraftItem() {
  if (!_feeEditorDraft) return;
  const nameEl = document.getElementById("newFeeItemName");
  const freqEl = document.getElementById("newFeeItemFreq");
  const amtEl = document.getElementById("newFeeItemAmt");

  const itemName = (nameEl && nameEl.value || "").trim();
  const freq = (freqEl && freqEl.value) === "Monthly" ? "Monthly" : "Annual / Once";
  const defaultAmt = Math.max(0, parseInt(amtEl && amtEl.value, 10) || 0);

  if (!itemName) {
    showToast("Please enter a fee item name first.", "warning");
    if (nameEl) nameEl.focus();
    return;
  }

  const amounts = {};
  CLS.forEach(c => { amounts[c] = defaultAmt; });

  const list = _feeEditorDraft.schedules[_feeEditorDraft.type];
  list.push({
    id: "fee_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
    name: itemName,
    frequency: freq,
    locked: false,
    amounts
  });

  showToast(`Added "${esc(itemName)}" (${rs(defaultAmt)}). Customize per class if needed.`, "success");
  renderFeeStructureEditorModal();
}

function removeFeeDraftItem(idx) {
  if (!_feeEditorDraft) return;
  const list = _feeEditorDraft.schedules[_feeEditorDraft.type];
  if (!list || !list[idx] || list[idx].locked) return;
  const removed = list.splice(idx, 1)[0];
  showToast(`Removed fee item "${esc(removed.name)}".`, "info");
  renderFeeStructureEditorModal();
}

function resetFeeDraftToDefaults() {
  if (!_feeEditorDraft) return;
  const type = _feeEditorDraft.type;
  _feeEditorDraft.schedules[type] = cloneDefaultFeeItems(type);
  showToast(`Restored 2026–27 default ${type === "renewal" ? "Renewal" : "Admission"} fee schedule in editor.`, "info");
  renderFeeStructureEditorModal();
}

function saveFeeStructureFromEditor() {
  if (typeof guardActionPerm === "function" && !guardActionPerm("edit", "save fee structure configuration", "fee")) return;
  if (!_feeEditorDraft) return;
  ensureFeeSchedules();

  // Sanitize item names before saving
  ["admission", "renewal"].forEach(type => {
    const cleaned = (_feeEditorDraft.schedules[type] || []).map((item, idx) => ({
      id: item.id || ("fee_" + idx),
      name: (item.name || "").trim() || `Fee Item ${idx + 1}`,
      frequency: item.frequency === "Monthly" ? "Monthly" : "Annual / Once",
      locked: Boolean(item.locked),
      amounts: Object.assign({}, item.amounts)
    }));
    S.cfg.feeSchedules[type] = cleaned;
  });

  syncTierConfigFromSchedules();
  saveState();
  logAction("Updated class-wise fee structure configuration");
  showToast("Class-wise fee structure saved across Admissions, Promotions & Fee Counter.", "success");

  const returnTo = _feeEditorDraft.returnTo;
  _feeEditorDraft = null;

  if (returnTo === "admission_step2" && typeof renderAdmissionStep === "function") {
    renderAdmissionStep(2);
    return;
  }
  if (returnTo === "promotion_step2" && typeof renderPromotionStep === "function") {
    renderPromotionStep(2);
    return;
  }

  closeModal();
  if (currentView === "fee") renderFeeCounter();
  else if (currentView === "set" && typeof renderSettings === "function") renderSettings();
  else if (currentView === "dash" && typeof renderDashboard === "function") renderDashboard();
  else if (currentView === "acad" && typeof renderAcademicHub === "function") renderAcademicHub();
}

function renderFeeStructureEditorModal() {
  if (!_feeEditorDraft) return;
  const d = _feeEditorDraft;
  const list = d.schedules[d.type] || [];
  const isRenewal = d.type === "renewal";
  const sums = _computeDraftClassTotals(list, d.cls);

  const singleEditorHtml = `
    <div style="display:flex; justify-content:space-between; align-items:flex-end; flex-wrap:wrap; gap:12px; margin-bottom:14px; background:var(--bg-card-header); border:1px solid var(--border-subtle); border-radius:10px; padding:12px 14px;">
      <div style="display:flex; align-items:flex-end; gap:12px; flex-wrap:wrap;">
        <div class="form-group" style="margin-bottom:0; min-width:190px;">
          <label class="form-label" for="feeEditorClassSelect" style="margin-bottom:4px;">Editing Class</label>
          <select class="form-select" id="feeEditorClassSelect" onchange="selectFeeEditorClass(this.value)">
            ${CLS.map(c => `<option value="${c}" ${c === d.cls ? "selected" : ""}>Class ${rom(c)}</option>`).join("")}
          </select>
        </div>

        <div class="form-group" style="margin-bottom:0; min-width:170px;">
          <label class="form-label" for="feeEditorCopySrcClass" style="margin-bottom:4px;">Copy Amounts From</label>
          <select class="form-select" id="feeEditorCopySrcClass">
            ${CLS.filter(c => c !== d.cls).map(c => `<option value="${c}">Class ${rom(c)}</option>`).join("")}
          </select>
        </div>

        <button type="button" class="btn btn-outline btn-sm" onclick="copyFeeClassAmountsFromSource()">Copy to Class ${rom(d.cls)}</button>
      </div>

      <div style="font-size:11.5px; color:var(--text-muted); max-width:340px;">
        Edit amounts specifically for <b>Class ${rom(d.cls)}</b>, rename any fee head, or click <b>All Classes</b> on a row to apply that amount school-wide.
      </div>
    </div>

    <div class="table-responsive" style="border:1px solid var(--border-subtle); border-radius:10px; margin-bottom:14px;">
      <table class="argon-table" style="margin:0; font-size:12.5px;">
        <thead>
          <tr>
            <th style="width:42px;">#</th>
            <th>Fee Item / Head Name</th>
            <th style="width:155px;">Frequency</th>
            <th style="width:165px;">Amount (Class ${rom(d.cls)})</th>
            <th style="width:185px; text-align:right;">Actions</th>
          </tr>
        </thead>
        <tbody>
          ${list.map((item, idx) => {
            const val = Math.max(0, Number(item.amounts && item.amounts[d.cls]) || 0);
            return `
              <tr>
                <td><b>${idx + 1}</b></td>
                <td>
                  <input type="text" class="form-control" value="${esc(item.name)}"
                    oninput="updateFeeDraftItemField(${idx}, 'name', this.value)"
                    style="padding:6px 10px; font-size:12.5px;">
                </td>
                <td>
                  <select class="form-select" onchange="updateFeeDraftItemField(${idx}, 'frequency', this.value)"
                    ${item.id === "tuition" ? "disabled title='Primary monthly tuition rate'" : ""}
                    style="padding:6px 8px; font-size:12px;">
                    <option value="Monthly" ${item.frequency === "Monthly" ? "selected" : ""}>Monthly</option>
                    <option value="Annual / Once" ${item.frequency !== "Monthly" ? "selected" : ""}>Annual / Once</option>
                  </select>
                </td>
                <td>
                  <div style="display:flex; align-items:center; gap:6px;">
                    <span style="color:var(--text-muted); font-weight:600;">Rs.</span>
                    <input type="number" min="0" class="form-control" value="${val}"
                      oninput="updateFeeDraftAmount(${idx}, '${esc(d.cls)}', this.value)"
                      style="padding:6px 10px; font-weight:700; text-align:right;">
                  </div>
                </td>
                <td style="text-align:right; white-space:nowrap;">
                  <button type="button" class="btn btn-outline btn-sm" onclick="applyFeeAmountToAllClasses(${idx})" title="Apply Rs. ${val} to all classes">All Classes</button>
                  <button type="button" class="btn btn-danger btn-sm" ${item.locked ? "disabled title='Core fee item cannot be deleted (set Rs. 0 instead)'" : ""} onclick="removeFeeDraftItem(${idx})">Remove</button>
                </td>
              </tr>
            `;
          }).join("")}
        </tbody>
      </table>
    </div>

    <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(170px, 1fr)); gap:10px; margin-bottom:16px;">
      <div style="background:var(--bg-card-header); border:1px solid var(--border-subtle); border-radius:8px; padding:10px 12px;">
        <small style="color:var(--text-muted); display:block; font-size:10.5px; text-transform:uppercase;">Monthly Tuition</small>
        <b id="feeEdSumTuition" style="font-size:16px; color:var(--info);">${rs(sums.monthlyTuition)}</b>
      </div>
      <div style="background:var(--bg-card-header); border:1px solid var(--border-subtle); border-radius:8px; padding:10px 12px;">
        <small style="color:var(--text-muted); display:block; font-size:10.5px; text-transform:uppercase;">Admission Fee</small>
        <b id="feeEdSumAdm" style="font-size:16px; color:var(--warning);">${rs(sums.admissionFee)}</b>
      </div>
      <div style="background:var(--bg-card-header); border:1px solid var(--border-subtle); border-radius:8px; padding:10px 12px;">
        <small style="color:var(--text-muted); display:block; font-size:10.5px; text-transform:uppercase;">1st Voucher (Tuition + Adm)</small>
        <b id="feeEdSumVoucher" style="font-size:16px; color:var(--primary);">${rs(sums.firstVoucherAmount)}</b>
      </div>
      <div style="background:var(--bg-card-header); border:1px solid var(--border-subtle); border-radius:8px; padding:10px 12px;">
        <small style="color:var(--text-muted); display:block; font-size:10.5px; text-transform:uppercase;">Total Schedule (Class ${rom(d.cls)})</small>
        <b id="feeEdSumTotal" style="font-size:16px; color:var(--success);">${rs(sums.totalAnnualCost)}</b>
      </div>
    </div>
  `;

  const matrixEditorHtml = `
    <div style="font-size:12px; color:var(--text-muted); margin-bottom:10px;">
      Edit fee values directly across every class from <b>Nursery</b> to <b>Class X</b>. Scroll horizontally to view all classes.
    </div>
    <div class="table-responsive" style="border:1px solid var(--border-subtle); border-radius:10px; margin-bottom:16px; max-height:420px; overflow:auto;">
      <table class="argon-table" style="margin:0; font-size:11.5px; min-width:1180px;">
        <thead>
          <tr>
            <th style="min-width:190px;">Fee Item / Head</th>
            <th style="min-width:105px;">Frequency</th>
            ${CLS.map(c => `<th style="text-align:center; min-width:74px;">${["Nursery", "LKG", "UKG"].includes(c) ? c : "Cl " + rom(c)}</th>`).join("")}
            <th style="width:76px; text-align:center;">Action</th>
          </tr>
        </thead>
        <tbody>
          ${list.map((item, idx) => `
            <tr>
              <td>
                <input type="text" class="form-control" value="${esc(item.name)}"
                  oninput="updateFeeDraftItemField(${idx}, 'name', this.value)"
                  style="padding:4px 8px; font-size:11.5px; min-width:165px;">
              </td>
              <td>
                <span class="badge ${item.frequency === "Monthly" ? "badge-info" : "badge-secondary"}">${item.frequency}</span>
              </td>
              ${CLS.map(c => `
                <td style="padding:4px 5px;">
                  <input type="number" min="0" class="form-control"
                    value="${Math.max(0, Number(item.amounts && item.amounts[c]) || 0)}"
                    oninput="updateFeeDraftAmount(${idx}, '${esc(c)}', this.value)"
                    style="padding:4px 6px; font-size:11.5px; text-align:right; width:68px;">
                </td>
              `).join("")}
              <td style="text-align:center;">
                <button type="button" class="btn btn-danger btn-sm" ${item.locked ? "disabled" : ""} onclick="removeFeeDraftItem(${idx})" style="padding:3px 7px; font-size:11px;">&times;</button>
              </td>
            </tr>
          `).join("")}
        </tbody>
        <tfoot>
          <tr style="background:var(--bg-card-header); font-weight:800;">
            <td colspan="2">Total Schedule Amount</td>
            ${CLS.map(c => `<td id="feeMatrixColTotal_${c}" style="text-align:right; color:var(--success); padding:8px;">${rs(_computeDraftClassTotals(list, c).totalAnnualCost)}</td>`).join("")}
            <td></td>
          </tr>
        </tfoot>
      </table>
    </div>
  `;

  showModal(`
    <div class="modal-content modal-xl" style="max-width:1120px;">
      <div class="modal-header">
        <div>
          <div class="modal-title" style="display:flex; align-items:center; gap:8px;">
            Class-Wise Fee Structure Editor &middot; Session ${AY}
          </div>
          <small style="color:var(--text-muted);">Set different fee amounts for any class, rename fee heads, or add new fee items</small>
        </div>
        <button class="modal-close" onclick="closeFeeStructureEditorModal()">&times;</button>
      </div>

      <div class="modal-body" style="padding:18px 22px; max-height:calc(86vh - 130px); overflow-y:auto;">
        <!-- Schedule Type & View Mode Tabs -->
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:16px;">
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button type="button" class="btn ${!isRenewal ? "btn-primary" : "btn-outline"} btn-sm" onclick="switchFeeEditorScheduleType('admission')">
              New Admission Fee Structure
            </button>
            <button type="button" class="btn ${isRenewal ? "btn-primary" : "btn-outline"} btn-sm" onclick="switchFeeEditorScheduleType('renewal')">
              Old / Renewal (Promotion) Structure
            </button>
          </div>

          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button type="button" class="btn ${d.viewMode === "single" ? "btn-info" : "btn-outline"} btn-sm" onclick="switchFeeEditorViewMode('single')">
              Class-by-Class Editor
            </button>
            <button type="button" class="btn ${d.viewMode === "matrix" ? "btn-info" : "btn-outline"} btn-sm" onclick="switchFeeEditorViewMode('matrix')">
              All Classes Matrix (Nursery &ndash; X)
            </button>
          </div>
        </div>

        ${d.viewMode === "matrix" ? matrixEditorHtml : singleEditorHtml}

        <!-- Add New Fee Item Bar -->
        <div style="background:var(--bg-card-header); border:1px dashed var(--border-subtle); border-radius:10px; padding:14px;">
          <div style="font-size:12.5px; font-weight:700; margin-bottom:10px;">+ Add New Fee Item</div>
          <div class="fee-add-item-grid">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label" for="newFeeItemName" style="margin-bottom:4px;">Fee Item Name</label>
              <input type="text" class="form-control" id="newFeeItemName" placeholder="e.g. Computer Lab Fee, Library Fee, Transport...">
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label" for="newFeeItemFreq" style="margin-bottom:4px;">Frequency</label>
              <select class="form-select" id="newFeeItemFreq">
                <option value="Annual / Once">Annual / Once</option>
                <option value="Monthly">Monthly</option>
              </select>
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label" for="newFeeItemAmt" style="margin-bottom:4px;">Default Amount (Rs.)</label>
              <input type="number" min="0" class="form-control" id="newFeeItemAmt" value="200">
            </div>
            <button type="button" class="btn btn-success btn-sm" onclick="addFeeDraftItem()" style="min-height:38px; padding:0 16px;">
              + Add Item
            </button>
          </div>
        </div>
      </div>

      <div class="modal-footer" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
        <button type="button" class="btn btn-outline btn-sm" onclick="resetFeeDraftToDefaults()">
          Reset ${isRenewal ? "Renewal" : "Admission"} to 2026&ndash;27 Defaults
        </button>
        <div style="display:flex; gap:10px;">
          <button type="button" class="btn btn-secondary btn-sm" onclick="closeFeeStructureEditorModal()">
            ${d.returnTo ? "Back Without Saving" : "Cancel"}
          </button>
          <button type="button" class="btn btn-success btn-sm" onclick="saveFeeStructureFromEditor()">
            Save Fee Structure
          </button>
        </div>
      </div>
    </div>
  `);
}

