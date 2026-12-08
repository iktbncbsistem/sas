// js/lecturer.js
const authGuard = document.getElementById('auth-guard');
const lecturerApp = document.getElementById('lecturer-app');
const lecturerEmailEl = document.getElementById('lecturer-email');
const roleBadge = document.getElementById('role-badge');
const globalAlert = document.getElementById('global-alert');
const btnLogout = document.getElementById('btn-logout');

const sidebarGroups = document.getElementById('sidebar-groups');
const btnToggleClose = document.getElementById('btn-toggle-sidebar-close');
const btnToggleOpen = document.getElementById('btn-toggle-sidebar-open');
const groupListContainer = document.getElementById('group-list');
const btnCreateGroup = document.getElementById('btn-create-group');
const cbShowArchived = document.getElementById('cb-show-archived');

const activeGroupCrumb = document.getElementById('active-group-crumb');
const activeGroupSem = document.getElementById('active-group-sem');
const activeGroupDesc = document.getElementById('active-group-desc');
const groupActionsBar = document.getElementById('group-actions-bar');
const btnPromoteSem = document.getElementById('btn-promote-sem');
const btnArchiveGroup = document.getElementById('btn-archive-group');

const groupModal = document.getElementById('group-modal');
const groupSessionSelect = document.getElementById('group-session-select');
const groupCourseSelect = document.getElementById('group-course-select');
const studentModal = document.getElementById('student-modal');

const SEMESTERS = ['Sem 1', 'Sem 2', 'Sem 3', 'Sem 4', 'Sem 5', 'Sem 6'];

let userRole = 'lecturer';
let refSessions = [];
let refCourses = [];
let groups = [];
let activeGroupId = null;

let allStudents = [];
let filteredStudents = [];
let currentPage = 1;
let pageSize = 50;
let showFullPii = false;
const selectedIcs = new Set();

let currentExams = [];
let currentSubmissions = [];

function showAlert(msg, type = 'error') {
    globalAlert.textContent = msg;
    globalAlert.className = `alert ${type === 'success' ? 'alert-success' : 'alert-error'}`;
    globalAlert.classList.remove('hidden');
}

function maskIc(ic) {
    if (!ic) return '-';
    if (showFullPii) return ic;
    const clean = String(ic).replace(/[^0-9]/g, '');
    if (clean.length < 6) return '****';
    return `${clean.slice(0, 6)}-**-${clean.slice(-2)}`;
}

// Fungsi bersama untuk baca & simpan fail Excel pelajar ke kumpulan tertentu
async function importStudentsFromFile(file, group) {
    try {
        const buffer = await file.arrayBuffer();
        const workbook = XLSX.read(new Uint8Array(buffer), { type: 'array' });
        const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
        const rawRows = XLSX.utils.sheet_to_json(firstSheet, { header: 1, defval: '' });

        const headerRowIndex = rawRows.findIndex((row) =>
            row.some((cell) => ['no. kad pengenalan', 'ic_number'].includes(String(cell).trim().toLowerCase()))
        );
        if (headerRowIndex === -1) {
            return { ok: false, message: 'Tajuk lajur "No. Kad Pengenalan" tidak ditemui dalam fail Excel.' };
        }

        // Baca tajuk & baris data terus dari rawRows (kebal walaupun Baris 1 Excel kosong)
        const headers = rawRows[headerRowIndex].map((h) => String(h || '').trim().toLowerCase());
        const dataRows = rawRows.slice(headerRowIndex + 1);

        const getVal = (row, keys) => {
            for (const k of keys) {
                const idx = headers.indexOf(k);
                if (idx !== -1 && row[idx] !== undefined && row[idx] !== null && String(row[idx]).trim() !== '') {
                    return String(row[idx]).trim();
                }
            }
            return '';
        };

        const uniqueMap = new Map();
        dataRows.forEach((row) => {
            let ic = getVal(row, ['no. kad pengenalan', 'ic_number']).replace(/[^0-9]/g, '');
            if (ic.length === 11) ic = '0' + ic;

            const fullName = getVal(row, ['nama pelajar', 'full_name']);
            const courseName = getVal(row, ['nama kursus', 'course_name']) || group.course_name || '';

            if (ic.length === 12 && fullName && courseName) {
                uniqueMap.set(ic, {
                    ic_number: ic,
                    full_name: fullName,
                    intake_session: getVal(row, ['sesi pengambilan', 'intake_session']) || group.session || '-',
                    course_code: getVal(row, ['kod kursus', 'course_code']) || group.code || '-',
                    course_name: courseName,
                    gender: getVal(row, ['jantina', 'gender']) || '-',
                    race: getVal(row, ['bangsa', 'race']) || '-',
                    source_updated_at: getVal(row, ['no. matrik', 'tarikh dikemaskini', 'source_updated_at']) || '-',
                    semester: group.current_semester || 'Sem 1',
                    status: 'Aktif',
                    group_id: group.id
                });
            }
        });

        const formatted = Array.from(uniqueMap.values());
        if (!formatted.length) {
            return { ok: false, message: 'Tiada rekod pelajar sah ditemui dalam fail Excel.' };
        }

        const { error } = await supabaseClient
            .from('students_master')
            .upsert(formatted, { onConflict: 'ic_number' });

        if (error) {
            return { ok: false, message: error.message };
        }
        return { ok: true, count: formatted.length };
    } catch (err) {
        return { ok: false, message: 'Gagal membaca fail Excel/CSV.' };
    }
}


// Sidebar Collapse
btnToggleClose.addEventListener('click', () => {
    sidebarGroups.classList.add('collapsed');
    btnToggleOpen.style.display = 'block';
});
btnToggleOpen.addEventListener('click', () => {
    sidebarGroups.classList.remove('collapsed');
    btnToggleOpen.style.display = 'none';
});

// Init & Auth Check
async function initLecturer() {
    const { data: { session } } = await supabaseClient.auth.getSession();
    if (!session) { window.location.replace('index.html'); return; }

    const { data: profile, error } = await supabaseClient
        .from('profiles').select('role, email').eq('id', session.user.id).single();

    if (error || !profile || !['lecturer', 'admin'].includes(profile.role)) {
        window.location.replace('index.html');
        return;
    }

    userRole = profile.role;
    lecturerEmailEl.textContent = profile.email;
    if (userRole === 'admin') {
        roleBadge.textContent = 'Admin';
        roleBadge.classList.add('admin-pill');
        document.getElementById('tab-btn-admin').classList.remove('hidden');
    }

    authGuard.classList.add('hidden');
    lecturerApp.classList.remove('hidden');

    renderAnswerSchemeGrid(parseInt(document.getElementById('exam-total-q').value, 10) || 10);
    await loadMasterData();
    await loadGroups();
    if (userRole === 'admin') await loadAdminUsers();
}

btnLogout.addEventListener('click', async () => {
    await supabaseClient.auth.signOut();
    window.location.replace('index.html');
});

document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
        ['tab-students', 'tab-exams', 'tab-results', 'tab-admin'].forEach((id) => {
            document.getElementById(id).classList.add('hidden');
        });
        btn.classList.add('active');
        document.getElementById(btn.dataset.tab).classList.remove('hidden');
    });
});

// ============================================================================
// 1. DATA INDUK & MODAL CIPTA KUMPULAN (SEKALI JALAN DENGAN EXCEL)
// ============================================================================
async function loadMasterData() {
    const [sessRes, courseRes] = await Promise.all([
        supabaseClient.from('ref_sessions').select('*').order('session_code', { ascending: false }),
        supabaseClient.from('ref_courses').select('*').order('code', { ascending: true })
    ]);

    refSessions = sessRes.data || [];
    refCourses = courseRes.data || [];

    groupSessionSelect.innerHTML = '<option value="">-- Pilih Sesi --</option>';
    refSessions.forEach((s) => {
        const opt = document.createElement('option');
        opt.value = s.session_code; opt.textContent = s.session_code;
        groupSessionSelect.appendChild(opt);
    });

    groupCourseSelect.innerHTML = '<option value="">-- Pilih Kursus --</option>';
    refCourses.forEach((c) => {
        const opt = document.createElement('option');
        opt.value = c.code; opt.dataset.name = c.name;
        opt.textContent = `${c.code} — ${c.name}`;
        groupCourseSelect.appendChild(opt);
    });

    if (userRole === 'admin') renderAdminMasterTables();
}

btnCreateGroup.addEventListener('click', () => groupModal.classList.remove('hidden'));
document.getElementById('btn-close-group-modal').addEventListener('click', () => groupModal.classList.add('hidden'));

document.getElementById('create-group-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const sessionVal = groupSessionSelect.value;
    const courseCode = groupCourseSelect.value;
    const semVal = document.getElementById('group-sem-select').value || 'Sem 1';
    const selectedOpt = groupCourseSelect.options[groupCourseSelect.selectedIndex];
    const courseName = selectedOpt?.dataset?.name || '';
    const excelFile = document.getElementById('group-excel-file').files[0];

    if (!sessionVal || !courseCode) return;

    const btnSubmit = document.getElementById('btn-submit-group');
    btnSubmit.disabled = true;
    btnSubmit.textContent = excelFile ? 'Mencipta kumpulan & memuat naik...' : 'Menyimpan...';

    try {
        const { data: { session: authSess } } = await supabaseClient.auth.getSession();
        const { data: newGroup, error } = await supabaseClient
            .from('groups')
            .insert({
                code: courseCode, session: sessionVal, course_name: courseName,
                current_semester: semVal, status: 'active', created_by: authSess.user.id
            })
            .select().single();

        if (error) {
            showAlert('Gagal mencipta kumpulan (mungkin sudah wujud): ' + error.message);
            return;
        }

        let alertMsg = `Kumpulan ${newGroup.code} • ${newGroup.session} berjaya dicipta!`;
        let alertType = 'success';

        if (excelFile) {
            const res = await importStudentsFromFile(excelFile, newGroup);
            if (res.ok) {
                alertMsg = `Kumpulan ${newGroup.code} • ${newGroup.session} dicipta bersama ${res.count} rekod pelajar!`;
            } else {
                alertMsg = `Kumpulan berjaya dicipta, tetapi muat naik Excel gagal: ${res.message}`;
                alertType = 'error';
            }
        }

        groupModal.classList.add('hidden');
        document.getElementById('create-group-form').reset();
        showAlert(alertMsg, alertType);
        activeGroupId = newGroup.id;
        await loadGroups();
    } finally {
        btnSubmit.disabled = false;
        btnSubmit.textContent = 'Cipta Kumpulan';
    }
});

// ============================================================================
// 2. PENGURUSAN KUMPULAN, NAIK SEMESTER & ARKIB
// ============================================================================
cbShowArchived.addEventListener('change', () => renderGroupList());

async function loadGroups() {
    const { data } = await supabaseClient.from('groups').select('*').order('session', { ascending: false });
    groups = data || [];
    renderGroupList();

    const visibleGroups = getVisibleGroups();
    if (activeGroupId && groups.some((g) => g.id === activeGroupId)) {
        selectGroup(activeGroupId);
    } else if (visibleGroups.length > 0) {
        selectGroup(visibleGroups[0].id);
    } else {
        activeGroupId = null;
        activeGroupCrumb.textContent = 'Tiada Kumpulan Aktif';
        activeGroupSem.classList.add('hidden');
        activeGroupDesc.textContent = '';
        groupActionsBar.classList.add('hidden');
        allStudents = [];
        applyStudentFilters(true);
    }
}

function getVisibleGroups() {
    return cbShowArchived.checked ? groups : groups.filter((g) => (g.status || 'active') === 'active');
}

function renderGroupList() {
    groupListContainer.innerHTML = '';
    const list = getVisibleGroups();
    if (!list.length) {
        groupListContainer.innerHTML = '<div style="color: var(--gh-muted); font-size: 12px; padding: 8px;">Tiada kumpulan. Sila klik + Kumpulan Baru.</div>';
        return;
    }

    list.forEach((g) => {
        const isArch = g.status === 'archived';
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `group-item ${g.id === activeGroupId ? 'active' : ''}`;
        btn.addEventListener('click', () => selectGroup(g.id));

        const codeDiv = document.createElement('div');
        codeDiv.className = 'group-code';

        const titleSpan = document.createElement('span');
        titleSpan.textContent = `${g.code || '-'} • ${g.session || '-'}`;

        const pill = document.createElement('span');
        pill.className = `sem-pill ${isArch ? 'archived' : ''}`;
        pill.textContent = isArch ? 'Arkib' : (g.current_semester || 'Sem 1');

        codeDiv.append(titleSpan, pill);

        const nameDiv = document.createElement('div');
        nameDiv.className = 'group-name';
        nameDiv.textContent = g.course_name || '';

        btn.append(codeDiv, nameDiv);
        groupListContainer.appendChild(btn);
    });
}

async function selectGroup(groupId) {
    activeGroupId = groupId;
    renderGroupList();

    const group = groups.find((g) => g.id === groupId);
    if (group) {
        const isArch = group.status === 'archived';
        const sem = group.current_semester || 'Sem 1';
        activeGroupCrumb.textContent = `${group.code} • ${group.session}`;
        activeGroupSem.textContent = isArch ? `${sem} (Arkib)` : sem;
        activeGroupSem.className = `sem-pill ${isArch ? 'archived' : ''}`;
        activeGroupDesc.textContent = `(${group.course_name})`;
        groupActionsBar.classList.remove('hidden');

        const nextIdx = SEMESTERS.indexOf(sem) + 1;
        if (nextIdx > 0 && nextIdx < SEMESTERS.length && !isArch) {
            btnPromoteSem.textContent = `Naik ke ${SEMESTERS[nextIdx]} ↑`;
            btnPromoteSem.classList.remove('hidden');
        } else {
            btnPromoteSem.classList.add('hidden');
        }
        btnArchiveGroup.textContent = isArch ? 'Aktifkan Semula' : 'Arkib / Tamat';
    }

    await loadStudents();
    await loadExams();
}

btnPromoteSem.addEventListener('click', async () => {
    const group = groups.find((g) => g.id === activeGroupId);
    if (!group) return;
    const currSem = group.current_semester || 'Sem 1';
    const nextIdx = SEMESTERS.indexOf(currSem) + 1;
    if (nextIdx <= 0 || nextIdx >= SEMESTERS.length) return;
    const nextSem = SEMESTERS[nextIdx];

    if (!window.confirm(`Naikkan kumpulan ${group.code} (${group.session}) dan semua pelajar AKTIF ke ${nextSem}?`)) return;

    const { error: gErr } = await supabaseClient
        .from('groups').update({ current_semester: nextSem }).eq('id', activeGroupId);
    if (gErr) { showAlert('Gagal naikkan semester kumpulan: ' + gErr.message); return; }

    await supabaseClient
        .from('students_master')
        .update({ semester: nextSem })
        .eq('group_id', activeGroupId)
        .eq('status', 'Aktif');

    showAlert(`Berjaya dinaikkan ke ${nextSem}!`, 'success');
    await loadGroups();
});

btnArchiveGroup.addEventListener('click', async () => {
    const group = groups.find((g) => g.id === activeGroupId);
    if (!group) return;
    const isArch = group.status === 'archived';
    const newStatus = isArch ? 'active' : 'archived';
    const msg = isArch
        ? `Aktifkan semula kumpulan ${group.code} (${group.session})?`
        : `Tandakan kumpulan ${group.code} (${group.session}) sebagai Tamat / Arkib? Rekod markah akan tetap disimpan.`;

    if (!window.confirm(msg)) return;

    const { error } = await supabaseClient.from('groups').update({ status: newStatus }).eq('id', activeGroupId);
    if (error) { showAlert('Gagal mengemas kini status kumpulan: ' + error.message); return; }

    if (newStatus === 'archived') {
        await supabaseClient
            .from('students_master')
            .update({ status: 'Tamat' })
            .eq('group_id', activeGroupId)
            .eq('status', 'Aktif');
    }

    showAlert(isArch ? 'Kumpulan diaktifkan semula.' : 'Kumpulan telah diarkibkan.', 'success');
    await loadGroups();
});

// ============================================================================
// 3. SENARAI PELAJAR (IMPORT EXCEL, TAMBAH MANUAL, STATUS, FILTER, PAGINATION)
// ============================================================================
const btnImportTrigger = document.getElementById('btn-import-excel-trigger');
const hiddenExcelInput = document.getElementById('excel-file');

btnImportTrigger.addEventListener('click', () => {
    if (!activeGroupId) { showAlert('Sila pilih atau cipta kumpulan terlebih dahulu.'); return; }
    hiddenExcelInput.click();
});

hiddenExcelInput.addEventListener('change', async () => {
    const file = hiddenExcelInput.files[0];
    if (!file || !activeGroupId) return;

    const group = groups.find((g) => g.id === activeGroupId);
    if (!group) return;

    btnImportTrigger.disabled = true;
    btnImportTrigger.textContent = 'Memuat naik...';

    const res = await importStudentsFromFile(file, group);
    hiddenExcelInput.value = '';
    btnImportTrigger.disabled = false;
    btnImportTrigger.textContent = 'Import Excel';

    if (!res.ok) {
        showAlert('Ralat import Excel: ' + res.message);
        return;
    }

    showAlert(`Berjaya memuat naik ${res.count} rekod pelajar ke kumpulan ${group.code} • ${group.session}.`, 'success');
    await loadStudents();
});

document.getElementById('btn-add-student').addEventListener('click', () => {
    if (!activeGroupId) { showAlert('Sila pilih kumpulan terlebih dahulu.'); return; }
    studentModal.classList.remove('hidden');
});
document.getElementById('btn-close-student-modal').addEventListener('click', () => {
    studentModal.classList.add('hidden');
});

document.getElementById('add-student-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const group = groups.find((g) => g.id === activeGroupId);
    if (!group) return;

    let ic = document.getElementById('st-ic').value.replace(/[^0-9]/g, '').trim();
    if (ic.length !== 12) { showAlert('No. Kad Pengenalan mesti 12 digit.'); return; }

    const payload = {
        ic_number: ic,
        full_name: document.getElementById('st-name').value.trim().toUpperCase(),
        gender: document.getElementById('st-gender').value,
        race: document.getElementById('st-race').value.trim() || '-',
        source_updated_at: document.getElementById('st-matric').value.trim() || '-',
        intake_session: group.session,
        course_code: group.code,
        course_name: group.course_name,
        semester: group.current_semester || 'Sem 1',
        status: 'Aktif',
        group_id: activeGroupId
    };

    const { error } = await supabaseClient.from('students_master').upsert(payload, { onConflict: 'ic_number' });
    if (error) { showAlert('Gagal menambah pelajar: ' + error.message); return; }

    studentModal.classList.add('hidden');
    document.getElementById('add-student-form').reset();
    showAlert('Pelajar berjaya ditambah ke kumpulan ini.', 'success');
    await loadStudents();
});

document.getElementById('btn-toggle-pii').addEventListener('click', () => {
    showFullPii = !showFullPii;
    document.getElementById('btn-toggle-pii').textContent = showFullPii ? 'Sembunyi No. KP' : 'Papar No. KP Penuh';
    renderStudentsTable();
});

async function loadStudents() {
    const tbody = document.getElementById('students-tbody');
    if (!activeGroupId) {
        tbody.innerHTML = '<tr><td colspan="11">Sila pilih atau cipta kumpulan terlebih dahulu.</td></tr>';
        return;
    }

    const { data, error } = await supabaseClient
        .from('students_master').select('*').eq('group_id', activeGroupId).order('full_name', { ascending: true });

    if (error) { tbody.innerHTML = '<tr><td colspan="11">Gagal memuatkan senarai pelajar.</td></tr>'; return; }

    allStudents = data || [];
    selectedIcs.clear();
    populateFilterDropdowns();
    applyStudentFilters(true);
}

function populateFilterDropdowns() {
    const genders = [...new Set(allStudents.map((s) => s.gender).filter((v) => v && v !== '-'))].sort();
    const races = [...new Set(allStudents.map((s) => s.race).filter((v) => v && v !== '-'))].sort();

    const gSel = document.getElementById('f-gender');
    const rSel = document.getElementById('f-race');
    gSel.innerHTML = '<option value="">Semua</option>';
    rSel.innerHTML = '<option value="">Semua</option>';

    genders.forEach((g) => { const opt = document.createElement('option'); opt.value = g; opt.textContent = g; gSel.appendChild(opt); });
    races.forEach((r) => { const opt = document.createElement('option'); opt.value = r; opt.textContent = r; rSel.appendChild(opt); });
}

function applyStudentFilters(resetPage = true) {
    const fSession = document.getElementById('f-session').value.trim().toLowerCase();
    const fCode = document.getElementById('f-code').value.trim().toLowerCase();
    const fSem = document.getElementById('f-sem').value.trim().toLowerCase();
    const fIc = document.getElementById('f-ic').value.trim().toLowerCase();
    const fName = document.getElementById('f-name').value.trim().toLowerCase();
    const fGender = document.getElementById('f-gender').value;
    const fRace = document.getElementById('f-race').value;
    const fMatric = document.getElementById('f-matric').value.trim().toLowerCase();
    const fTrainStatus = document.getElementById('f-train-status').value;
    const fStatus = document.getElementById('f-status').value;

    filteredStudents = allStudents.filter((s) => {
        if (fSession && !(s.intake_session || '').toLowerCase().includes(fSession)) return false;
        if (fCode && !(s.course_code || '').toLowerCase().includes(fCode)) return false;
        if (fSem && !(s.semester || '').toLowerCase().includes(fSem)) return false;
        if (fIc && !(s.ic_number || '').toLowerCase().includes(fIc)) return false;
        if (fName && !(s.full_name || '').toLowerCase().includes(fName)) return false;
        if (fGender && s.gender !== fGender) return false;
        if (fRace && s.race !== fRace) return false;
        if (fMatric && !(s.source_updated_at || '').toLowerCase().includes(fMatric)) return false;
        if (fTrainStatus && (s.status || 'Aktif') !== fTrainStatus) return false;
        if (fStatus === 'bound' && !s.user_id) return false;
        if (fStatus === 'unbound' && s.user_id) return false;
        return true;
    });

    if (resetPage) currentPage = 1;
    renderStudentsTable();
}

function renderStudentsTable() {
    const tbody = document.getElementById('students-tbody');
    const totalRecords = filteredStudents.length;
    const totalPages = Math.max(1, Math.ceil(totalRecords / pageSize));
    if (currentPage > totalPages) currentPage = totalPages;

    document.getElementById('total-records').textContent = totalRecords;
    document.getElementById('total-pages').textContent = totalPages;
    document.getElementById('input-page-num').value = currentPage;
    document.getElementById('input-page-num').max = totalPages;

    document.getElementById('btn-first-page').disabled = currentPage <= 1;
    document.getElementById('btn-prev-page').disabled = currentPage <= 1;
    document.getElementById('btn-next-page').disabled = currentPage >= totalPages;
    document.getElementById('btn-last-page').disabled = currentPage >= totalPages;

    const startIdx = (currentPage - 1) * pageSize;
    const pageData = filteredStudents.slice(startIdx, startIdx + pageSize);

    tbody.innerHTML = '';
    if (!pageData.length) {
        const tr = document.createElement('tr');
        const td = document.createElement('td');
        td.colSpan = 11;
        td.textContent = allStudents.length ? 'Tiada rekod sepadan dengan tapisan.' : 'Belum ada senarai pelajar dimuat naik.';
        tr.appendChild(td);
        tbody.appendChild(tr);
        updateSelectionUI(pageData);
        return;
    }

    pageData.forEach((s) => {
        const tr = document.createElement('tr');

        const tdCb = document.createElement('td');
        tdCb.className = 'cb-col';
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = selectedIcs.has(s.ic_number);
        cb.addEventListener('change', () => {
            if (cb.checked) selectedIcs.add(s.ic_number);
            else selectedIcs.delete(s.ic_number);
            updateSelectionUI(pageData);
        });
        tdCb.appendChild(cb);
        tr.appendChild(tdCb);

        const cells = [
            s.intake_session || '-', s.course_code || '-', s.semester || 'Sem 1',
            maskIc(s.ic_number), s.full_name || '-', s.gender || '-',
            s.race || '-', s.source_updated_at || '-'
        ];
        cells.forEach((val) => {
            const td = document.createElement('td');
            td.textContent = val;
            tr.appendChild(td);
        });

        const tdTrain = document.createElement('td');
        const stVal = s.status || 'Aktif';
        const sel = document.createElement('select');
        sel.className = `status-select st-${stVal.toLowerCase()}`;
        ['Aktif', 'Berhenti', 'Tangguh', 'Tamat'].forEach((optVal) => {
            const o = document.createElement('option');
            o.value = optVal; o.textContent = optVal;
            if (optVal === stVal) o.selected = true;
            sel.appendChild(o);
        });
        sel.addEventListener('change', async () => {
            const newSt = sel.value;
            sel.className = `status-select st-${newSt.toLowerCase()}`;
            const { error } = await supabaseClient.from('students_master').update({ status: newSt }).eq('ic_number', s.ic_number);
            if (error) showAlert('Gagal kemas kini status: ' + error.message);
            else s.status = newSt;
        });
        tdTrain.appendChild(sel);
        tr.appendChild(tdTrain);

        const tdGoogle = document.createElement('td');
        tdGoogle.textContent = s.user_id ? 'Diikat' : 'Belum';
        tdGoogle.style.fontWeight = '600';
        tdGoogle.style.color = s.user_id ? '#1a7f37' : '#656d76';
        tr.appendChild(tdGoogle);

        tbody.appendChild(tr);
    });

    updateSelectionUI(pageData);
}

function updateSelectionUI(pageData) {
    const btnDel = document.getElementById('btn-delete-selected');
    document.getElementById('selected-count').textContent = selectedIcs.size;
    btnDel.classList.toggle('hidden', selectedIcs.size === 0);
    const cbAll = document.getElementById('cb-select-all');
    cbAll.checked = pageData.length > 0 && pageData.every((s) => selectedIcs.has(s.ic_number));
}

document.getElementById('cb-select-all').addEventListener('change', (e) => {
    const startIdx = (currentPage - 1) * pageSize;
    const pageData = filteredStudents.slice(startIdx, startIdx + pageSize);
    pageData.forEach((s) => {
        if (e.target.checked) selectedIcs.add(s.ic_number);
        else selectedIcs.delete(s.ic_number);
    });
    renderStudentsTable();
});

document.getElementById('btn-delete-selected').addEventListener('click', async () => {
    if (!selectedIcs.size) return;
    if (!window.confirm(`Padam ${selectedIcs.size} rekod pelajar yang dipilih?`)) return;
    const { error } = await supabaseClient.from('students_master').delete().in('ic_number', Array.from(selectedIcs));
    if (error) { showAlert('Gagal memadam rekod: ' + error.message); return; }
    showAlert(`Berjaya memadam ${selectedIcs.size} rekod pelajar.`, 'success');
    await loadStudents();
});

['f-session', 'f-code', 'f-sem', 'f-ic', 'f-name', 'f-matric'].forEach((id) => {
    document.getElementById(id).addEventListener('input', () => applyStudentFilters(true));
});
['f-gender', 'f-race', 'f-train-status', 'f-status'].forEach((id) => {
    document.getElementById(id).addEventListener('change', () => applyStudentFilters(true));
});

document.getElementById('btn-first-page').addEventListener('click', () => { currentPage = 1; renderStudentsTable(); });
document.getElementById('btn-prev-page').addEventListener('click', () => { if (currentPage > 1) { currentPage--; renderStudentsTable(); } });
document.getElementById('btn-next-page').addEventListener('click', () => { currentPage++; renderStudentsTable(); });
document.getElementById('btn-last-page').addEventListener('click', () => {
    currentPage = Math.max(1, Math.ceil(filteredStudents.length / pageSize));
    renderStudentsTable();
});
document.getElementById('input-page-num').addEventListener('change', (e) => {
    const val = parseInt(e.target.value, 10);
    const maxP = Math.max(1, Math.ceil(filteredStudents.length / pageSize));
    currentPage = isNaN(val) ? 1 : Math.max(1, Math.min(maxP, val));
    renderStudentsTable();
});
document.getElementById('select-page-size').addEventListener('change', (e) => {
    pageSize = parseInt(e.target.value, 10) || 50;
    currentPage = 1;
    renderStudentsTable();
});

// ============================================================================
// 4. KERTAS SOALAN PDF & SKEMA JAWAPAN
// ============================================================================
function renderAnswerSchemeGrid(count) {
    const grid = document.getElementById('answer-scheme-grid');
    grid.innerHTML = '';
    const safeCount = Math.max(1, Math.min(200, count));
    for (let i = 1; i <= safeCount; i++) {
        const item = document.createElement('div');
        item.className = 'scheme-item';
        const label = document.createElement('span');
        label.textContent = `S${i}:`; label.style.fontWeight = '600';
        const select = document.createElement('select');
        select.dataset.q = String(i);
        ['A', 'B', 'C', 'D'].forEach((opt) => {
            const o = document.createElement('option');
            o.value = opt; o.textContent = opt; select.appendChild(o);
        });
        item.append(label, select);
        grid.appendChild(item);
    }
}

document.getElementById('exam-total-q').addEventListener('change', (e) => {
    renderAnswerSchemeGrid(parseInt(e.target.value, 10) || 1);
});

document.getElementById('exam-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!activeGroupId) { showAlert('Sila pilih kumpulan terlebih dahulu.'); return; }
    const title = document.getElementById('exam-title').value.trim();
    const pdfFile = document.getElementById('exam-pdf').files[0];
    const totalQ = parseInt(document.getElementById('exam-total-q').value, 10);
    if (!pdfFile || pdfFile.type !== 'application/pdf') { showAlert('Sila pilih fail berformat PDF sahaja.'); return; }

    const answerKey = {};
    document.querySelectorAll('#answer-scheme-grid select').forEach((sel) => { answerKey[sel.dataset.q] = sel.value; });

    const btnSave = document.getElementById('btn-save-exam');
    btnSave.disabled = true; btnSave.textContent = 'Memuat naik PDF...';

    const filePath = `${Date.now()}_${pdfFile.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const { error: uploadErr } = await supabaseClient.storage.from('exam-papers').upload(filePath, pdfFile, { contentType: 'application/pdf' });
    if (uploadErr) {
        showAlert('Gagal memuat naik PDF: ' + uploadErr.message);
        btnSave.disabled = false; btnSave.textContent = 'Simpan & Aktifkan Penilaian';
        return;
    }

    const activeGroup = groups.find((g) => g.id === activeGroupId);
    const { data: { session } } = await supabaseClient.auth.getSession();
    const { error: insertErr } = await supabaseClient.from('exams').insert({
        title, course_name: activeGroup?.course_name || '', pdf_path: filePath,
        total_questions: totalQ, answer_key: answerKey, is_active: true,
        created_by: session.user.id, group_id: activeGroupId,
        semester: activeGroup?.current_semester || 'Sem 1'
    });

    btnSave.disabled = false; btnSave.textContent = 'Simpan & Aktifkan Penilaian';
    if (insertErr) { showAlert('Gagal menyimpan penilaian: ' + insertErr.message); return; }

    document.getElementById('exam-form').reset();
    renderAnswerSchemeGrid(10);
    showAlert('Penilaian berjaya diaktifkan bagi kumpulan ini!', 'success');
    await loadExams();
});

async function loadExams() {
    const tbody = document.getElementById('exams-tbody');
    const selectRes = document.getElementById('result-exam-select');
    if (!activeGroupId) { tbody.innerHTML = '<tr><td colspan="5">Pilih kumpulan terlebih dahulu.</td></tr>'; return; }

    const { data, error } = await supabaseClient.from('exams').select('*').eq('group_id', activeGroupId).order('created_at', { ascending: false });
    if (error) { tbody.innerHTML = '<tr><td colspan="5">Gagal memuatkan penilaian.</td></tr>'; return; }

    currentExams = data || [];
    tbody.innerHTML = '';
    selectRes.innerHTML = '<option value="">-- Pilih Penilaian --</option>';

    if (!currentExams.length) {
        tbody.innerHTML = '<tr><td colspan="5">Belum ada penilaian untuk kumpulan ini.</td></tr>';
        return;
    }

    currentExams.forEach((ex) => {
        const semLabel = ex.semester || 'Sem 1';
        const opt = document.createElement('option');
        opt.value = ex.id; opt.textContent = `[${semLabel}] ${ex.title}`; selectRes.appendChild(opt);

        const tr = document.createElement('tr');
        const tdTitle = document.createElement('td'); tdTitle.textContent = ex.title;
        const tdSem = document.createElement('td');
        const sPill = document.createElement('span'); sPill.className = 'sem-pill'; sPill.textContent = semLabel;
        tdSem.appendChild(sPill);
        const tdCount = document.createElement('td'); tdCount.textContent = `${ex.total_questions} Soalan`;
        const tdStatus = document.createElement('td');
        const pill = document.createElement('span');
        pill.className = `status-pill ${ex.is_active ? 'status-active' : 'status-inactive'}`;
        pill.textContent = ex.is_active ? 'Aktif' : 'Ditutup';
        tdStatus.appendChild(pill);

        const tdAction = document.createElement('td');
        const btnToggle = document.createElement('button');
        btnToggle.className = 'btn btn-outline';
        btnToggle.textContent = ex.is_active ? 'Tutup' : 'Aktifkan';
        btnToggle.addEventListener('click', async () => {
            await supabaseClient.from('exams').update({ is_active: !ex.is_active }).eq('id', ex.id);
            await loadExams();
        });
        tdAction.appendChild(btnToggle);
        tr.append(tdTitle, tdSem, tdCount, tdStatus, tdAction);
        tbody.appendChild(tr);
    });
}

// ============================================================================
// 5. SEMAKAN MARKAH & KERTAS JAWAPAN
// ============================================================================
document.getElementById('result-exam-select').addEventListener('change', async (e) => {
    const examId = e.target.value;
    const tbody = document.getElementById('results-tbody');
    if (!examId) { tbody.innerHTML = '<tr><td colspan="5">Pilih penilaian di atas untuk melihat keputusan.</td></tr>'; return; }

    const { data: subs, error } = await supabaseClient
        .from('submissions').select('*, students_master(full_name)').eq('exam_id', examId).order('submitted_at', { ascending: false });

    if (error) { tbody.innerHTML = '<tr><td colspan="5">Gagal memuatkan markah pelajar.</td></tr>'; return; }

    currentSubmissions = subs || [];
    tbody.innerHTML = '';
    if (!currentSubmissions.length) { tbody.innerHTML = '<tr><td colspan="5">Belum ada pelajar menghantar jawapan.</td></tr>'; return; }

    currentSubmissions.forEach((sub) => {
        const tr = document.createElement('tr');
        const tdName = document.createElement('td'); tdName.textContent = sub.students_master?.full_name || '-';
        const tdIc = document.createElement('td'); tdIc.textContent = maskIc(sub.student_ic);
        const tdScore = document.createElement('td'); tdScore.textContent = `${sub.score} / ${sub.total_questions}`; tdScore.style.fontWeight = '700';
        const tdTime = document.createElement('td'); tdTime.textContent = new Date(sub.submitted_at).toLocaleString('ms-MY');
        const tdView = document.createElement('td');
        const btnView = document.createElement('button');
        btnView.className = 'btn btn-primary'; btnView.textContent = 'Lihat Kertas Jawapan';
        btnView.addEventListener('click', () => openPaperModal(sub, examId));
        tdView.appendChild(btnView);
        tr.append(tdName, tdIc, tdScore, tdTime, tdView);
        tbody.appendChild(tr);
    });
});

function openPaperModal(sub, examId) {
    const exam = currentExams.find((x) => x.id === examId);
    const modal = document.getElementById('paper-modal');
    const grid = document.getElementById('modal-answers-grid');
    document.getElementById('modal-title').textContent = `Kertas Jawapan: ${sub.students_master?.full_name || sub.student_ic}`;
    document.getElementById('modal-summary').textContent = `Penilaian: ${exam?.title || ''} | Markah: ${sub.score} / ${sub.total_questions}`;
    grid.innerHTML = '';
    const totalQ = sub.total_questions || (exam ? exam.total_questions : 0);
    const key = (exam && exam.answer_key) || {};
    const studentAns = sub.answers || {};

    for (let i = 1; i <= totalQ; i++) {
        const qKey = String(i);
        const ans = (studentAns[qKey] || '-').toUpperCase();
        const correct = (key[qKey] || '-').toUpperCase();
        const isRight = ans === correct && ans !== '-';
        const card = document.createElement('div');
        card.className = `ans-card ${isRight ? 'ans-correct' : 'ans-wrong'}`;
        card.textContent = `S${i}: Pelajar [${ans}] | Skema [${correct}] ${isRight ? '✅' : '❌'}`;
        grid.appendChild(card);
    }
    modal.classList.remove('hidden');
}

document.getElementById('btn-close-modal').addEventListener('click', () => document.getElementById('paper-modal').classList.add('hidden'));
document.getElementById('btn-print-paper').addEventListener('click', () => window.print());

// ============================================================================
// 6. MOD ADMIN (URUS SESI, KURSUS & PENGGUNA)
// ============================================================================
function renderAdminMasterTables() {
    const sTbody = document.getElementById('admin-sessions-tbody');
    sTbody.innerHTML = '';
    refSessions.forEach((s) => {
        const tr = document.createElement('tr');
        const tdCode = document.createElement('td'); tdCode.textContent = s.session_code;
        const tdAct = document.createElement('td');
        const btn = document.createElement('button');
        btn.className = 'btn btn-danger-outline'; btn.textContent = 'Padam';
        btn.addEventListener('click', async () => {
            if (!window.confirm(`Padam sesi ${s.session_code}?`)) return;
            await supabaseClient.from('ref_sessions').delete().eq('id', s.id);
            await loadMasterData();
        });
        tdAct.appendChild(btn);
        tr.append(tdCode, tdAct);
        sTbody.appendChild(tr);
    });

    const cTbody = document.getElementById('admin-courses-tbody');
    cTbody.innerHTML = '';
    refCourses.forEach((c) => {
        const tr = document.createElement('tr');
        const tdCode = document.createElement('td'); tdCode.textContent = c.code; tdCode.style.fontWeight = '600';
        const tdName = document.createElement('td'); tdName.textContent = c.name;
        const tdAct = document.createElement('td');
        const btn = document.createElement('button');
        btn.className = 'btn btn-danger-outline'; btn.textContent = 'Padam';
        btn.addEventListener('click', async () => {
            if (!window.confirm(`Padam kursus ${c.code}?`)) return;
            await supabaseClient.from('ref_courses').delete().eq('id', c.id);
            await loadMasterData();
        });
        tdAct.appendChild(btn);
        tr.append(tdCode, tdName, tdAct);
        cTbody.appendChild(tr);
    });
}

document.getElementById('admin-session-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const val = document.getElementById('admin-session-input').value.trim();
    if (!val) return;
    const { error } = await supabaseClient.from('ref_sessions').insert({ session_code: val });
    if (error) { showAlert('Gagal tambah sesi: ' + error.message); return; }
    document.getElementById('admin-session-input').value = '';
    showAlert('Sesi berjaya ditambah.', 'success');
    await loadMasterData();
});

document.getElementById('admin-course-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const code = document.getElementById('admin-course-code').value.trim().toUpperCase();
    const name = document.getElementById('admin-course-name').value.trim().toUpperCase();
    if (!code || !name) return;
    const { error } = await supabaseClient.from('ref_courses').upsert({ code, name }, { onConflict: 'code' });
    if (error) { showAlert('Gagal tambah kursus: ' + error.message); return; }
    document.getElementById('admin-course-form').reset();
    showAlert('Kursus berjaya disimpan.', 'success');
    await loadMasterData();
});

document.getElementById('btn-upload-courses').addEventListener('click', () => {
    const fileInput = document.getElementById('admin-course-excel');
    const file = fileInput.files[0];
    if (!file) { showAlert('Sila pilih fail Excel senarai kursus.'); return; }

    const reader = new FileReader();
    reader.onload = async (e) => {
        try {
            const wb = XLSX.read(new Uint8Array(e.target.result), { type: 'array' });
            const sheet = wb.Sheets[wb.SheetNames[0]];
            const raw = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
            const hIdx = raw.findIndex((row) => row.some((c) => ['kod kursus', 'code'].includes(String(c).trim().toLowerCase())));
            if (hIdx === -1) { showAlert('Tajuk lajur "Kod Kursus" tidak ditemui.'); return; }

            const rows = XLSX.utils.sheet_to_json(sheet, { range: hIdx, defval: '' });
            const map = new Map();
            rows.forEach((r) => {
                const code = String(r['Kod Kursus'] || r.code || '').trim().toUpperCase();
                const name = String(r['Nama Kursus'] || r.name || '').trim().toUpperCase();
                if (code && name) map.set(code, { code, name });
            });

            const list = Array.from(map.values());
            if (!list.length) { showAlert('Tiada rekod kursus sah ditemui.'); return; }
            const { error } = await supabaseClient.from('ref_courses').upsert(list, { onConflict: 'code' });
            if (error) { showAlert('Ralat import kursus: ' + error.message); return; }

            fileInput.value = '';
            showAlert(`Berjaya import ${list.length} kursus.`, 'success');
            await loadMasterData();
        } catch (err) {
            showAlert('Gagal membaca fail Excel kursus.');
        }
    };
    reader.readAsArrayBuffer(file);
});

async function loadAdminUsers() {
    const tbody = document.getElementById('admin-users-tbody');
    const { data, error } = await supabaseClient.from('profiles').select('id, email, role').order('email', { ascending: true });
    if (error) { tbody.innerHTML = '<tr><td colspan="2">Gagal memuatkan senarai pengguna.</td></tr>'; return; }

    tbody.innerHTML = '';
    (data || []).forEach((u) => {
        const tr = document.createElement('tr');
        const tdEmail = document.createElement('td'); tdEmail.textContent = u.email;
        const tdRole = document.createElement('td');
        const sel = document.createElement('select');
        sel.className = 'filter-select';
        ['student', 'lecturer', 'admin'].forEach((r) => {
            const opt = document.createElement('option');
            opt.value = r; opt.textContent = r;
            if (u.role === r) opt.selected = true;
            sel.appendChild(opt);
        });
        sel.addEventListener('change', async () => {
            const { error: upErr } = await supabaseClient.from('profiles').update({ role: sel.value }).eq('id', u.id);
            if (upErr) showAlert('Gagal tukar peranan: ' + upErr.message);
            else showAlert(`Peranan ${u.email} ditukar kepada ${sel.value}.`, 'success');
        });
        tdRole.appendChild(sel);
        tr.append(tdEmail, tdRole);
        tbody.appendChild(tr);
    });
}

document.addEventListener('DOMContentLoaded', initLecturer);
