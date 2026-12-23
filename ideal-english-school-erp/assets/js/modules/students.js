// ==========================================
// STUDENT DIRECTORY (MATCHING DIRECTORY WORKFLOW)
// [Roll | Admission No | Student Name | Class & Sec | Guardian / Father Contact | Phone]
// -> [360° Profile | Exam Admit Card | Marksheet | ID Card | Fee | Attendance History]
// ==========================================
function renderStudents() {
  const q = globalSearchQuery.toLowerCase().trim();
  const filtered = S.stu.filter(s => {
    const matchesClass = !activeClass || activeClass === "all" || s.cls === activeClass;
    const matchesSearch = !q || (
      s.name.toLowerCase().includes(q) ||
      s.adm.toLowerCase().includes(q) ||
      (s.phone && s.phone.includes(q)) ||
      (s.father && s.father.toLowerCase().includes(q))
    );
    return matchesClass && matchesSearch;
  });

  $("#headerBanner").innerHTML = `
    <div class="banner-top">
      <div>
        <h1 class="banner-title">Student Directory</h1>
        <p class="banner-sub">Session ${AY} &middot; Ideal English School &middot; Complete student roll, identity records, and examination lifecycle</p>
      </div>
      <div class="banner-actions">
        <button class="btn btn-white btn-sm" onclick="openAddStudentModal()">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
          Admit New Student
        </button>
        <button class="btn btn-success btn-sm" onclick="openClassPromotionModal()">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="17 11 12 6 7 11"></polyline><polyline points="17 18 12 13 7 18"></polyline></svg>
          Annual Class Promotion
        </button>
      </div>
    </div>
  `;

  $("#statCards").innerHTML = "";

  $("#pageContent").innerHTML = `
    <div class="card">
      <div class="card-header">
        <div class="toolbar-filters">
          <select class="form-select" id="stuFilterClass" style="width: auto;">
            <option value="all">All Classes (${S.stu.length})</option>
            ${CLS.map(c => `<option value="${c}" ${c === activeClass ? "selected" : ""}>Class ${rom(c)}</option>`).join("")}
          </select>

          <input type="text" class="form-control" id="stuFilterSearch" placeholder="Search roll, admission no, name, phone..." value="${esc(globalSearchQuery)}" style="width: 270px; max-width: 100%;">
        </div>

        <div>
          <button class="btn btn-outline btn-sm" onclick="exportStudentsCsv()">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
            Export Directory CSV
          </button>
        </div>
      </div>

      <div class="card-body" style="padding: 0;">
        <div class="table-responsive">
          <table class="argon-table">
            <thead>
              <tr>
                <th style="width: 60px;">Roll</th>
                <th style="width: 110px;">Admission No</th>
                <th>Student Name</th>
                <th style="width: 100px;">Class &amp; Sec</th>
                <th>Guardian / Father Contact</th>
                <th style="width: 120px;">Phone</th>
                <th style="text-align: right; min-width: 420px;">Student Records &amp; Direct Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length ? filtered.map(s => `
                <tr>
                  <td><span class="badge badge-secondary" style="font-weight: 700; font-size: 13px;">#${s.roll}</span></td>
                  <td><code style="background: var(--bg-pill); padding: 3px 6px; border-radius: 4px; color: var(--info); font-weight: 600;">${esc(s.adm)}</code></td>
                  <td>
                    <div style="display: flex; align-items: center; gap: 10px;">
                      ${studentAvatarHtml(s, 32, 32)}
                      <div>
                        <div style="font-weight: 700; color: var(--text-main); cursor: pointer;" onclick="openStudent360(${s.id})">${esc(s.name)}</div>
                        <small style="color: var(--text-muted);">DOB: ${s.dob || '05/04/2019'}</small>
                      </div>
                    </div>
                  </td>
                  <td><span class="badge badge-info">Class ${rom(s.cls)}-${s.sec || 'A'}</span></td>
                  <td>
                    <div style="font-weight: 600; color: var(--text-main);">${esc(s.father || s.guardian || 'Guardian')}</div>
                    <small style="color: var(--text-muted);">Father / Guardian</small>
                  </td>
                  <td>
                    <a href="tel:${esc(s.phone || '')}" style="color: var(--info); text-decoration: none; font-weight: 600; display: inline-flex; align-items: center; gap: 4px;">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path></svg>
                      ${esc(s.phone || '98540-12345')}
                    </a>
                  </td>
                  <td style="text-align: right; white-space: nowrap;">
                    <div style="display: flex; gap: 5px; flex-wrap: wrap; justify-content: flex-end;">
                      <button class="btn btn-primary btn-sm" onclick="openStudent360(${s.id})" title="View 360° Comprehensive Profile" style="padding: 4px 8px; font-size: 11px; font-weight: 600;">
                        360&deg; Profile
                      </button>
                      <button class="btn btn-info btn-sm" onclick="openStudentAdmitCard(${s.id})" title="Print Examination Admit Card / Hall Ticket" style="padding: 4px 8px; font-size: 11px; font-weight: 600; background: #39f3f0; color: #1c202b; border: none;">
                        Exam Admit Card
                      </button>
                      <button class="btn btn-outline btn-sm" onclick="openStudentMarksheet(${s.id})" title="Print 4-Evaluation Progress Report / Marksheet" style="padding: 4px 8px; font-size: 11px; font-weight: 600;">
                        Marksheet
                      </button>
                      <button class="btn btn-secondary btn-sm" onclick="openStudentIDCardModal(${s.id})" title="Print PVC Student Identity Card" style="padding: 4px 8px; font-size: 11px; font-weight: 600;">
                        ID Card
                      </button>
                      <button class="btn ${s.due > 0 ? 'btn-warning' : 'btn-success'} btn-sm" onclick="openStudentFeeQuickModal(${s.id})" title="Open Fee Desk & View Receipts" style="padding: 4px 8px; font-size: 11px; font-weight: 600;">
                        Fee ${s.due > 0 ? '(' + rs(s.due) + ')' : '&#10003;'}
                      </button>
                      <button class="btn btn-outline-info btn-sm" onclick="openStudentAttendanceHistory(${s.id})" title="View Attendance History & Calendar Register" style="padding: 4px 8px; font-size: 11px; font-weight: 600;">
                        Attendance History
                      </button>
                    </div>
                  </td>
                </tr>
              `).join("") : `
                <tr>
                  <td colspan="7">
                    <div class="empty-state">
                      <div class="empty-icon"><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="8" y1="12" x2="16" y2="12"></line></svg></div>
                      <h3>No students found</h3>
                      <p>Adjust your class filter or search criteria to view records.</p>
                    </div>
                  </td>
                </tr>
              `}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  // Attach search and filter listeners
  $("#stuFilterClass").addEventListener("change", e => {
    activeClass = e.target.value;
    renderStudents();
  });

  $("#stuFilterSearch").addEventListener("input", e => {
    globalSearchQuery = e.target.value;
    renderStudents();
    const el = $("#stuFilterSearch");
    if (el) { el.focus(); el.selectionStart = el.selectionEnd = el.value.length; }
  });
}

// ==========================================
// STUDENT ROLL NO MANAGEMENT DESK (ACCOUNTS & ADMIN ONLY)
// ==========================================
const _iesRollUi = {
  selectedClass: "",
  search: "",
  sortBy: "roll",
  draftMap: {}
};

function _iesGetActiveRollStudents() {
  return (S.stu || []).filter(s => s && s.status !== "TC");
}

function _iesComputeRollValidationState() {
  const allActive = _iesGetActiveRollStudents();
  const groupCounts = {};
  const effectiveMap = {};
  const pendingIds = [];
  const invalidIds = [];

  allActive.forEach(s => {
    const sid = Number(s.id);
    const hasDraft = Object.prototype.hasOwnProperty.call(_iesRollUi.draftMap, sid);
    const rawStr = hasDraft ? String(_iesRollUi.draftMap[sid]).trim() : String(s.roll != null ? s.roll : "").trim();
    const origStr = String(s.roll != null ? s.roll : "").trim();
    const isValid = /^\d+$/.test(rawStr) && Number(rawStr) >= 1 && Number(rawStr) <= 9999;
    const numVal = isValid ? parseInt(rawStr, 10) : null;

    if (hasDraft) {
      if (rawStr === origStr) {
        delete _iesRollUi.draftMap[sid];
      } else {
        pendingIds.push(sid);
        if (!isValid) invalidIds.push(sid);
      }
    }

    effectiveMap[sid] = { rawStr, origStr, isValid, numVal, isDirty: Object.prototype.hasOwnProperty.call(_iesRollUi.draftMap, sid) };

    if (isValid) {
      const grpKey = `${s.cls}::${s.sec || "A"}`;
      if (!groupCounts[grpKey]) groupCounts[grpKey] = {};
      groupCounts[grpKey][numVal] = (groupCounts[grpKey][numVal] || 0) + 1;
    }
  });

  const duplicateIds = new Set();
  allActive.forEach(s => {
    const sid = Number(s.id);
    const info = effectiveMap[sid];
    const grpKey = `${s.cls}::${s.sec || "A"}`;
    if (info && info.isValid && groupCounts[grpKey] && groupCounts[grpKey][info.numVal] > 1) {
      duplicateIds.add(sid);
    }
  });

  return { effectiveMap, pendingIds, invalidIds, duplicateIds };
}

function _iesRefreshRollLiveUiState() {
  const { effectiveMap, pendingIds, invalidIds, duplicateIds } = _iesComputeRollValidationState();

  document.querySelectorAll(".roll-bulk-input").forEach(inp => {
    const sid = Number(inp.dataset.sid);
    const row = inp.closest("tr");
    const statusCell = row ? row.querySelector(".roll-row-status") : null;
    const info = effectiveMap[sid];
    const isDirty = Boolean(info && info.isDirty);
    const isInvalid = isDirty && (!info || !info.isValid);
    const isDup = duplicateIds.has(sid);

    inp.classList.toggle("roll-input-dirty", isDirty && !isInvalid && !isDup);
    inp.classList.toggle("roll-input-dup", isDup);
    inp.classList.toggle("roll-input-invalid", isInvalid);

    if (row) {
      row.classList.toggle("roll-row-dirty", isDirty);
      row.classList.toggle("roll-row-dup", isDup || isInvalid);
    }
    if (statusCell) {
      if (isInvalid) {
        statusCell.innerHTML = `<span class="roll-status-text roll-status-err">Invalid</span>`;
      } else if (isDup) {
        statusCell.innerHTML = `<span class="roll-status-text roll-status-warn">Duplicate</span>`;
      } else if (isDirty) {
        statusCell.innerHTML = `<span class="roll-status-text roll-status-changed">Edited</span>`;
      } else {
        statusCell.innerHTML = `<span class="roll-status-text">Saved</span>`;
      }
    }
  });

  const saveBtn = $("#rollSaveBtn");
  if (saveBtn) {
    saveBtn.disabled = pendingIds.length === 0 || invalidIds.length > 0;
    saveBtn.innerHTML = pendingIds.length > 0
      ? `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path><polyline points="17 21 17 13 7 13 7 21"></polyline><polyline points="7 3 7 8 15 8"></polyline></svg> Save Roll Numbers (${pendingIds.length})`
      : `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path><polyline points="17 21 17 13 7 13 7 21"></polyline><polyline points="7 3 7 8 15 8"></polyline></svg> Save Roll Numbers`;
  }

  const discardBtn = $("#rollDiscardBtn");
  if (discardBtn) {
    discardBtn.style.display = pendingIds.length > 0 ? "inline-flex" : "none";
  }

  const summaryEl = $("#rollStatusSummary");
  if (summaryEl) {
    const visibleCount = Number(summaryEl.dataset.visibleCount || 0);
    const classLabel = _iesRollUi.selectedClass === "all"
      ? "All Classes"
      : `Class ${rom(_iesRollUi.selectedClass)}`;
    const parts = [`${visibleCount} student${visibleCount === 1 ? "" : "s"} in ${classLabel}`];
    if (pendingIds.length > 0) parts.push(`<b style="color:var(--primary);">${pendingIds.length} unsaved edit${pendingIds.length === 1 ? "" : "s"}</b>`);
    if (invalidIds.length > 0) parts.push(`<b style="color:var(--danger);">${invalidIds.length} invalid roll number${invalidIds.length === 1 ? "" : "s"}</b>`);
    else if (duplicateIds.size > 0) parts.push(`<b style="color:var(--warning);">${duplicateIds.size} duplicate roll conflict${duplicateIds.size === 1 ? "" : "s"}</b>`);
    summaryEl.innerHTML = parts.join(" &middot; ");
  }
}

function autoNumberVisibleClassRolls() {
  if (typeof canCurrentUserEditRollNo === "function" && !canCurrentUserEditRollNo()) {
    showToast("Access denied: Only Accounts or Admin can update roll numbers.", "warning");
    return;
  }
  const active = _iesGetActiveRollStudents();
  const targetCls = _iesRollUi.selectedClass || "all";
  const targetStudents = active.filter(s => targetCls === "all" || String(s.cls) === String(targetCls));
  if (!targetStudents.length) {
    showToast("No students in the selected class to number.", "info");
    return;
  }

  // Group by class + section, sort alphabetically A-Z, assign sequential 1..N into draftMap
  const groups = {};
  targetStudents.forEach(s => {
    const key = `${s.cls}::${s.sec || "A"}`;
    if (!groups[key]) groups[key] = [];
    groups[key].push(s);
  });

  Object.values(groups).forEach(list => {
    list.sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")));
    list.forEach((s, idx) => {
      const nextRoll = String(idx + 1);
      if (nextRoll !== String(s.roll != null ? s.roll : "")) {
        _iesRollUi.draftMap[Number(s.id)] = nextRoll;
      } else {
        delete _iesRollUi.draftMap[Number(s.id)];
      }
    });
  });

  renderStudentRollManager();
  showToast("Sequential Roll Numbers (1..N alphabetical) previewed. Click Save Roll Numbers to apply.", "info");
}

function discardBulkRollChanges() {
  _iesRollUi.draftMap = {};
  renderStudentRollManager();
}

function _iesCommitBulkRollChanges(pendingList) {
  let updatedCount = 0;
  const touchedClasses = new Set();

  pendingList.forEach(({ stu, nextRoll }) => {
    if (Number(stu.roll) !== nextRoll) {
      stu.roll = nextRoll;
      updatedCount++;
      touchedClasses.add(String(stu.cls));
      // Keep payment receipt roll snapshots and homework submission roll snapshots synced
      if (Array.isArray(S.pays)) {
        const sAdm = String(stu.adm || "").trim().toLowerCase();
        S.pays.forEach(p => {
          if (p && (Number(p.id) === Number(stu.id) || (p.adm && sAdm && String(p.adm).trim().toLowerCase() === sAdm))) {
            p.roll = nextRoll;
          }
        });
      }
      if (Array.isArray(S.hw)) {
        S.hw.forEach(h => {
          if (h && Array.isArray(h.submissions)) {
            h.submissions.forEach(sub => {
              if (sub && Number(sub.studentId) === Number(stu.id)) {
                sub.roll = nextRoll;
              }
            });
          }
        });
      }
    }
  });

  _iesRollUi.draftMap = {};
  if (updatedCount > 0) {
    if (typeof saveState === "function") saveState({ immediate: true });
    if (typeof pushStateToServerNow === "function") {
      try { pushStateToServerNow(); } catch (e) {}
    }
    const clsSummary = Array.from(touchedClasses).map(c => `Class ${rom(c)}`).join(", ");
    logAction(`Updated Roll Numbers for ${updatedCount} student(s) [${clsSummary}]`);
    showToast(`Saved roll numbers for ${updatedCount} student${updatedCount === 1 ? "" : "s"} — reflected across Teacher, Student & Fee panels.`, "success");
  } else {
    showToast("No roll number changes to save.", "info");
  }
  renderStudentRollManager();
}

function saveBulkRollNumbers() {
  if (typeof canCurrentUserEditRollNo === "function" && !canCurrentUserEditRollNo()) {
    showToast("Access denied: Only Accounts or Admin can update roll numbers.", "warning");
    return;
  }
  if (typeof guardActionPerm === "function" && !guardActionPerm("edit", "update student roll numbers", "roll")) return;

  const { effectiveMap, pendingIds, invalidIds, duplicateIds } = _iesComputeRollValidationState();
  if (pendingIds.length === 0) {
    showToast("No pending roll number edits to save.", "info");
    return;
  }
  if (invalidIds.length > 0) {
    showToast("Please enter valid roll numbers (1 or higher) before saving.", "warning");
    const badInput = document.querySelector(`.roll-bulk-input[data-sid="${invalidIds[0]}"]`);
    if (badInput) badInput.focus();
    return;
  }

  const allActive = _iesGetActiveRollStudents();
  const pendingList = pendingIds.map(sid => {
    const stu = allActive.find(x => Number(x.id) === Number(sid));
    return stu ? { stu, nextRoll: effectiveMap[sid].numVal } : null;
  }).filter(Boolean);

  const dupInPending = pendingList.some(item => duplicateIds.has(Number(item.stu.id)));
  if (dupInPending) {
    openConfirmModal({
      title: "Duplicate Roll Number Detected",
      message: "Two or more students in the same class & section currently share the same Roll No. Save anyway?",
      confirmLabel: "Save Anyway",
      confirmClass: "btn-warning"
    }, () => _iesCommitBulkRollChanges(pendingList));
    return;
  }

  _iesCommitBulkRollChanges(pendingList);
}

function renderStudentRollManager() {
  const perm = (typeof ROLE_PERMISSIONS !== "undefined" && ROLE_PERMISSIONS[currentRole]) || ROLE_PERMISSIONS.Admin || {};
  if (typeof canCurrentUserEditRollNo === "function" ? !canCurrentUserEditRollNo() : !["SuperAdmin", "Admin", "Accounts"].includes(currentRole)) {
    if (typeof renderAccessDenied === "function") renderAccessDenied("roll", perm);
    return;
  }

  const activeStudents = _iesGetActiveRollStudents();
  if (!_iesRollUi.selectedClass) {
    const hasActiveCls = typeof activeClass === "string" && activeClass && activeClass !== "all" && CLS.includes(activeClass);
    const firstNonEmptyCls = CLS.find(c => activeStudents.some(s => String(s.cls) === String(c)));
    _iesRollUi.selectedClass = hasActiveCls ? activeClass : (firstNonEmptyCls || CLS[3] || "1");
  }

  const selectedCls = _iesRollUi.selectedClass;
  const q = (_iesRollUi.search || "").toLowerCase().trim();
  const classCounts = {};
  CLS.forEach(c => { classCounts[c] = 0; });
  activeStudents.forEach(s => {
    classCounts[s.cls] = (classCounts[s.cls] || 0) + 1;
  });

  const filtered = activeStudents
    .filter(s => selectedCls === "all" || String(s.cls) === String(selectedCls))
    .filter(s => {
      if (!q) return true;
      return String(s.name || "").toLowerCase().includes(q)
        || String(s.adm || "").toLowerCase().includes(q)
        || String(s.id || "").includes(q)
        || String(s.roll != null ? s.roll : "").includes(q);
    })
    .sort((a, b) => {
      if (_iesRollUi.sortBy === "name") {
        return String(a.name || "").localeCompare(String(b.name || ""));
      }
      if (_iesRollUi.sortBy === "adm") {
        return String(a.adm || "").localeCompare(String(b.adm || ""), undefined, { numeric: true });
      }
      if (selectedCls === "all") {
        const ic = CLS.indexOf(a.cls) - CLS.indexOf(b.cls);
        if (ic !== 0) return ic;
      }
      const ra = parseInt(a.roll, 10) || 999999;
      const rb = parseInt(b.roll, 10) || 999999;
      return ra - rb || String(a.name || "").localeCompare(String(b.name || ""));
    });

  const { effectiveMap } = _iesComputeRollValidationState();

  $("#headerBanner").innerHTML = `
    <div class="banner-top">
      <div>
        <h1 class="banner-title">Student Roll No</h1>
        <p class="banner-sub">Session ${AY} &middot; Class-wise roll number desk (Accounts &amp; Admin only) &middot; Changes sync to Teacher, Student, Exam &amp; Fee panels</p>
      </div>
      <div class="banner-actions">
        <button type="button" class="btn btn-outline btn-sm" id="rollAutoNumBtn" onclick="autoNumberVisibleClassRolls()">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="10" y1="6" x2="21" y2="6"></line><line x1="10" y1="12" x2="21" y2="12"></line><line x1="10" y1="18" x2="21" y2="18"></line><path d="M4 6h1v4"></path><path d="M4 10h2"></path><path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1"></path></svg>
          Auto-Number 1..N (A&ndash;Z)
        </button>
        <button type="button" class="btn btn-secondary btn-sm" id="rollDiscardBtn" onclick="discardBulkRollChanges()" style="display:none;">
          Discard
        </button>
        <button type="button" class="btn btn-primary btn-sm" id="rollSaveBtn" onclick="saveBulkRollNumbers()">
          Save Roll Numbers
        </button>
      </div>
    </div>
  `;

  $("#statCards").innerHTML = "";

  const headingLabel = selectedCls === "all" ? "All Classes" : `Class ${rom(selectedCls)}`;

  $("#pageContent").innerHTML = `
    <div class="card">
      <div class="card-header roll-toolbar">
        <div class="toolbar-filters">
          <div style="display:flex; flex-direction:column; gap:4px;">
            <label for="rollClassSelect" style="font-size:11px; font-weight:700; color:var(--text-muted); text-transform:uppercase; letter-spacing:0.04em;">Select Class</label>
            <select class="form-select" id="rollClassSelect" style="min-width:170px;">
              ${CLS.map(c => `<option value="${c}" ${String(c) === String(selectedCls) ? "selected" : ""}>Class ${rom(c)} (${classCounts[c] || 0})</option>`).join("")}
              <option value="all" ${selectedCls === "all" ? "selected" : ""}>All Classes (${activeStudents.length})</option>
            </select>
          </div>

          <div style="display:flex; flex-direction:column; gap:4px;">
            <label for="rollSearchInput" style="font-size:11px; font-weight:700; color:var(--text-muted); text-transform:uppercase; letter-spacing:0.04em;">Find Student</label>
            <input type="text" class="form-control" id="rollSearchInput" placeholder="Search name, adm no or roll..." value="${esc(_iesRollUi.search)}" style="width:230px; max-width:100%;">
          </div>

          <div style="display:flex; flex-direction:column; gap:4px;">
            <label for="rollSortSelect" style="font-size:11px; font-weight:700; color:var(--text-muted); text-transform:uppercase; letter-spacing:0.04em;">Sort Order</label>
            <select class="form-select" id="rollSortSelect" style="width:auto;">
              <option value="roll" ${_iesRollUi.sortBy === "roll" ? "selected" : ""}>Roll No (1 &rarr; N)</option>
              <option value="name" ${_iesRollUi.sortBy === "name" ? "selected" : ""}>Name (A &rarr; Z)</option>
              <option value="adm" ${_iesRollUi.sortBy === "adm" ? "selected" : ""}>Admission No</option>
            </select>
          </div>
        </div>

        <div id="rollStatusSummary" data-visible-count="${filtered.length}" style="font-size:12.5px; color:var(--text-muted); align-self:flex-end; padding-bottom:6px;"></div>
      </div>

      <div class="card-body" style="padding:0;">
        <div style="padding:10px 18px; border-bottom:1px solid var(--border-subtle); display:flex; justify-content:space-between; align-items:center; background:var(--bg-subtle-panel);">
          <span style="font-size:13px; font-weight:700; color:var(--text-main);">${esc(headingLabel)}</span>
          <span style="font-size:11.5px; color:var(--text-muted);">Press Enter to move to next row &middot; Click Save Roll Numbers to publish</span>
        </div>
        <div class="table-responsive">
          <table class="argon-table roll-manage-table">
            <thead>
              <tr>
                <th style="width:90px;">AppID</th>
                <th>Name</th>
                <th style="width:130px;">Class</th>
                <th style="width:160px;">Adm No</th>
                <th style="width:155px;">Roll No</th>
                <th style="width:95px; text-align:right;">Status</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length ? filtered.map(s => {
                const sid = Number(s.id);
                const info = effectiveMap[sid] || { rawStr: String(s.roll != null ? s.roll : ""), origStr: String(s.roll != null ? s.roll : "") };
                const appIdText = esc(s.appId || String(7700000 + sid));
                return `
                  <tr data-sid="${sid}">
                    <td><span style="font-family:monospace; font-variant-numeric:tabular-nums; color:var(--info); font-weight:600;">${appIdText}</span></td>
                    <td>
                      <div style="display:flex; align-items:center; gap:10px;">
                        ${studentAvatarHtml(s, 30, 30)}
                        <div>
                          <div style="font-weight:700; color:var(--text-main);">${esc(s.name)}</div>
                          <small style="color:var(--text-muted);">${esc(s.father || s.guardian || "Guardian")}</small>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span class="badge badge-info">Class ${rom(s.cls)}${s.sec && s.sec !== "A" ? "-" + esc(s.sec) : ""}</span>
                    </td>
                    <td>
                      <code style="background:var(--bg-pill); padding:4px 8px; border-radius:4px; color:var(--text-main); font-weight:600; font-variant-numeric:tabular-nums;">${esc(s.adm)}</code>
                    </td>
                    <td>
                      <input type="number"
                             min="1"
                             max="9999"
                             step="1"
                             class="form-control roll-bulk-input"
                             data-sid="${sid}"
                             aria-label="Roll No for ${esc(s.name)}"
                             value="${esc(info.rawStr)}"
                             placeholder="Roll No">
                    </td>
                    <td class="roll-row-status" style="text-align:right;"></td>
                  </tr>
                `;
              }).join("") : `
                <tr>
                  <td colspan="6">
                    <div class="empty-state">
                      <h3>No students in ${esc(headingLabel)}</h3>
                      <p>Choose another class or adjust your search filter.</p>
                    </div>
                  </td>
                </tr>
              `}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  $("#rollClassSelect").addEventListener("change", e => {
    _iesRollUi.selectedClass = e.target.value;
    if (e.target.value !== "all") activeClass = e.target.value;
    renderStudentRollManager();
  });

  $("#rollSortSelect").addEventListener("change", e => {
    _iesRollUi.sortBy = e.target.value;
    renderStudentRollManager();
  });

  $("#rollSearchInput").addEventListener("input", e => {
    _iesRollUi.search = e.target.value;
    renderStudentRollManager();
    const el = $("#rollSearchInput");
    if (el) { el.focus(); el.selectionStart = el.selectionEnd = el.value.length; }
  });

  const rollInputs = Array.from(document.querySelectorAll(".roll-bulk-input"));
  rollInputs.forEach((inp, idx) => {
    inp.addEventListener("input", e => {
      const sid = Number(e.target.dataset.sid);
      const val = String(e.target.value || "").trim();
      const stu = activeStudents.find(x => Number(x.id) === sid);
      const orig = stu && stu.roll != null ? String(stu.roll).trim() : "";
      if (val === orig) {
        delete _iesRollUi.draftMap[sid];
      } else {
        _iesRollUi.draftMap[sid] = val;
      }
      _iesRefreshRollLiveUiState();
    });
    inp.addEventListener("keydown", e => {
      if (e.key === "Enter") {
        e.preventDefault();
        if (e.ctrlKey || e.metaKey) {
          saveBulkRollNumbers();
        } else if (idx + 1 < rollInputs.length) {
          rollInputs[idx + 1].focus();
          rollInputs[idx + 1].select();
        }
      }
    });
  });

  _iesRefreshRollLiveUiState();
}
// ==========================================
// EXAM ADMIT CARD / HALL TICKET GENERATOR
// ==========================================
// ==========================================
// AUTHENTIC EXAMINATION ADMIT CARD (MATCHING OFFICIAL SCHOOL TEMPLATE)
// ==========================================
function getAdmitCardSettings() {
  const sessionLabel = (typeof S !== "undefined" && S && S.cfg && S.cfg.session) || (typeof AY !== "undefined" ? AY : "2026-27");
  const defaults = {
    examTitle: `ANNUAL EXAMINATION ${sessionLabel}`,
    examDate: "2027-03-05",
    morningShiftLabel: "Morning Shift",
    morningTime: "09:00 AM – 12:00 Noon",
    afternoonShiftLabel: "Afternoon Shift",
    afternoonTime: "12:30 PM – 03:30 PM",
    showAfternoonShift: true
  };
  const saved = (typeof S !== "undefined" && S && S.cfg && S.cfg.admitCard && typeof S.cfg.admitCard === "object")
    ? S.cfg.admitCard
    : {};
  return {
    examTitle: String(saved.examTitle || defaults.examTitle).trim() || defaults.examTitle,
    examDate: String(saved.examDate || defaults.examDate).trim() || defaults.examDate,
    morningShiftLabel: String(saved.morningShiftLabel || defaults.morningShiftLabel).trim() || defaults.morningShiftLabel,
    morningTime: String(saved.morningTime || defaults.morningTime).trim() || defaults.morningTime,
    afternoonShiftLabel: String(saved.afternoonShiftLabel || defaults.afternoonShiftLabel).trim() || defaults.afternoonShiftLabel,
    afternoonTime: String(saved.afternoonTime || defaults.afternoonTime).trim() || defaults.afternoonTime,
    showAfternoonShift: saved.showAfternoonShift !== false
  };
}

function saveAdmitCardSettings(patch = {}) {
  if (typeof S === "undefined" || !S) return getAdmitCardSettings();
  S.cfg = S.cfg || {};
  const current = getAdmitCardSettings();
  const next = {
    examTitle: String(patch.examTitle !== undefined ? patch.examTitle : current.examTitle).trim() || current.examTitle,
    examDate: String(patch.examDate !== undefined ? patch.examDate : current.examDate).trim() || current.examDate,
    morningShiftLabel: String(patch.morningShiftLabel !== undefined ? patch.morningShiftLabel : current.morningShiftLabel).trim() || current.morningShiftLabel,
    morningTime: String(patch.morningTime !== undefined ? patch.morningTime : current.morningTime).trim() || current.morningTime,
    afternoonShiftLabel: String(patch.afternoonShiftLabel !== undefined ? patch.afternoonShiftLabel : current.afternoonShiftLabel).trim() || current.afternoonShiftLabel,
    afternoonTime: String(patch.afternoonTime !== undefined ? patch.afternoonTime : current.afternoonTime).trim() || current.afternoonTime,
    showAfternoonShift: patch.showAfternoonShift !== undefined ? Boolean(patch.showAfternoonShift) : current.showAfternoonShift
  };
  S.cfg.admitCard = next;
  if (typeof saveState === "function") saveState();
  return next;
}

function _iesFormatAdmitDateDisplay(rawDate) {
  const val = String(rawDate || "").trim();
  if (!val) return "05/03/2027";
  if (/^\d{4}-\d{2}-\d{2}$/.test(val)) {
    const [y, m, d] = val.split("-");
    return `${d}/${m}/${y}`;
  }
  return val;
}

function buildAdmitCardHtml(s, options = {}) {
  if (!s) return "";
  const cfg = getAdmitCardSettings();
  const examTitle = String(options.examTitle || cfg.examTitle).trim();
  const examDateDisp = _iesFormatAdmitDateDisplay(options.examDate || cfg.examDate);
  const morningLabel = String(options.morningShiftLabel || cfg.morningShiftLabel).trim();
  const morningTime = String(options.morningTime || cfg.morningTime).trim();
  const afternoonLabel = String(options.afternoonShiftLabel || cfg.afternoonShiftLabel).trim();
  const afternoonTime = String(options.afternoonTime || cfg.afternoonTime).trim();
  const showAfternoon = options.showAfternoonShift !== undefined ? Boolean(options.showAfternoonShift) : cfg.showAfternoonShift;
  const pageBreakClass = options.pageBreak ? " pg" : "";

  const sidebarLogo = (typeof document !== "undefined" && document.querySelector)
    ? ((document.querySelector(".sidebar-brand img") || {}).src || "")
    : "";
  const logoSrc = sidebarLogo || (typeof LOGO === "string" ? LOGO : "");
  const schName = typeof SCHOOL_NAME === "string" ? `${SCHOOL_NAME}, DHOLAI` : "IDEAL ENGLISH SCHOOL, DHOLAI";
  const sigHtml = typeof SVG_PRINCIPAL_SIGNATURE !== "undefined" ? SVG_PRINCIPAL_SIGNATURE : "";

  return `
    <div class="admit-card-official${pageBreakClass}" style="background:#ffffff; color:#000000; max-width:760px; margin:0 auto 18px; padding:32px 36px; border:2px solid #000000; font-family:'Times New Roman', Times, serif; box-shadow:0 8px 30px rgba(0,0,0,0.12); position:relative;">
      <!-- Top Crest & School Header -->
      <div style="display:flex; align-items:flex-start; justify-content:space-between; margin-bottom:12px;">
        <div style="width:75px; height:75px; flex-shrink:0;">
          ${logoSrc ? `<img src="${logoSrc}" style="width:72px; height:72px; object-fit:contain; border-radius:50%;" alt="School Emblem">` : ""}
        </div>
        <div style="text-align:center; flex:1; padding:0 10px;">
          <h1 style="font-family:'Times New Roman', Times, serif; font-size:24px; font-weight:900; color:#000000; margin:0 0 4px 0; letter-spacing:0.5px; text-transform:uppercase;">
            ${esc(schName)}
          </h1>
          <div style="font-size:13px; font-weight:700; color:#000000; letter-spacing:1px; text-transform:uppercase;">
            P.O. DHOLAI BAZAR, DIST.-CACHAR
          </div>
          <div style="font-size:13px; font-weight:700; color:#000000; letter-spacing:0.5px; text-transform:uppercase; margin-top:3px;">
            ${esc(examTitle)}
          </div>
          <div style="font-size:18px; font-weight:900; color:#000000; letter-spacing:1.5px; text-transform:uppercase; margin-top:6px;">
            ADMIT CARD
          </div>
        </div>
        <div style="width:75px; text-align:right;">
          ${studentAvatarHtml(s, 70, 78)}
        </div>
      </div>

      <!-- Candidate Information Lines -->
      <div style="margin-top:20px; font-size:14px; line-height:2.2;">
        <div style="display:flex; align-items:baseline;">
          <span style="font-weight:700; width:65px;">Name:</span>
          <span style="flex:1; border-bottom:1px solid #000000; font-weight:700; font-size:15px; padding-left:8px; text-transform:uppercase;">
            ${esc(s.name)}
          </span>
        </div>
        
        <div style="display:flex; align-items:baseline; margin-top:6px; gap:20px;">
          <div style="display:flex; align-items:baseline; flex:1;">
            <span style="font-weight:700; width:65px;">Class:</span>
            <span style="flex:1; border-bottom:1px solid #000000; font-weight:700; padding-left:8px;">
              ${rom(s.cls)} ${s.sec ? '(' + esc(s.sec) + ')' : ''}
            </span>
          </div>
          <div style="display:flex; align-items:baseline; width:220px;">
            <span style="font-weight:700; width:55px;">Roll:</span>
            <span style="flex:1; border-bottom:1px solid #000000; font-weight:700; padding-left:8px;">
              ${esc(String(s.roll != null ? s.roll : "-"))}
            </span>
          </div>
        </div>

        <div style="display:flex; align-items:baseline; margin-top:6px;">
          <span style="font-weight:700; width:290px;">Date of Commencement of Examination:</span>
          <span style="flex:1; font-weight:700; font-size:14px; border-bottom:1px solid #000000; padding-left:4px;">
            ${esc(examDateDisp)}
          </span>
        </div>
      </div>

      <!-- Shifts & Timing Table -->
      <div style="display:flex; align-items:flex-start; margin-top:14px; font-size:13px;">
        <div style="font-weight:700; width:65px; padding-top:6px;">Time:</div>
        <div style="flex:1; max-width:440px;">
          <table style="width:100%; border-collapse:collapse; border:1px solid #000000; font-size:13px;">
            <tr>
              <td style="border:1px solid #000000; padding:6px 12px; font-weight:700; width:40%;">${esc(morningLabel)}</td>
              <td style="border:1px solid #000000; padding:6px 12px; font-weight:700;">${esc(morningTime)}</td>
            </tr>
            ${showAfternoon ? `
              <tr>
                <td style="border:1px solid #000000; padding:6px 12px; font-weight:700;">${esc(afternoonLabel)}</td>
                <td style="border:1px solid #000000; padding:6px 12px; font-weight:700;">${esc(afternoonTime)}</td>
              </tr>
            ` : ""}
          </table>
        </div>
      </div>

      <hr style="border:none; border-top:1px solid #000000; margin:18px 0 14px 0;">

      <!-- General Instructions & Principal Signature Section -->
      <div style="display:flex; justify-content:space-between; align-items:flex-end;">
        <div style="flex:1; font-size:12px; line-height:1.6; padding-right:20px;">
          <div style="font-weight:700; text-decoration:underline; margin-bottom:4px;">General Instructions:</div>
          <div>i. Bring this ADMIT CARD in each and every day of the examination.</div>
          <div>ii. Reach Examination hall daily 10 min. before commencement of examination.</div>
          <div>iii. Don't bring any textual materials (printed/written), gadgets or any barred items.</div>
          <div>iv. If found any barred items or doing any unfair means, he/she will be debarred from further examinations.</div>
        </div>

        <div style="width:190px; text-align:center; flex-shrink:0;">
          <div style="height:48px; display:flex; align-items:center; justify-content:center;">
            ${sigHtml}
          </div>
          <div style="font-size:13px; font-weight:700; color:#000000;">Principal</div>
          <div style="font-size:12px; font-weight:700; color:#000000;">Ideal English School, Dholai</div>
        </div>
      </div>
    </div>
  `;
}

function toggleAdmitScheduleEditor() {
  const panel = document.getElementById("admitScheduleEditPanel");
  if (!panel) return;
  panel.style.display = panel.style.display === "none" ? "block" : "none";
}

function saveStudentModalAdmitSchedule(studentId) {
  const cfg = saveAdmitCardSettings({
    examTitle: document.getElementById("modalAdmitExamTitle")?.value,
    examDate: document.getElementById("modalAdmitExamDate")?.value,
    morningTime: document.getElementById("modalAdmitMorningTime")?.value,
    afternoonTime: document.getElementById("modalAdmitAfternoonTime")?.value,
    showAfternoonShift: Boolean(document.getElementById("modalAdmitShowAfternoon")?.checked)
  });
  const s = (S.stu || []).find(x => Number(x.id) === Number(studentId));
  const cont = document.getElementById("admitCardPrintContainer");
  if (s && cont) {
    cont.innerHTML = buildAdmitCardHtml(s, cfg);
  }
  if (typeof logAction === "function") {
    logAction(`Updated Admit Card schedule: ${cfg.examTitle} (${_iesFormatAdmitDateDisplay(cfg.examDate)})`);
  }
  if (typeof showToast === "function") {
    showToast(`&#10003; Admit Card Date & Time saved (${_iesFormatAdmitDateDisplay(cfg.examDate)}).`, "success");
  }
}

function openStudentAdmitCard(studentId) {
  const s = (S.stu || []).find(x => Number(x.id) === Number(studentId));
  if (!s) return;
  const admitHtml = buildAdmitCardHtml(s);
  const cfg = getAdmitCardSettings();
  const canEditSchedule = !["Student", "Parent"].includes(typeof currentRole === "string" ? currentRole : "");

  showModal(`
    <div class="modal-content modal-xl">
      <div class="modal-header">
        <div class="modal-title">Exam Admit Card / Hall Ticket &middot; ${esc(s.name)} (Roll #${s.roll})</div>
        <div style="display:flex; align-items:center; gap:8px;">
          ${canEditSchedule ? `<button type="button" class="btn btn-outline btn-sm" onclick="toggleAdmitScheduleEditor()">Edit Date &amp; Time</button>` : ""}
          <button class="modal-close" onclick="closeModal()">&times;</button>
        </div>
      </div>
      ${canEditSchedule ? `
        <div id="admitScheduleEditPanel" style="display:none; padding:14px 20px; background:var(--bg-subtle-panel); border-bottom:1px solid var(--border-subtle);">
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(170px, 1fr)); gap:10px; align-items:end;">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label" for="modalAdmitExamTitle">Exam Name</label>
              <input type="text" class="form-control" id="modalAdmitExamTitle" value="${esc(cfg.examTitle)}">
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label" for="modalAdmitExamDate">Commencement Date</label>
              <input type="date" class="form-control" id="modalAdmitExamDate" value="${esc(/^\d{4}-\d{2}-\d{2}$/.test(cfg.examDate) ? cfg.examDate : "2027-03-05")}">
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label" for="modalAdmitMorningTime">Morning Shift Time</label>
              <input type="text" class="form-control" id="modalAdmitMorningTime" value="${esc(cfg.morningTime)}">
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label" for="modalAdmitAfternoonTime">Afternoon Shift Time</label>
              <input type="text" class="form-control" id="modalAdmitAfternoonTime" value="${esc(cfg.afternoonTime)}">
            </div>
            <div style="display:flex; align-items:center; gap:10px; min-height:38px;">
              <label style="display:inline-flex; align-items:center; gap:6px; font-size:0.8rem; cursor:pointer; margin:0;">
                <input type="checkbox" id="modalAdmitShowAfternoon" ${cfg.showAfternoonShift ? "checked" : ""}>
                Afternoon Shift
              </label>
              <button type="button" class="btn btn-success btn-sm" onclick="saveStudentModalAdmitSchedule(${s.id})">Apply &amp; Save</button>
            </div>
          </div>
        </div>
      ` : ""}
      <div class="modal-body" id="admitCardPrintContainer" style="background:#e2e8f0; padding:24px;">
        ${admitHtml}
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary btn-sm" onclick="closeModal()">Close</button>
        <button class="btn btn-primary btn-sm" onclick="printElementHtml($('#admitCardPrintContainer').innerHTML, 'Admit Card - ' + '${esc(s.name)}')">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 6 2 18 2 18 9"></polyline><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path><rect x="6" y="14" width="12" height="8"></rect></svg>
          Print Admit Card
        </button>
      </div>
    </div>
  `);
}

// ==========================================
// ATTENDANCE HISTORY & CALENDAR MODAL
// ==========================================
function getStudentAttendanceEntries(s) {
  if (!s || typeof S === "undefined" || !S || !S.att) return [];
  const clsStr = String(s.cls || "");
  return Object.entries(S.att)
    .filter(([key, rec]) => {
      const parts = String(key || "").split("|");
      return parts[1] === clsStr && rec && (rec[s.id] || rec[String(s.id)]);
    })
    .map(([key, rec]) => {
      const raw = rec[s.id] || rec[String(s.id)] || "P";
      return {
        date: key.split("|")[0],
        status: raw === "T" ? "P" : raw
      };
    })
    .sort((a, b) => b.date.localeCompare(a.date));
}

function openStudentAttendanceHistory(studentId) {
  if (typeof syncFromServerState === "function") {
    syncFromServerState(false).then(changed => {
      if (changed && document.querySelector("#modalContainer .modal-content")) {
        openStudentAttendanceHistory(studentId);
        if (typeof renderRoleSidebar === "function") renderRoleSidebar(currentRole);
        if ((currentRole === "Student" || currentRole === "Parent") && typeof renderStudentLearning === "function") {
          renderStudentLearning();
        }
      }
    }).catch(() => {});
  }

  const s = S.stu.find(x => Number(x.id) === Number(studentId));
  if (!s) return;

  const attEntries = getStudentAttendanceEntries(s);
  const presentCount = attEntries.filter(e => e.status === "P").length;
  const absentCount = attEntries.filter(e => e.status === "A").length;
  const totalDays = attEntries.length;
  const pct = totalDays > 0 ? Math.round((presentCount / totalDays) * 100) : 100;
  const isStudentPortal = currentRole === "Student" || currentRole === "Parent";

  showModal(`
    <div class="modal-content modal-lg">
      <div class="modal-header">
        <div>
          <div class="modal-title">Attendance History &middot; ${esc(s.name)} (Class ${rom(s.cls)} Roll #${s.roll})</div>
          <small style="color:var(--text-muted);">Session ${AY} &middot; Ideal English School, Dholai Bazaar</small>
        </div>
        <button class="modal-close" onclick="closeModal()">&times;</button>
      </div>

      <div class="modal-body" style="padding:20px;">
        <!-- Summary Cards -->
        <div class="stu-summary-grid-4" style="margin-bottom:20px;">
          <div style="background:var(--bg-subtle-panel); border:1px solid var(--border-subtle); border-radius:8px; padding:12px; text-align:center;">
            <div style="font-size:20px; font-weight:800; color:var(--info);">${totalDays}</div>
            <div style="font-size:11px; color:var(--text-muted); text-transform:uppercase;">Sessions Recorded</div>
          </div>
          <div style="background:var(--bg-subtle-panel); border:1px solid var(--border-subtle); border-radius:8px; padding:12px; text-align:center;">
            <div style="font-size:20px; font-weight:800; color:var(--success);">${presentCount}</div>
            <div style="font-size:11px; color:var(--text-muted); text-transform:uppercase;">Present Days (P)</div>
          </div>
          <div style="background:var(--bg-subtle-panel); border:1px solid var(--border-subtle); border-radius:8px; padding:12px; text-align:center;">
            <div style="font-size:20px; font-weight:800; color:var(--danger);">${absentCount}</div>
            <div style="font-size:11px; color:var(--text-muted); text-transform:uppercase;">Absent Days (A)</div>
          </div>
          <div style="background:var(--bg-subtle-panel); border:1px solid var(--border-subtle); border-radius:8px; padding:12px; text-align:center;">
            <div style="font-size:20px; font-weight:800; color:${pct >= 85 ? 'var(--success)' : pct >= 75 ? 'var(--warning)' : 'var(--danger)'};">${pct}%</div>
            <div style="font-size:11px; color:var(--text-muted); text-transform:uppercase;">Attendance Rate</div>
          </div>
        </div>

        <!-- History Table -->
        <div style="font-size:13px; font-weight:700; color:var(--text-main); margin-bottom:8px;">Daily Attendance Register Log</div>
        <div style="max-height:300px; overflow-y:auto; border:1px solid var(--border-subtle); border-radius:8px;">
          <table class="argon-table" style="margin:0;">
            <thead>
              <tr>
                <th>Date</th>
                <th>Academic Session</th>
                <th>Status</th>
                <th>Remarks</th>
              </tr>
            </thead>
            <tbody>
              ${attEntries.length ? attEntries.map(e => `
                <tr>
                  <td><b>${e.date}</b></td>
                  <td>Class ${rom(s.cls)} (Session ${AY})</td>
                  <td>
                    <span class="badge ${e.status === 'P' ? 'badge-success' : e.status === 'A' ? 'badge-danger' : 'badge-warning'}">
                      ${e.status === 'P' ? 'Present' : e.status === 'A' ? 'Absent' : 'Leave'}
                    </span>
                  </td>
                  <td><small style="color:var(--text-muted);">${e.status === 'P' ? 'Marked Present by Faculty' : e.status === 'A' ? 'Marked Absent by Faculty' : 'Approved Leave'}</small></td>
                </tr>
              `).join("") : `
                <tr>
                  <td colspan="4" style="text-align:center; padding:20px; color:var(--text-muted);">
                    No attendance records logged yet for this student.
                  </td>
                </tr>
              `}
            </tbody>
          </table>
        </div>
      </div>

      <div class="modal-footer">
        <button class="btn btn-secondary btn-sm" onclick="closeModal()">Close</button>
        ${!isStudentPortal ? `
          <button class="btn btn-primary btn-sm" onclick="closeModal(); navigateTo('att');">Open Daily Attendance</button>
        ` : ""}
      </div>
    </div>
  `);
}

// ==========================================
// QUICK FEE MODAL FOR DIRECTORY ROW
// ==========================================
function getStudentPaymentsList(s) {
  if (!s || !Array.isArray(S.pays)) return [];
  const sAdm = String(s.adm || "").trim().toLowerCase();
  return S.pays.filter(p => {
    if (Number(p.id) === Number(s.id)) return true;
    if (p.adm && sAdm && String(p.adm).trim().toLowerCase() === sAdm) return true;
    return false;
  });
}

function openStudentFeeQuickModal(studentId) {
  if (typeof syncFromServerState === "function") {
    syncFromServerState(false).then(changed => {
      if (changed && document.querySelector("#modalContainer .modal-content")) {
        openStudentFeeQuickModal(studentId);
        if ((currentRole === "Student" || currentRole === "Parent") && typeof renderStudentLearning === "function") {
          renderStudentLearning();
        }
      }
    }).catch(() => {});
  }

  const s = S.stu.find(x => Number(x.id) === Number(studentId));
  if (!s) return;

  const studentPays = getStudentPaymentsList(s).slice().reverse();
  const totalPaid = studentPays.reduce((acc, p) => acc + (p.amt || 0), 0);
  const isRTE = s.fundingType === "rte";
  const stuMonthlyFee = isRTE ? 0 : getMonthlyFee(s.cls);
  const fineInfo = typeof calculateStudentLateFine === "function"
    ? calculateStudentLateFine(s)
    : { fine: 0, overdueMonths: 0, unpaidMonths: [], summaryText: "" };
  const totalPayable = (Number(s.due) || 0) + (fineInfo.fine || 0);
  const isStudentPortal = currentRole === "Student" || currentRole === "Parent";

  showModal(`
    <div class="modal-content modal-lg">
      <div class="modal-header">
        <div>
          <div class="modal-title">Student Fee Status &middot; ${esc(s.name)} (Adm: ${esc(s.adm)})</div>
          <small style="color:var(--text-muted);">Class ${rom(s.cls)} &middot; Roll #${s.roll} &middot; Monthly Tuition: ${isRTE ? 'Rs. 0 (RTE Exempt)' : rs(stuMonthlyFee)}</small>
        </div>
        <button class="modal-close" onclick="closeModal()">&times;</button>
      </div>

      <div class="modal-body" style="padding:20px;">
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(150px, 1fr)); gap:12px; margin-bottom:14px;">
          <div style="background:var(--bg-subtle-panel); border:1px solid var(--border-subtle); border-radius:8px; padding:12px; text-align:center;">
            <div style="font-size:18px; font-weight:800; color:var(--info);">${rs(stuMonthlyFee)}</div>
            <div style="font-size:11px; color:var(--text-muted); text-transform:uppercase;">${isRTE ? 'Monthly Tuition (RTE Exempt)' : 'Monthly Tuition'}</div>
          </div>
          <div style="background:var(--bg-subtle-panel); border:1px solid var(--border-subtle); border-radius:8px; padding:12px; text-align:center;">
            <div style="font-size:18px; font-weight:800; color:var(--success);">${rs(totalPaid)}</div>
            <div style="font-size:11px; color:var(--text-muted); text-transform:uppercase;">Total Paid</div>
          </div>
          <div style="background:var(--bg-subtle-panel); border:1px solid var(--border-subtle); border-radius:8px; padding:12px; text-align:center;">
            <div style="font-size:18px; font-weight:800; color:${s.due > 0 ? 'var(--danger)' : 'var(--success)'};">${s.due > 0 ? rs(s.due) : 'Clear (Rs. 0)'}</div>
            <div style="font-size:11px; color:var(--text-muted); text-transform:uppercase;">Fee Due</div>
          </div>
          <div style="background:var(--bg-subtle-panel); border:1px solid var(--border-subtle); border-radius:8px; padding:12px; text-align:center;">
            <div style="font-size:18px; font-weight:800; color:${fineInfo.fine > 0 ? 'var(--danger)' : 'var(--text-muted)'};">${rs(fineInfo.fine)}</div>
            <div style="font-size:11px; color:var(--text-muted); text-transform:uppercase;">Late Fine (Rs. 20/mo)</div>
          </div>
          <div style="background:var(--bg-subtle-panel); border:1px solid var(--border-subtle); border-radius:8px; padding:12px; text-align:center;">
            <div style="font-size:18px; font-weight:800; color:${totalPayable > 0 ? 'var(--primary)' : 'var(--success)'};">${totalPayable > 0 ? rs(totalPayable) : 'Clear (Rs. 0)'}</div>
            <div style="font-size:11px; color:var(--text-muted); text-transform:uppercase;">Total Payable</div>
          </div>
        </div>
        ${s.due > 0 && fineInfo.summaryText ? `
          <div style="background:var(--bg-subtle-panel); border-left:3px solid ${fineInfo.fine > 0 ? 'var(--danger)' : 'var(--info)'}; padding:8px 12px; border-radius:6px; font-size:12px; color:var(--text-muted); margin-bottom:14px;">
            <b>Apr&ndash;Mar Fine Status:</b> ${esc(fineInfo.summaryText)}
          </div>
        ` : ""}

        <div style="font-size:13px; font-weight:700; color:var(--text-main); margin-bottom:8px;">Recent Payment Receipts (${studentPays.length})</div>
        <div style="max-height:240px; overflow-y:auto; border:1px solid var(--border-subtle); border-radius:8px;">
          <table class="argon-table" style="margin:0;">
            <thead>
              <tr>
                <th>Receipt #</th>
                <th>Date</th>
                <th>Reference / Details</th>
                <th>Amount</th>
                <th>Mode</th>
                <th>Receipt</th>
              </tr>
            </thead>
            <tbody>
              ${studentPays.length ? studentPays.map(p => {
                const rcptNo = Number(p.no || p.rno || 0);
                const amtColor = (p.amt || 0) < 0 ? "#e55353" : "#2eb85c";
                return `
                  <tr>
                    <td><b>#${rcptNo || p.id}</b></td>
                    <td>${esc(p.date || p.d || today())}</td>
                    <td>${esc(p.ref || p.m || "Monthly Tuition")}</td>
                    <td style="color:${amtColor}; font-weight:700;">${rs(p.amt)}</td>
                    <td><span class="badge ${p.mode === "Refund" ? "badge-danger" : "badge-secondary"}">${esc(p.mode || "Cash")}</span></td>
                    <td>
                      <button class="btn btn-outline btn-sm" onclick="viewReceiptModal(${rcptNo})">Fee Receipt</button>
                    </td>
                  </tr>
                `;
              }).join("") : `
                <tr>
                  <td colspan="6" style="text-align:center; padding:16px; color:var(--text-muted);">
                    No payment history recorded yet for this student.
                  </td>
                </tr>
              `}
            </tbody>
          </table>
        </div>
      </div>

      <div class="modal-footer">
        <button class="btn btn-secondary btn-sm" onclick="closeModal()">Close</button>
        ${!isStudentPortal ? `
          <button class="btn btn-primary btn-sm" onclick="closeModal(); navigateTo('fee');">
            Open Fee Counter Desk
          </button>
        ` : ""}
      </div>
    </div>
  `);
}
function openStudent360(id) {
  const s = S.stu.find(x => x.id === id);
  if (!s) return;
  activeStudentId = id;
  const evRes = getStudentEvalResult(s.id);

  // Student payments
  const studentPays = (S.pays || []).filter(p => p.id === s.id);
  const totalPaid = studentPays.reduce((acc, p) => acc + (p.amt || 0), 0);

  // Student attendance %
  const attEntries = Object.entries(S.att || {}).filter(([key, rec]) => key.endsWith("|" + s.cls) && rec[s.id]);
  const presentDays = attEntries.filter(([k, rec]) => rec[s.id] === "P").length;
  const attPct = attEntries.length > 0 ? Math.round((presentDays / attEntries.length) * 100) : 100;

  showModal(`
    <div class="modal-content modal-lg">
      <div class="modal-header">
        <div>
          <div class="modal-title">Student 360&deg; Profile &middot; ${esc(s.name)}</div>
          <small style="color: var(--text-muted);">Admission No: ${esc(s.adm)} &middot; Class ${rom(s.cls)} &middot; Roll ${s.roll} &middot; Session ${AY}</small>
          <div style="margin-top:4px;font-size:11px;color:#3b82f6;font-weight:600;">
            Portal Login ID: <code>${esc(s.adm)}</code> &middot; Default Password Format: <code>DDMMYYYY</code> (${typeof iesFormatDobPassword === "function" ? iesFormatDobPassword(s.dob, "01012010") : "DDMMYYYY"})
          </div>
        </div>
        <button class="modal-close" onclick="closeModal()">&times;</button>
      </div>

      <div class="modal-body">
        <!-- Quick Action Documents matching student directory workflow -->
        <div style="background: var(--bg-subtle-panel); border: 1px solid var(--border-subtle); border-radius: 8px; padding: 10px 14px; margin-bottom: 16px; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px;">
          <span style="font-size: 11px; font-weight: 700; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.5px;">Student Direct Actions:</span>
          <div style="display: flex; gap: 6px; flex-wrap: wrap;">
            <button class="btn btn-info btn-sm" onclick="closeModal(); openStudentAdmitCard(${s.id});" style="font-size: 11px; font-weight: 600; padding: 3px 8px;">Exam Admit Card</button>
            <button class="btn btn-outline btn-sm" onclick="closeModal(); openStudentMarksheet(${s.id});" style="font-size: 11px; font-weight: 600; padding: 3px 8px;">Marksheet</button>
            <button class="btn btn-secondary btn-sm" onclick="closeModal(); openStudentIDCardModal(${s.id});" style="font-size: 11px; font-weight: 600; padding: 3px 8px;">ID Card</button>
            <button class="btn ${s.due > 0 ? 'btn-warning' : 'btn-success'} btn-sm" onclick="closeModal(); openStudentFeeQuickModal(${s.id});" style="font-size: 11px; font-weight: 600; padding: 3px 8px;">Fee (${s.due > 0 ? rs(s.due) : 'Clear'})</button>
            <button class="btn btn-outline btn-sm" onclick="closeModal(); openStudentAttendanceHistory(${s.id});" style="font-size: 11px; font-weight: 600; padding: 3px 8px;">Attendance History</button>
          </div>
        </div>

        <div class="nav-tabs" id="profileTabs">
          <button class="tab-btn active" data-tab="tabBio">General Bio & Details</button>
          <button class="tab-btn" data-tab="tabAcademic">4-Evaluation Progress</button>
          <button class="tab-btn" data-tab="tabFees">Fee Ledger (${studentPays.length})</button>
          <button class="tab-btn" data-tab="tabCerts">Certificates</button>
        </div>

        <div id="tabBio" class="tab-pane active">
          <div style="display: flex; gap: 24px; flex-wrap: wrap;">
            <div>
              ${studentAvatarHtml(s, 110, 130)}
              <div style="margin-top: 10px;">
                <label class="btn btn-secondary btn-sm" style="width: 100%; cursor: pointer;">
                  Upload Photo
                  <input type="file" id="studentPhotoInput" accept="image/*" style="display: none;">
                </label>
              </div>
            </div>

            <div style="flex: 1; min-width: 250px;">
              <form id="editStudentBioForm">
                <div class="form-grid-2">
                  <div class="form-group">
                    <label class="form-label">Full Name</label>
                    <input type="text" class="form-control" id="pName" value="${esc(s.name)}">
                  </div>
                  <div class="form-group">
                    <label class="form-label">Admission Number</label>
                    <input type="text" class="form-control" id="pAdm" value="${esc(s.adm)}">
                  </div>
                </div>

                <div class="form-grid-3">
                  <div class="form-group">
                    <label class="form-label">Class</label>
                    <select class="form-select" id="pClass">
                      ${CLS.map(c => `<option value="${c}" ${c === s.cls ? "selected" : ""}>Class ${rom(c)}</option>`).join("")}
                    </select>
                  </div>
                  <div class="form-group">
                    <label class="form-label">Roll Number</label>
                    ${(typeof canCurrentUserEditRollNo === "function" ? canCurrentUserEditRollNo() : ["SuperAdmin", "Admin", "Accounts"].includes(currentRole))
                      ? `<input type="number" min="1" class="form-control" id="pRoll" value="${s.roll}">`
                      : `<input type="number" class="form-control" id="pRoll" value="${s.roll}" readonly disabled title="Only Accounts and Admin can update Roll No">
                         <small style="color:var(--text-muted); display:block; margin-top:3px;">Updated via Accounts / Admin Roll No desk</small>`}
                  </div>
                  <div class="form-group">
                    <label class="form-label">Gender</label>
                    <select class="form-select" id="pGender">
                      <option value="Male" ${s.gender === "Male" ? "selected" : ""}>Male</option>
                      <option value="Female" ${s.gender === "Female" ? "selected" : ""}>Female</option>
                    </select>
                  </div>
                </div>

                <div class="form-grid-2">
                  <div class="form-group">
                    <label class="form-label">Father / Guardian Name</label>
                    <input type="text" class="form-control" id="pFather" value="${esc(s.father || s.guardian || '')}">
                  </div>
                  <div class="form-group">
                    <label class="form-label">Mother's Name</label>
                    <input type="text" class="form-control" id="pMother" value="${esc(s.mother || '')}">
                  </div>
                </div>

                <div class="form-grid-3">
                  <div class="form-group">
                    <label class="form-label">Date of Birth</label>
                    <input type="date" class="form-control" id="pDob" value="${s.dob || ''}">
                  </div>
                  <div class="form-group">
                    <label class="form-label">Blood Group</label>
                    <input type="text" class="form-control" id="pBg" value="${esc(s.bg || '')}">
                  </div>
                  <div class="form-group">
                    <label class="form-label">Contact Phone</label>
                    <input type="text" class="form-control" id="pPhone" value="${esc(s.phone || '')}">
                  </div>
                </div>

                <div class="form-group">
                  <label class="form-label">Residential Address</label>
                  <input type="text" class="form-control" id="pAddr" value="${esc(s.addr || SCHOOL_FULL_ADDR)}">
                </div>

                <div style="text-align: right;">
                  <button type="button" class="btn btn-primary" onclick="saveStudentProfileChanges(${s.id})">Save Changes</button>
                </div>
              </form>
            </div>
          </div>
        </div>

        <div id="tabAcademic" class="tab-pane" style="display: none;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px;">
            <div>
              <b>4-Evaluation Performance Summary</b>
              <div style="font-size: 0.8rem; color: var(--text-muted);">${evRes.rows.length} Subjects &middot; Maximum Marks ${evRes.totalFm > 0 ? evRes.totalFm : (evRes.schemeFm || 1075)}</div>
            </div>
            <button class="btn btn-primary btn-sm" onclick="openStudentMarksheet(${s.id})">Print Official Marksheet</button>
          </div>

          <table class="argon-table">
            <thead>
              <tr>
                <th>Subject</th>
                <th>Ev I</th>
                <th>Ev II</th>
                <th>Ev III</th>
                <th>Ev IV</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              ${evRes.rows.map(r => `
                <tr>
                  <td><b>${r.s}</b></td>
                  <td>${r.vals[0] !== undefined && r.vals[0] !== '' ? r.vals[0] + " / " + r.F[0] : "-"}</td>
                  <td>${r.vals[1] !== undefined && r.vals[1] !== '' ? r.vals[1] + " / " + r.F[1] : "-"}</td>
                  <td>${r.vals[2] !== undefined && r.vals[2] !== '' ? r.vals[2] + " / " + r.F[2] : "-"}</td>
                  <td>${r.vals[3] !== undefined && r.vals[3] !== '' ? r.vals[3] + " / " + r.F[3] : "-"}</td>
                  <td><b>${r.rowFm > 0 ? r.rowMo + " / " + r.rowFm : "-"}</b></td>
                </tr>
              `).join("")}
            </tbody>
          </table>

          <div style="display: flex; justify-content: space-between; background: var(--bg-subtle-panel, #f6f9fc); padding: 12px; border-radius: 6px; margin-top: 14px; font-size: 0.85rem; flex-wrap: wrap; gap: 10px;">
            <span>Evaluations Entered: <b>${evRes.totalCount} of ${evRes.slotCount || 28}</b></span>
            <span>Marks Obtained: <b>${evRes.totalMo}</b> / <b>${evRes.totalFm}</b></span>
            <span>Percentage: <b>${evRes.pct !== null ? evRes.pct.toFixed(2) + "%" : "-"}</b></span>
            <span>Result: <span class="badge ${evRes.isPassed ? 'badge-success' : (evRes.resultLabel === 'FAIL' ? 'badge-danger' : 'badge-secondary')}">${esc(evRes.resultLabel || 'PENDING')}</span></span>
          </div>
        </div>

        <div id="tabFees" class="tab-pane" style="display: none;">
          <div style="display: flex; gap: 14px; margin-bottom: 16px;">
            <div class="stat-card" style="flex: 1; padding: 12px;">
              <div>
                <small style="color: var(--text-muted);">TOTAL PAID</small>
                <div style="font-size: 1.2rem; font-weight: 700; color: var(--success);">${rs(totalPaid)}</div>
              </div>
            </div>
            <div class="stat-card" style="flex: 1; padding: 12px;">
              <div>
                <small style="color: var(--text-muted);">OUTSTANDING DUES</small>
                <div style="font-size: 1.2rem; font-weight: 700; color: ${s.due > 0 ? 'var(--danger)' : 'var(--success)'};">${rs(s.due)}</div>
              </div>
            </div>
          </div>

          <table class="argon-table">
            <thead>
              <tr>
                <th>Receipt #</th>
                <th>Date</th>
                <th>Mode</th>
                <th>Ref</th>
                <th>Amount</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${studentPays.length ? studentPays.map(p => `
                <tr>
                  <td><b>#${p.no}</b></td>
                  <td>${p.date}</td>
                  <td><span class="badge badge-info">${p.mode}</span></td>
                  <td>${esc(p.ref || '-')}</td>
                  <td><b style="color: var(--success);">${rs(p.amt)}</b></td>
                  <td><button class="btn btn-secondary btn-sm" onclick="viewReceiptModal(${p.no})">Print</button></td>
                </tr>
              `).join("") : `
                <tr><td colspan="6" style="text-align:center; color:var(--text-muted);">No payments recorded for this student.</td></tr>
              `}
            </tbody>
          </table>
        </div>

        <div id="tabCerts" class="tab-pane" style="display: none;">
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px;">
            <div class="card" style="padding: 16px; border: 1px solid var(--border-subtle);">
              <h4 style="margin-bottom: 8px;">Bonafide Certificate</h4>
              <p style="font-size: 0.8rem; color: var(--text-muted); margin-bottom: 12px;">Official bonafide student letter with optional purpose for scholarship, bank, or passport use.</p>
              <button class="btn btn-primary btn-sm" onclick="openBonafideCertificateModal(${s.id})">Preview &amp; Print Bonafide</button>
            </div>

            <div class="card" style="padding: 16px; border: 1px solid var(--border-subtle);">
              <h4 style="margin-bottom: 8px;">Character Certificate</h4>
              <p style="font-size: 0.8rem; color: var(--text-muted); margin-bottom: 12px;">Certifies period of study, good moral conduct, and discipline record with official seal.</p>
              <button class="btn btn-info btn-sm" onclick="openCharacterCertificateModal(${s.id})">Preview &amp; Print Character</button>
            </div>

            <div class="card" style="padding: 16px; border: 1px solid var(--border-subtle);">
              <h4 style="margin-bottom: 8px;">Transfer Certificate (TC)</h4>
              <p style="font-size: 0.8rem; color: var(--text-muted); margin-bottom: 12px;">Official student withdrawal / migration certificate with dues &amp; promotion status.</p>
              <button class="btn btn-warning btn-sm" onclick="openTransferCertificateModal(${s.id})">Preview &amp; Print TC</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `);

  // Tab switching logic
  $$("#profileTabs .tab-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      $$("#profileTabs .tab-btn").forEach(b => b.classList.remove("active"));
      $$(".tab-pane").forEach(p => p.style.display = "none");
      btn.classList.add("active");
      const targetPane = $("#" + btn.dataset.tab);
      if (targetPane) targetPane.style.display = "block";
    });
  });

  // Photo upload handler
  const photoInput = $("#studentPhotoInput");
  if (photoInput) {
    photoInput.addEventListener("change", e => {
      const file = e.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = evt => {
          s.photo = evt.target.result;
          saveState();
          openStudent360(s.id);
        };
        reader.readAsDataURL(file);
      }
    });
  }
}

// Save Student Profile Changes
function saveStudentProfileChanges(id) {
  if (typeof guardActionPerm === "function" && !guardActionPerm("edit", "update student profile", "stu")) return;
  const s = S.stu.find(x => x.id === id);
  if (!s) return;
  s.name = ($("#pName").value || s.name).trim().toUpperCase();
  s.adm = ($("#pAdm").value || s.adm).trim();
  s.cls = $("#pClass").value;
  const canEditRoll = typeof canCurrentUserEditRollNo === "function"
    ? canCurrentUserEditRollNo()
    : ["SuperAdmin", "Admin", "Accounts"].includes(currentRole);
  if (canEditRoll) {
    const parsedRoll = parseInt($("#pRoll").value, 10);
    if (parsedRoll > 0) {
      s.roll = parsedRoll;
      if (Array.isArray(S.pays)) {
        const sAdm = String(s.adm || "").trim().toLowerCase();
        S.pays.forEach(p => {
          if (p && (Number(p.id) === Number(s.id) || (p.adm && sAdm && String(p.adm).trim().toLowerCase() === sAdm))) {
            p.roll = parsedRoll;
          }
        });
      }
    }
  }
  s.gender = $("#pGender").value;
  s.father = ($("#pFather").value || "").trim().toUpperCase();
  s.mother = ($("#pMother").value || "").trim().toUpperCase();
  s.dob = $("#pDob").value;
  s.bg = ($("#pBg").value || "").trim().toUpperCase();
  s.phone = ($("#pPhone").value || "").trim();
  s.addr = ($("#pAddr").value || "").trim();

  saveState();
  if (typeof provisionStudentLoginAccount === "function") {
    provisionStudentLoginAccount(s);
  }
  logAction("Updated student profile for " + s.name);
  showToast("&#10003; Profile updated for " + s.name, "success");
  closeModal();
  if (currentRole === "Student" || currentRole === "Parent") {
    renderStudentLearning();
  } else {
    renderStudents();
  }
}

// Add Student Modal

// ==========================================
// MODULE 15: IEP (SPECIAL EDUCATION)
// ==========================================
function renderIEP() {
  const student = S.stu.find(x => x.id === activeStudentId) || S.stu[0];
  const iepRec = (S.iep || []).find(x => x.sid === student.id) || (S.iep || [])[0];

  $("#headerBanner").innerHTML = `
    <div class="banner-top">
      <div>
        <h1 class="banner-title">Individual Education Plans (IEP)</h1>
        <p class="banner-sub">Special educational intervention tracking, accommodations, measurable goals, and review milestones</p>
      </div>
    </div>
  `;
  $("#statCards").innerHTML = "";

  $("#pageContent").innerHTML = `
    <div class="card" style="margin-bottom: 24px;">
      <div class="card-header">
        <div class="toolbar-filters">
          <select class="form-select" id="iepStudentSelect" style="width: auto;">
            ${S.stu.map(s => `<option value="${s.id}" ${s.id === (iepRec ? iepRec.sid : activeStudentId) ? "selected" : ""}>${esc(s.name)} (Class ${rom(s.cls)})</option>`).join("")}
          </select>
        </div>
        ${iepRec ? `
          <button class="btn btn-primary btn-sm" onclick="printElementHtml(buildIepDocHtml(S.stu.find(x=>x.id===${iepRec.sid}), S.iep.find(x=>x.sid===${iepRec.sid})), 'IEP - ' + '${esc(student.name)}')">
            Print Official IEP Document
          </button>
        ` : ""}
      </div>

      <div class="card-body">
        ${iepRec ? `
          <div class="stu-iep-meta-grid" style="background: var(--bg-subtle-panel); border: 1px solid var(--border-subtle); padding: 14px; border-radius: 8px; margin-bottom: 20px;">
            <div><small style="color: var(--text-muted);">STATUS</small><div><span class="badge badge-success">${iepRec.status}</span></div></div>
            <div><small style="color: var(--text-muted);">CASE TEACHER</small><div><b>${esc(iepRec.teacher || 'Ritu Das')}</b></div></div>
            <div><small style="color: var(--text-muted);">LAST REVIEW</small><div>${iepRec.review || today()}</div></div>
            <div><small style="color: var(--text-muted);">NEXT REVIEW</small><div><b>${iepRec.next || '2026-11-30'}</b></div></div>
          </div>

          <div style="line-height: 1.8; font-size: 0.88rem; margin-bottom: 20px;">
            <p><b>Identified Strengths:</b> ${esc(iepRec.strengths)}</p>
            <p><b>Learning Needs:</b> ${esc(iepRec.needs)}</p>
            <p><b>Baseline Assessment:</b> ${esc(iepRec.baseline)}</p>
            <p><b>Interventions & Strategies:</b> ${esc(iepRec.strat)}</p>
            <p><b>Classroom Accommodations:</b> ${esc(iepRec.acc)}</p>
          </div>

          <h4 style="margin-bottom: 10px;">Measurable Educational Goals</h4>
          <div class="table-responsive">
          <table class="argon-table">
            <thead>
              <tr>
                <th>Goal Statement</th>
                <th>Baseline</th>
                <th>Target</th>
                <th>Progress %</th>
                <th>Status</th>
                <th>Target Date</th>
              </tr>
            </thead>
            <tbody>
              ${(iepRec.goals || []).map(g => `
                <tr>
                  <td><b>${esc(g.t)}</b></td>
                  <td>${esc(g.b)}</td>
                  <td>${esc(g.g)}</td>
                  <td><b>${g.p}%</b></td>
                  <td><span class="badge ${g.s === 'Achieved' ? 'badge-success' : 'badge-warning'}">${g.s}</span></td>
                  <td>${g.d}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
          </div>
        ` : `
          <div class="empty-state">No active IEP recorded for this student.</div>
        `}
      </div>
    </div>
  `;

  $("#iepStudentSelect").addEventListener("change", e => {
    activeStudentId = parseInt(e.target.value, 10);
    renderIEP();
  });
}

function buildIepDocHtml(student, p) {
  if (!student || !p) return "";
  return `
    <div class="pg" style="width: 195mm; min-height: 270mm; background: #fff; padding: 18mm; margin: 0 auto; box-shadow: 0 0 10px rgba(0,0,0,0.1); font-family: 'Inter', Arial, sans-serif;">
      <div style="text-align: center; margin-bottom: 14px;">
        <img src="${LOGO}" style="width: 50px; height: 50px; border-radius: 50%;" alt="IES">
        <h2 style="font-family: 'Playfair Display', Georgia, serif; font-size: 20px; margin: 4px 0 2px;">${SCHOOL_NAME}</h2>
        <div style="font-size: 13px; font-weight: 700; letter-spacing: 1px;">INDIVIDUAL EDUCATION PLAN (IEP)</div>
      </div>
      <hr style="border: 0; border-top: 1.5px solid #222; margin: 10px 0 16px;">

      <p style="font-size: 13px; line-height: 1.7;">
        <b>Student:</b> ${esc(student.name)} (${esc(student.adm)}) &middot; · <b>Class:</b> ${rom(student.cls)} &middot; · <b>Session:</b> ${AY}<br>
        <b>Plan Status:</b> ${p.status} &middot; · <b>Case Teacher:</b> ${esc(p.teacher)} &middot; · <b>Next Review:</b> ${p.next}
      </p>

      <div style="font-size: 12.5px; line-height: 1.7; margin-top: 14px;">
        <p><b>Strengths:</b> ${esc(p.strengths)}</p>
        <p><b>Identified Learning Needs:</b> ${esc(p.needs)}</p>
        <p><b>Baseline:</b> ${esc(p.baseline)}</p>
        <p><b>Strategies & Accommodations:</b> ${esc(p.strat)} &middot; · ${esc(p.acc)}</p>
      </div>

      <h4 style="margin: 16px 0 8px; font-size: 13px;">Measurable Goals & Objectives</h4>
      <table class="ms-table" style="font-size: 11px;">
        <thead>
          <tr>
            <th>Goal</th><th>Baseline</th><th>Target</th><th>Progress</th><th>Status</th><th>Target Date</th>
          </tr>
        </thead>
        <tbody>
          ${(p.goals || []).map(g => `
            <tr>
              <td style="text-align: left;">${esc(g.t)}</td>
              <td>${esc(g.b)}</td>
              <td>${esc(g.g)}</td>
              <td>${g.p}%</td>
              <td>${g.s}</td>
              <td>${g.d}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>

      <div style="display: flex; justify-content: space-between; margin-top: 70px; font-size: 12px;">
        <span style="border-top: 1px solid #000; padding-top: 4px; width: 140px; text-align: center;">Case Teacher</span>
        <span style="border-top: 1px solid #000; padding-top: 4px; width: 140px; text-align: center;">Parent / Guardian</span>
        <span style="border-top: 1px solid #000; padding-top: 4px; width: 140px; text-align: center;">Head Master</span>
      </div>
    </div>
  `;
}


// ==========================================
// MODULE 16: PARENT / STUDENT PORTAL ("MY CHILD")
// ==========================================
function renderParentPortal() {
  const currentKid = S.stu.find(s => s.id === activeStudentId) || S.stu[0];
  const evRes = currentKid ? getStudentEvalResult(currentKid.id) : null;

  // Attendance metrics
  const attEntries = Object.entries(S.att || {}).filter(([key, rec]) => key.endsWith("|" + currentKid.cls) && rec[currentKid.id]);
  const presentDays = attEntries.filter(([k, rec]) => rec[currentKid.id] === "P").length;
  const attPct = attEntries.length > 0 ? Math.round((presentDays / attEntries.length) * 100) : 100;

  // Payments for this child
  const kidPays = (S.pays || []).filter(p => p.id === currentKid.id);

  $("#headerBanner").innerHTML = `
    <div class="banner-top">
      <div>
        <h1 class="banner-title">Parent & Student Portal &middot; · My Child</h1>
        <p class="banner-sub">Dedicated family view for attendance tracking, homework, fee dues, and published report cards</p>
      </div>
      <div class="banner-actions">
        ${currentKid ? `
          <button class="btn btn-white btn-sm" onclick="openStudentMarksheet(${currentKid.id})">View Full Marksheet</button>
          <button class="btn btn-primary btn-sm" onclick="openStudentIDCardModal(${currentKid.id})">View ID Card</button>
        ` : ""}
      </div>
    </div>
  `;
  $("#statCards").innerHTML = "";

  $("#pageContent").innerHTML = `
    <div class="card" style="margin-bottom: 24px;">
      <div class="card-header">
        <div class="toolbar-filters">
          <label style="font-weight: 700; font-size: 0.85rem; margin-right: 6px;">Select Child:</label>
          <select class="form-select" id="portalChildSelect" style="width: auto;">
            ${S.stu.map(s => `<option value="${s.id}" ${s.id === currentKid.id ? "selected" : ""}>${esc(s.name)} (Class ${rom(s.cls)}, Roll ${s.roll})</option>`).join("")}
          </select>
        </div>
      </div>
      <div class="card-body">
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; margin-bottom: 24px;">
          <div class="stat-card" style="padding: 14px;">
            <div>
              <div class="stat-title">Attendance Rate</div>
              <div class="stat-value" style="color: var(--success);">${attPct}%</div>
              <small style="color: var(--text-muted);">${presentDays} Days Present</small>
            </div>
          </div>
          <div class="stat-card" style="padding: 14px;">
            <div>
              <div class="stat-title">Fee Status</div>
              ${(() => {
                const fi = typeof calculateStudentLateFine === "function" ? calculateStudentLateFine(currentKid) : { fine: 0 };
                const netDue = (Number(currentKid.due) || 0) + (fi.fine || 0);
                return `
                  <div class="stat-value" style="color: ${netDue > 0 ? 'var(--danger)' : 'var(--success)'};">${netDue > 0 ? rs(netDue) : 'Clear'}</div>
                  <small style="color: var(--text-muted);">${fi.fine > 0 ? `Due ${rs(currentKid.due)} + Fine ${rs(fi.fine)}` : `${kidPays.length} Receipts Paid`}</small>
                `;
              })()}
            </div>
          </div>
          <div class="stat-card" style="padding: 14px;">
            <div>
              <div class="stat-title">Exam Grade</div>
              <div class="stat-value" style="color: var(--primary);">${evRes.grade}</div>
              <small style="color: var(--text-muted);">${evRes.pct !== null ? evRes.pct.toFixed(1) + "% (" + evRes.gradeRemark + ")" : "Pending"}</small>
            </div>
          </div>
        </div>

        <div class="grid-1-1">
          <!-- Class Homework -->
          <div>
            <h4 style="margin-bottom: 10px;">Assigned Homework for Class ${rom(currentKid.cls)}</h4>
            ${(S.hw || []).filter(h => h.c === currentKid.cls).map(h => `
              <div style="border: 1px solid var(--border); padding: 12px; border-radius: 6px; margin-bottom: 8px; background: var(--bg-subtle-panel);">
                <b>${h.s}</b> <small style="color: var(--text-muted);">Due: ${h.due}</small><br>
                <span style="font-size: 0.85rem; color: var(--text-secondary);">${esc(h.t)}</span>
              </div>
            `).join("") || '<div class="empty-state">No homework currently assigned.</div>'}
          </div>

          <!-- Fee Receipts -->
          <div>
            <h4 style="margin-bottom: 10px;">Payment Receipts</h4>
            ${kidPays.map(p => `
              <div style="border: 1px solid var(--border); padding: 12px; border-radius: 6px; margin-bottom: 8px; background: var(--bg-subtle-panel); display: flex; justify-content: space-between; align-items: center;">
                <div>
                  <b>Receipt #${p.no}</b> &middot; · ${p.date}<br>
                  <span style="font-size: 0.85rem; color: var(--success); font-weight: 700;">${rs(p.amt)}</span>
                </div>
                <button class="btn btn-secondary btn-sm" onclick="viewReceiptModal(${p.no})">View Receipt</button>
              </div>
            `).join("") || '<div class="empty-state">No payment receipts found.</div>'}
          </div>
        </div>
      </div>
    </div>
  `;

  $("#portalChildSelect").addEventListener("change", e => {
    activeStudentId = parseInt(e.target.value, 10);
    renderParentPortal();
  });
}
