// js/lecturer.js (v8 - Slip Rasmi 100% Format ILKBS v3.1 + Auto Maklumat PS Log Masuk)
const authGuard = document.getElementById('auth-guard');
const lecturerApp = document.getElementById('lecturer-app');
const lecturerEmailEl = document.getElementById('lecturer-email');
const lecturerDisplayNameEl = document.getElementById('lecturer-display-name');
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
const examModal = document.getElementById('exam-modal');

const SEMESTERS = ['Sem 1', 'Sem 2', 'Sem 3', 'Sem 4', 'Sem 5', 'Sem 6'];
const SECTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

const EXAM_TITLE_EN_MAP = {
    'UJIAN TEORI 1': 'THEORY TEST 1',
    'UJIAN TEORI 2': 'THEORY TEST 2',
    'UJIAN TEORI 3': 'THEORY TEST 3',
    'KUIZ TEORI': 'THEORY QUIZ',
    'PEPERIKSAAN AKHIR TEORI': 'FINAL THEORY EXAMINATION'
};

let currentUserId = null;
let userRole = 'lecturer';
let lecturerProfile = { email: '', full_name: '' };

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

let editingExamId = null;
let builderSections = [];
let activeSlipContext = null;

function showAlert(msg, type = 'error') {
    globalAlert.textContent = msg;
    globalAlert.className = `alert ${type === 'success' ? 'alert-success' : 'alert-error'}`;
    globalAlert.classList.remove('hidden');
}

function escapeHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function maskIc(ic) {
    if (!ic) return '-';
    if (showFullPii) return ic;
    const clean = String(ic).replace(/[^0-9]/g, '');
    if (clean.length < 6) return '****';
    return `${clean.slice(0, 6)}-**-${clean.slice(-2)}`;
}

function formatDateMY(dateInput) {
    const d = dateInput ? new Date(dateInput) : new Date();
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
}

function updateHeaderLecturerInfo() {
    lecturerEmailEl.textContent = `(${lecturerProfile.email})`;
    lecturerDisplayNameEl.textContent = lecturerProfile.full_name || '';
}

async function saveLecturerFullName(newName) {
    const cleanName = String(newName || '').trim().toUpperCase();
    if (!currentUserId) return;
    const { error } = await supabaseClient
        .from('profiles')
        .update({ full_name: cleanName })
        .eq('id', currentUserId);
    if (error) {
        showAlert('Gagal menyimpan Nama PS: ' + error.message);
        return false;
    }
    lecturerProfile.full_name = cleanName;
    updateHeaderLecturerInfo();
    return true;
}

// Butang tukar Nama PS di Header & di dalam Modal Slip
document.getElementById('btn-edit-ps-name').addEventListener('click', async () => {
    const input = window.prompt('Masukkan Nama Penuh Rasmi Pengajar Subjek (PS) untuk cetakan slip:', lecturerProfile.full_name || '');
    if (input === null) return;
    const ok = await saveLecturerFullName(input);
    if (ok) showAlert('Nama Pengajar Subjek (PS) berjaya dikemas kini.', 'success');
});

document.getElementById('btn-save-ps-name-inline').addEventListener('click', async () => {
    const val = document.getElementById('slip-ps-name-input').value;
    const ok = await saveLecturerFullName(val);
    if (ok && activeSlipContext) {
        openOfficialSlipModal(activeSlipContext.sub, activeSlipContext.exam);
    }
});

// Baca & simpan fail Excel pelajar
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

        if (error) return { ok: false, message: error.message };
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

    currentUserId = session.user.id;
    const { data: profile, error } = await supabaseClient
        .from('profiles').select('role, email, full_name').eq('id', session.user.id).single();

    if (error || !profile || !['lecturer', 'admin'].includes(profile.role)) {
        window.location.replace('index.html');
        return;
    }

    userRole = profile.role;
    const metaName = (session.user.user_metadata?.full_name || session.user.user_metadata?.name || '').toUpperCase();
    lecturerProfile = {
        email: profile.email || session.user.email || '',
        full_name: (profile.full_name || metaName || '').toUpperCase()
    };
    updateHeaderLecturerInfo();

    if (userRole === 'admin') {
        roleBadge.textContent = 'Admin';
        roleBadge.classList.add('admin-pill');
        document.getElementById('tab-btn-admin').classList.remove('hidden');
    }

    authGuard.classList.add('hidden');
    lecturerApp.classList.remove('hidden');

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
// 1. DATA INDUK & MODAL CIPTA KUMPULAN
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
// 3. SENARAI PELAJAR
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

    if (!res.ok) { showAlert('Ralat import Excel: ' + res.message); return; }

    showAlert(`Berjaya memuat naik ${res.count} rekod pelajar ke kumpulan ${group.code} • ${group.session}.`, 'success');
    await loadStudents();
});

document.getElementById('btn-add-student').addEventListener('click', () => {
    if (!activeGroupId) { showAlert('Sila pilih kumpulan terlebih dahulu.'); return; }
    studentModal.classList.remove('hidden');
});
document.getElementById('btn-close-student-modal').addEventListener('click', () => studentModal.classList.add('hidden'));

document.getElementById('add-student-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const group = groups.find((g) => g.id === activeGroupId);
    if (!group) return;

    const ic = document.getElementById('st-ic').value.replace(/[^0-9]/g, '').trim();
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
// 4. PEMBINA KERTAS SOALAN MULTI-SECTION (FORMAT RASMI ILKBS)
// ============================================================================
function createDefaultSection(type, index) {
    const letter = SECTION_LETTERS[index] || `S${index + 1}`;
    if (type === 'matching') {
        const opts = ['P1', 'P2', 'P3', 'P4', 'P5'];
        return {
            id: letter,
            title: `Section ${letter} - Matching Question (Padanan)`,
            type: 'matching',
            question_count: 5,
            marks_per_question: 5,
            options: opts,
            answers: { '1': 'P1', '2': 'P2', '3': 'P3', '4': 'P4', '5': 'P5' }
        };
    }
    if (type === 'fib_bank') {
        const opts = ['Drop Cap', 'Workbook', 'Esc', 'Animations', 'F5'];
        return {
            id: letter,
            title: `Section ${letter} - Fill In The Blank (Pilihan Jawapan)`,
            type: 'fib_bank',
            question_count: 5,
            marks_per_question: 5,
            options: opts,
            answers: { '1': opts[0], '2': opts[1], '3': opts[2], '4': opts[3], '5': opts[4] }
        };
    }
    const ans = {};
    for (let i = 1; i <= 15; i++) ans[String(i)] = 'A';
    return {
        id: letter,
        title: `Section ${letter} - Multiple Choice Question (Objektif)`,
        type: 'mcq',
        question_count: 15,
        marks_per_question: 1,
        options: ['A', 'B', 'C', 'D'],
        answers: ans
    };
}

function reindexSections() {
    builderSections.forEach((sec, idx) => {
        const newLetter = SECTION_LETTERS[idx] || `S${idx + 1}`;
        sec.id = newLetter;
        if (sec.type === 'mcq') sec.title = `Section ${newLetter} - Multiple Choice Question (Objektif)`;
        else if (sec.type === 'matching') sec.title = `Section ${newLetter} - Matching Question (Padanan)`;
        else if (sec.type === 'fib_bank') sec.title = `Section ${newLetter} - Fill In The Blank (Pilihan Jawapan)`;
    });
}

function getSectionOptions(sec) {
    if (sec.type === 'mcq') return ['A', 'B', 'C', 'D'];
    if (sec.type === 'matching') {
        const totalBoxes = Math.max(sec.question_count, (sec.options || []).length || sec.question_count);
        const arr = [];
        for (let i = 1; i <= totalBoxes; i++) arr.push(`P${i}`);
        sec.options = arr;
        return arr;
    }
    return (sec.options || []).filter((x) => String(x).trim() !== '');
}

function updateLiveExamSummary() {
    let totalQ = 0;
    let totalM = 0;
    builderSections.forEach((s) => {
        totalQ += Number(s.question_count) || 0;
        totalM += (Number(s.question_count) || 0) * (Number(s.marks_per_question) || 1);
    });
    document.getElementById('exam-live-summary').textContent =
        `Struktur: ${builderSections.length} Bahagian | Jumlah: ${totalQ} Soalan | Markah Penuh: ${totalM} Markah (Ditukar automatik ke 100%)`;
}

function renderSectionsBuilder() {
    const container = document.getElementById('sections-builder-container');
    container.innerHTML = '';
    reindexSections();
    updateLiveExamSummary();

    builderSections.forEach((sec, idx) => {
        const card = document.createElement('div');
        card.className = 'section-builder-card';

        const head = document.createElement('div');
        head.className = 'section-builder-head';

        const titleEl = document.createElement('strong');
        titleEl.style.fontSize = '13px';
        titleEl.textContent = sec.title;

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'btn btn-sm btn-danger-outline';
        delBtn.textContent = 'Buang Bahagian';
        delBtn.disabled = builderSections.length <= 1;
        delBtn.addEventListener('click', () => {
            builderSections.splice(idx, 1);
            renderSectionsBuilder();
        });

        head.append(titleEl, delBtn);

        const body = document.createElement('div');
        body.className = 'section-builder-body';

        const metaGrid = document.createElement('div');
        metaGrid.className = 'grid-3';

        const fgCount = document.createElement('div');
        fgCount.className = 'form-group';
        fgCount.innerHTML = `<label>Bilangan Soalan (Section ${sec.id})</label>`;
        const inpCount = document.createElement('input');
        inpCount.type = 'number'; inpCount.min = '1'; inpCount.max = '150';
        inpCount.value = sec.question_count;
        inpCount.addEventListener('change', () => {
            sec.question_count = Math.max(1, Math.min(150, parseInt(inpCount.value, 10) || 1));
            if (sec.type === 'matching') {
                sec.options = Array.from({ length: sec.question_count }, (_, i) => `P${i + 1}`);
            }
            renderSectionsBuilder();
        });
        fgCount.appendChild(inpCount);

        const fgMarks = document.createElement('div');
        fgMarks.className = 'form-group';
        fgMarks.innerHTML = `<label>Markah Setiap Soalan</label>`;
        const inpMarks = document.createElement('input');
        inpMarks.type = 'number'; inpMarks.min = '1'; inpMarks.max = '50';
        inpMarks.value = sec.marks_per_question;
        inpMarks.addEventListener('change', () => {
            sec.marks_per_question = Math.max(1, parseInt(inpMarks.value, 10) || 1);
            updateLiveExamSummary();
        });
        fgMarks.appendChild(inpMarks);

        metaGrid.append(fgCount, fgMarks);

        if (sec.type === 'matching') {
            const fgBoxes = document.createElement('div');
            fgBoxes.className = 'form-group';
            fgBoxes.innerHTML = `<label>Bil. Pilihan Kotak Kanan (P1..Pn)</label>`;
            const inpBoxes = document.createElement('input');
            inpBoxes.type = 'number';
            inpBoxes.min = String(sec.question_count);
            inpBoxes.max = '30';
            inpBoxes.value = Math.max(sec.question_count, (sec.options || []).length);
            inpBoxes.addEventListener('change', () => {
                const n = Math.max(sec.question_count, parseInt(inpBoxes.value, 10) || sec.question_count);
                sec.options = Array.from({ length: n }, (_, i) => `P${i + 1}`);
                renderSectionsBuilder();
            });
            fgBoxes.appendChild(inpBoxes);
            metaGrid.appendChild(fgBoxes);
        }

        body.appendChild(metaGrid);

        if (sec.type === 'matching') {
            const hint = document.createElement('p');
            hint.className = 'desc';
            hint.style.marginBottom = '8px';
            hint.textContent = 'Panduan Padanan: P1 ialah kotak pernyataan paling atas di sebelah kanan PDF, diikuti P2, P3 dan seterusnya mengikut urutan atas ke bawah.';
            body.appendChild(hint);
        }

        if (sec.type === 'fib_bank') {
            const fgBank = document.createElement('div');
            fgBank.className = 'form-group';
            fgBank.innerHTML = `<label>Senarai Pilihan Jawapan / Word Bank (Pisahkan dengan tanda koma ",")</label>`;
            const inpBank = document.createElement('input');
            inpBank.type = 'text';
            inpBank.placeholder = 'cth: Drop Cap, Workbook, Esc, Animations, F5';
            inpBank.value = (sec.options || []).join(', ');
            inpBank.addEventListener('change', () => {
                sec.options = inpBank.value.split(',').map((w) => w.trim()).filter(Boolean);
                renderSectionsBuilder();
            });
            fgBank.appendChild(inpBank);
            body.appendChild(fgBank);
        }

        const opts = getSectionOptions(sec);
        const grid = document.createElement('div');
        grid.className = 'scheme-grid';

        for (let q = 1; q <= sec.question_count; q++) {
            const qKey = String(q);
            if (!sec.answers[qKey] || !opts.includes(sec.answers[qKey])) {
                sec.answers[qKey] = opts[0] || '';
            }

            const item = document.createElement('div');
            item.className = 'scheme-item';
            const lbl = document.createElement('span');
            lbl.style.fontWeight = '600';
            lbl.textContent = `${sec.id}${q}:`;

            const sel = document.createElement('select');
            opts.forEach((oVal) => {
                const o = document.createElement('option');
                o.value = oVal;
                o.textContent = sec.type === 'matching' ? `${oVal} (Kotak ${oVal.slice(1)})` : oVal;
                if (sec.answers[qKey] === oVal) o.selected = true;
                sel.appendChild(o);
            });
            sel.addEventListener('change', () => { sec.answers[qKey] = sel.value; });

            item.append(lbl, sel);
            grid.appendChild(item);
        }

        body.appendChild(grid);
        card.append(head, body);
        container.appendChild(card);
    });
}

document.getElementById('btn-open-new-exam').addEventListener('click', () => {
    if (!activeGroupId) { showAlert('Sila pilih kumpulan di sidebar kiri terlebih dahulu.'); return; }
    editingExamId = null;
    document.getElementById('exam-modal-heading').textContent = 'Cipta Kertas Soalan Baru (Format ILKBS)';
    document.getElementById('exam-form').reset();
    document.getElementById('exam-sub-modules').value = '';
    document.getElementById('exam-pdf').required = true;
    document.getElementById('exam-pdf-hint').textContent = '';
    document.getElementById('btn-save-exam').textContent = 'Simpan & Aktifkan Kertas Soalan';

    builderSections = [
        createDefaultSection('mcq', 0),
        createDefaultSection('matching', 1),
        createDefaultSection('fib_bank', 2)
    ];
    renderSectionsBuilder();
    examModal.classList.remove('hidden');
});

function openEditExamModal(exam) {
    editingExamId = exam.id;
    document.getElementById('exam-modal-heading').textContent = `Edit Kertas Soalan & Skema: ${exam.paper_code || exam.title}`;
    document.getElementById('exam-type-select').value = exam.title || 'UJIAN TEORI 1';
    document.getElementById('exam-paper-code').value = exam.paper_code || '';
    document.getElementById('exam-level').value = exam.level || '1';
    document.getElementById('exam-subject-code').value = exam.subject_code || '';
    document.getElementById('exam-subject-name').value = exam.subject_name || '';
    document.getElementById('exam-module-title').value = exam.module_title || '';
    document.getElementById('exam-sub-modules').value = exam.sub_modules || '';
    document.getElementById('exam-duration').value = exam.duration_minutes || 30;
    document.getElementById('exam-pass-mark').value = exam.pass_mark || 50;

    document.getElementById('exam-pdf').value = '';
    document.getElementById('exam-pdf').required = false;
    document.getElementById('exam-pdf-hint').textContent = '— Biarkan kosong jika tidak mahu menukar fail PDF sedia ada';
    document.getElementById('btn-save-exam').textContent = 'Kemas Kini Kertas Soalan & Skema';

    if (Array.isArray(exam.sections) && exam.sections.length > 0) {
        builderSections = JSON.parse(JSON.stringify(exam.sections));
    } else {
        builderSections = [{
            id: 'A',
            title: 'Section A - Multiple Choice Question (Objektif)',
            type: 'mcq',
            question_count: exam.total_questions || 10,
            marks_per_question: 1,
            options: ['A', 'B', 'C', 'D'],
            answers: JSON.parse(JSON.stringify(exam.answer_key || {}))
        }];
    }

    renderSectionsBuilder();
    examModal.classList.remove('hidden');
}

document.getElementById('btn-close-exam-modal').addEventListener('click', () => examModal.classList.add('hidden'));

document.getElementById('btn-add-sec-mcq').addEventListener('click', () => {
    builderSections.push(createDefaultSection('mcq', builderSections.length));
    renderSectionsBuilder();
});
document.getElementById('btn-add-sec-match').addEventListener('click', () => {
    builderSections.push(createDefaultSection('matching', builderSections.length));
    renderSectionsBuilder();
});
document.getElementById('btn-add-sec-fib').addEventListener('click', () => {
    builderSections.push(createDefaultSection('fib_bank', builderSections.length));
    renderSectionsBuilder();
});

document.getElementById('exam-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!activeGroupId) { showAlert('Sila pilih kumpulan terlebih dahulu.'); return; }
    if (!builderSections.length) { showAlert('Sila tambah sekurang-kurangnya satu bahagian soalan.'); return; }

    for (const sec of builderSections) {
        if (sec.type === 'fib_bank' && (!sec.options || sec.options.length === 0)) {
            showAlert(`Sila masukkan pilihan perkataan (Word Bank) bagi Section ${sec.id}.`);
            return;
        }
    }

    const title = document.getElementById('exam-type-select').value;
    const paperCode = document.getElementById('exam-paper-code').value.trim().toUpperCase();
    const level = document.getElementById('exam-level').value;
    const subjectCode = document.getElementById('exam-subject-code').value.trim().toUpperCase();
    const subjectName = document.getElementById('exam-subject-name').value.trim().toUpperCase();
    const moduleTitle = document.getElementById('exam-module-title').value.trim().toUpperCase();
    const subModules = document.getElementById('exam-sub-modules').value.trim().toUpperCase();
    const duration = parseInt(document.getElementById('exam-duration').value, 10) || 30;
    const passMark = parseFloat(document.getElementById('exam-pass-mark').value) || 50;
    const pdfFile = document.getElementById('exam-pdf').files[0];

    if (!editingExamId && (!pdfFile || pdfFile.type !== 'application/pdf')) {
        showAlert('Sila muat naik fail kertas soalan berformat PDF.');
        return;
    }

    let totalQuestions = 0;
    let totalMarks = 0;
    const legacyAnswerKey = {};

    builderSections.forEach((sec) => {
        const cleanedAns = {};
        for (let i = 1; i <= sec.question_count; i++) {
            cleanedAns[String(i)] = sec.answers[String(i)] || getSectionOptions(sec)[0] || '';
            if (sec.id === 'A') legacyAnswerKey[String(i)] = cleanedAns[String(i)];
        }
        sec.answers = cleanedAns;
        totalQuestions += Number(sec.question_count);
        totalMarks += Number(sec.question_count) * Number(sec.marks_per_question);
    });

    const btnSave = document.getElementById('btn-save-exam');
    btnSave.disabled = true;
    btnSave.textContent = 'Menyimpan kertas soalan...';

    try {
        let filePath = null;
        if (pdfFile) {
            filePath = `${Date.now()}_${pdfFile.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
            const { error: uploadErr } = await supabaseClient.storage
                .from('exam-papers')
                .upload(filePath, pdfFile, { contentType: 'application/pdf' });
            if (uploadErr) {
                showAlert('Gagal memuat naik PDF: ' + uploadErr.message);
                return;
            }
        }

        const activeGroup = groups.find((g) => g.id === activeGroupId);
        const payload = {
            title,
            paper_code: paperCode,
            level,
            subject_code: subjectCode,
            subject_name: subjectName,
            module_title: moduleTitle,
            sub_modules: subModules,
            duration_minutes: duration,
            pass_mark: passMark,
            total_questions: totalQuestions,
            total_marks: totalMarks,
            answer_key: legacyAnswerKey,
            sections: builderSections
        };

        if (filePath) payload.pdf_path = filePath;

        if (editingExamId) {
            const { error: upErr } = await supabaseClient.from('exams').update(payload).eq('id', editingExamId);
            if (upErr) { showAlert('Gagal mengemas kini penilaian: ' + upErr.message); return; }
            showAlert('Kertas soalan & skema jawapan berjaya dikemas kini!', 'success');
        } else {
            const { data: { session } } = await supabaseClient.auth.getSession();
            payload.course_name = activeGroup?.course_name || '';
            payload.is_active = true;
            payload.created_by = session.user.id;
            payload.group_id = activeGroupId;
            payload.semester = activeGroup?.current_semester || 'Sem 1';

            const { error: insErr } = await supabaseClient.from('exams').insert(payload);
            if (insErr) { showAlert('Gagal menyimpan penilaian: ' + insErr.message); return; }
            showAlert('Kertas soalan Multi-Section berjaya disimpan & diaktifkan!', 'success');
        }

        examModal.classList.add('hidden');
        await loadExams();
    } finally {
        btnSave.disabled = false;
        btnSave.textContent = 'Simpan & Aktifkan Kertas Soalan';
    }
});

async function loadExams() {
    const tbody = document.getElementById('exams-tbody');
    const selectRes = document.getElementById('result-exam-select');
    const prevSelectedExam = selectRes.value;
    if (!activeGroupId) { tbody.innerHTML = '<tr><td colspan="7">Pilih kumpulan terlebih dahulu.</td></tr>'; return; }

    const { data, error } = await supabaseClient
        .from('exams').select('*').eq('group_id', activeGroupId).order('created_at', { ascending: false });
    if (error) { tbody.innerHTML = '<tr><td colspan="7">Gagal memuatkan penilaian.</td></tr>'; return; }

    currentExams = data || [];
    tbody.innerHTML = '';
    selectRes.innerHTML = '<option value="">-- Pilih Penilaian --</option>';

    if (!currentExams.length) {
        tbody.innerHTML = '<tr><td colspan="7">Belum ada kertas soalan untuk kumpulan ini. Klik "+ Kertas Soalan Baru".</td></tr>';
        return;
    }

    currentExams.forEach((ex) => {
        const semLabel = ex.semester || 'Sem 1';
        const codeLabel = ex.paper_code ? `${ex.paper_code} — ` : '';
        const opt = document.createElement('option');
        opt.value = ex.id;
        opt.textContent = `[${semLabel}] ${codeLabel}${ex.title} (${ex.subject_code || ex.course_name})`;
        selectRes.appendChild(opt);

        const tr = document.createElement('tr');

        const tdTitle = document.createElement('td');
        tdTitle.innerHTML = `<strong>${escapeHtml(ex.title)}</strong><div style="font-size:11.5px;color:var(--gh-muted);">${escapeHtml(ex.paper_code || '-')}</div>`;

        const tdSubj = document.createElement('td');
        tdSubj.innerHTML = `<strong>${escapeHtml(ex.subject_code || '-')}</strong> ${escapeHtml(ex.subject_name || '')}<div style="font-size:11.5px;color:var(--gh-muted);">${escapeHtml(ex.module_title || '')}</div>`;

        const tdSem = document.createElement('td');
        tdSem.innerHTML = `<span class="sem-pill">${escapeHtml(semLabel)}</span>`;

        const secCount = Array.isArray(ex.sections) && ex.sections.length ? ex.sections.length : 1;
        const maxM = ex.total_marks || ex.total_questions || 0;
        const tdStruct = document.createElement('td');
        tdStruct.innerHTML = `${secCount} Bahagian (${ex.total_questions} Soalan)<div style="font-size:11.5px;color:var(--gh-muted);">Markah Penuh: <strong>${maxM}</strong></div>`;

        const tdDur = document.createElement('td');
        tdDur.innerHTML = `${ex.duration_minutes || 30} Minit<div style="font-size:11.5px;color:var(--gh-muted);">Lulus: &ge;${ex.pass_mark || 50}%</div>`;

        const tdStatus = document.createElement('td');
        tdStatus.innerHTML = `<span class="status-pill ${ex.is_active ? 'status-active' : 'status-inactive'}">${ex.is_active ? 'Aktif' : 'Ditutup'}</span>`;

        const tdAction = document.createElement('td');
        const actWrap = document.createElement('div');
        actWrap.style.display = 'flex';
        actWrap.style.flexWrap = 'wrap';
        actWrap.style.gap = '5px';

        const btnPdf = document.createElement('button');
        btnPdf.className = 'btn btn-sm btn-outline';
        btnPdf.textContent = 'PDF';
        btnPdf.addEventListener('click', async () => {
            const { data: sUrl } = await supabaseClient.storage.from('exam-papers').createSignedUrl(ex.pdf_path, 3600);
            if (sUrl?.signedUrl) window.open(sUrl.signedUrl, '_blank');
            else showAlert('Gagal membuka fail PDF.');
        });

        const btnEdit = document.createElement('button');
        btnEdit.className = 'btn btn-sm btn-outline';
        btnEdit.textContent = 'Edit Skema';
        btnEdit.addEventListener('click', () => openEditExamModal(ex));

        const btnToggle = document.createElement('button');
        btnToggle.className = 'btn btn-sm btn-outline';
        btnToggle.textContent = ex.is_active ? 'Tutup' : 'Aktifkan';
        btnToggle.addEventListener('click', async () => {
            await supabaseClient.from('exams').update({ is_active: !ex.is_active }).eq('id', ex.id);
            await loadExams();
        });

        actWrap.append(btnPdf, btnEdit, btnToggle);
        tdAction.appendChild(actWrap);

        tr.append(tdTitle, tdSubj, tdSem, tdStruct, tdDur, tdStatus, tdAction);
        tbody.appendChild(tr);
    });

    if (prevSelectedExam && currentExams.some((x) => x.id === prevSelectedExam)) {
        selectRes.value = prevSelectedExam;
        await loadExamSubmissions(prevSelectedExam);
    }
}

// ============================================================================
// 5. SEMAKAN MARKAH, BENARKAN ULANGAN & SLIP RASMI 100% FORMAT ILKBS v3.1
// ============================================================================
async function loadExamSubmissions(examId) {
    const tbody = document.getElementById('results-tbody');
    if (!examId) {
        tbody.innerHTML = '<tr><td colspan="8">Pilih penilaian di atas untuk melihat keputusan.</td></tr>';
        return;
    }

    const exam = currentExams.find((x) => x.id === examId);
    const { data: subs, error } = await supabaseClient
        .from('submissions')
        .select('*, students_master(full_name, course_code, course_name, semester)')
        .eq('exam_id', examId)
        .order('submitted_at', { ascending: false });

    if (error) { tbody.innerHTML = '<tr><td colspan="8">Gagal memuatkan markah pelajar.</td></tr>'; return; }

    currentSubmissions = subs || [];
    tbody.innerHTML = '';
    if (!currentSubmissions.length) {
        tbody.innerHTML = '<tr><td colspan="8">Belum ada pelajar menghantar jawapan.</td></tr>';
        return;
    }

    currentSubmissions.forEach((sub) => {
        const maxM = sub.max_marks || exam?.total_marks || sub.total_questions || 1;
        const pct = sub.percentage !== null && sub.percentage !== undefined
            ? Number(sub.percentage)
            : Math.round((sub.score / maxM) * 100);
        const passed = pct >= (exam?.pass_mark || 50);
        const att = sub.attempt_number || 1;

        const tr = document.createElement('tr');

        const tdName = document.createElement('td');
        tdName.innerHTML = `<strong>${escapeHtml(sub.students_master?.full_name || '-')}</strong>`;

        const tdIc = document.createElement('td');
        tdIc.textContent = maskIc(sub.student_ic);

        const tdAtt = document.createElement('td');
        if (sub.allow_repeat) {
            tdAtt.innerHTML = `<span class="status-pill status-warn">Menunggu Ulangan ${att}</span>`;
        } else {
            tdAtt.textContent = att === 1 ? 'Pertama' : `Ulangan ${att - 1}`;
        }

        const tdScore = document.createElement('td');
        tdScore.textContent = `${sub.score} / ${maxM}`;

        const tdPct = document.createElement('td');
        tdPct.style.fontWeight = '700';
        tdPct.textContent = `${pct}%`;

        const tdRes = document.createElement('td');
        tdRes.innerHTML = `<span class="status-pill ${passed ? 'status-active' : 'status-fail'}">${passed ? 'LULUS' : 'GAGAL'}</span>`;

        const tdTime = document.createElement('td');
        tdTime.textContent = new Date(sub.submitted_at).toLocaleString('ms-MY');

        const tdAct = document.createElement('td');
        const btnWrap = document.createElement('div');
        btnWrap.style.display = 'flex';
        btnWrap.style.flexWrap = 'wrap';
        btnWrap.style.gap = '6px';

        const btnSlip = document.createElement('button');
        btnSlip.className = 'btn btn-sm btn-primary';
        btnSlip.textContent = 'Slip Rasmi PS/PVS';
        btnSlip.addEventListener('click', () => openOfficialSlipModal(sub, exam));
        btnWrap.appendChild(btnSlip);

        if (!passed && !sub.allow_repeat && att <= 3) {
            const btnRep = document.createElement('button');
            btnRep.className = 'btn btn-sm btn-outline';
            btnRep.textContent = `Benarkan Ulangan ${att}`;
            btnRep.addEventListener('click', async () => {
                if (!window.confirm(`Benarkan ${sub.students_master?.full_name} menduduki Ulangan ${att}? (Markah lulus ulangan akan dihadkan kepada Minimum Lulus ${exam?.pass_mark || 50}%).`)) return;
                const { error: repErr } = await supabaseClient
                    .from('submissions')
                    .update({ allow_repeat: true })
                    .eq('id', sub.id);
                if (repErr) showAlert('Gagal mengaktifkan ulangan: ' + repErr.message);
                else {
                    showAlert('Kebenaran Ulangan diaktifkan. Pelajar kini boleh menjawab semula di portal pelajar.', 'success');
                    await loadExamSubmissions(examId);
                }
            });
            btnWrap.appendChild(btnRep);
        }

        tdAct.appendChild(btnWrap);
        tr.append(tdName, tdIc, tdAtt, tdScore, tdPct, tdRes, tdTime, tdAct);
        tbody.appendChild(tr);
    });
}

document.getElementById('result-exam-select').addEventListener('change', (e) => {
    loadExamSubmissions(e.target.value);
});

// ============================================================================
// URL LOGO RASMI KBS & ILKBS DARI SUPABASE STORAGE
// ============================================================================
const KBS_LOGO_URL = 'https://zschpplwautgiwdfwkau.supabase.co/storage/v1/object/public/logo/kbs-logo.png';
const ILKBS_LOGO_URL = 'https://zschpplwautgiwdfwkau.supabase.co/storage/v1/object/public/logo/ilkbs_1.png';

// ============================================================================
// JANA SLIP RASMI 100% FORMAT ILKBS + PENJANA PDF PENUH FAIL KULIT KERAS
// ============================================================================
function openOfficialSlipModal(sub, exam) {
    activeSlipContext = { sub, exam };
    document.getElementById('slip-ps-name-input').value = lecturerProfile.full_name || '';

    const group = groups.find((g) => g.id === activeGroupId);
    const maxM = sub.max_marks || exam?.total_marks || sub.total_questions || 1;
    const pct = sub.percentage !== null && sub.percentage !== undefined
        ? Number(sub.percentage)
        : Number(((sub.score / maxM) * 100).toFixed(2));
    const passed = pct >= (exam?.pass_mark || 50);
    const att = Number(sub.attempt_number) || 1;

    const semNum = String(sub.students_master?.semester || exam?.semester || group?.current_semester || '1').replace(/[^0-9]/g, '') || '1';
    const assessmentDateStr = formatDateMY(sub.submitted_at);
    const markingDateStr = formatDateMY(new Date());

    const paperCode = exam?.paper_code || '-';
    const examTitleBM = (exam?.title || 'UJIAN TEORI 1').toUpperCase();
    const examTitleEN = EXAM_TITLE_EN_MAP[examTitleBM] || 'THEORY ASSESSMENT';
    const durationMins = exam?.duration_minutes || 30;
    const progCode = sub.students_master?.course_code || group?.code || '-';

    const rawSubMods = String(exam?.sub_modules || '').trim();
    const subModulesHtml = rawSubMods
        ? rawSubMods.split(/\r?\n/).map((line) => `<div>${escapeHtml(line)}</div>`).join('')
        : '<span style="color:#555;">-</span>';

    // Nama PS (Jika ditaip, cetak kecil di penjuru bawah kiri kotak supaya ruang tengah/kanan kekal kosong untuk Cop Jawatan & Tandatangan)
    const psNameClean = lecturerProfile.full_name || '';

    const studentAns = sub.answers || {};
    let sectionsHtml = '';

    const sectionsList = (Array.isArray(exam?.sections) && exam.sections.length > 0)
        ? exam.sections
        : [{
            id: 'A',
            title: 'Section A - Multiple Choice Question',
            type: 'mcq',
            question_count: exam?.total_questions || sub.total_questions || 0,
            marks_per_question: 1,
            answers: exam?.answer_key || {}
        }];

    sectionsList.forEach((sec) => {
        let secScore = 0;
        const secMax = (Number(sec.question_count) || 0) * (Number(sec.marks_per_question) || 1);
        let cardsHtml = '';

        for (let i = 1; i <= sec.question_count; i++) {
            const rawStudent = studentAns[`${sec.id}_${i}`] ?? (sec.id === 'A' ? studentAns[String(i)] : '') ?? '-';
            const rawKey = (sec.answers && sec.answers[String(i)]) || '-';
            const isRight = String(rawStudent).trim().toUpperCase() === String(rawKey).trim().toUpperCase() && String(rawStudent).trim() !== '-';
            if (isRight) secScore += Number(sec.marks_per_question) || 1;

            cardsHtml += `
                <div class="ans-card ${isRight ? 'ans-correct' : 'ans-wrong'}">
                    <strong>${escapeHtml(sec.id)}${i}:</strong> ${escapeHtml(rawStudent || '-')}
                    <strong style="float:right; color:${isRight ? '#1a7f37' : '#cf222e'};">${isRight ? '✓' : '✗'}</strong><br>
                    <span style="font-size:10.5px;">Skema: <strong>${escapeHtml(rawKey)}</strong> (${isRight ? `+${sec.marks_per_question}m` : '0m'})</span>
                </div>`;
        }

        sectionsHtml += `
            <div class="ans-section-block">
                <div class="ans-section-title">
                    ${escapeHtml(sec.title)} — Markah Bahagian: ${secScore} / ${secMax}
                </div>
                <div class="ans-grid">${cardsHtml}</div>
            </div>`;
    });

    const isUlangNilai = !passed;
    const isMinLulus = passed && att > 1;

    const renderCodeBar = (pageLabel) => `
        <table class="ilkbs-codebar">
            <tr>
                <td style="width:16%; text-align:center;">Code</td>
                <td style="width:62%; text-align:center; font-weight:700;">${escapeHtml(paperCode)}</td>
                <td style="width:22%; text-align:center;">${escapeHtml(pageLabel)}</td>
            </tr>
        </table>
    `;

    const renderFooter = () => `
        <div class="ilkbs-doc-footer">
            <div><strong>Cawangan Teknikal &amp; Kualiti Latihan</strong></div>
            <div>Version 3.1 (2022)</div>
        </div>
    `;

    const container = document.getElementById('official-print-content');
    container.innerHTML = `
        <!-- HALAMAN 1: MUKA HADAPAN RASMI BERLOGO KBS & ILKBS -->
        <div class="ilkbs-page">
            ${renderCodeBar('Muka Hadapan')}

            <table class="ilkbs-logo-header">
                <tr>
                    <td style="width:20%; text-align:left;">
                        <img src="${KBS_LOGO_URL}" alt="Logo KBS" class="ilkbs-logo-img" crossorigin="anonymous" onerror="this.style.display='none'">
                    </td>
                    <td style="width:60%; text-align:center;">
                        <div style="font-size:11px; font-weight:700;">KEMENTERIAN BELIA DAN SUKAN</div>
                        <div style="font-size:14px; font-weight:700; margin-top:2px;">INSTITUSI LATIHAN KEMAHIRAN BELIA DAN SUKAN</div>
                        <div style="font-size:16px; font-weight:700; margin-top:8px;">${escapeHtml(examTitleBM)}</div>
                        <div style="font-size:12.5px; font-style:italic; font-weight:700;">(${escapeHtml(examTitleEN)})</div>
                    </td>
                    <td style="width:20%; text-align:right;">
                        <img src="${ILKBS_LOGO_URL}" alt="Logo ILKBS" class="ilkbs-logo-img" crossorigin="anonymous" onerror="this.style.display='none'">
                    </td>
                </tr>
            </table>

            <table class="ilkbs-box-table">
                <tr>
                    <td style="width:28%;">
                        <span class="lbl-bm">KOD DAN NAMA SUBJEK /</span>
                        <span class="lbl-en">SUBJECT'S CODE AND NAME</span>
                    </td>
                    <td style="width:16%; text-align:center;" class="val-strong">${escapeHtml(exam?.subject_code || '-')}</td>
                    <td style="width:34%;" class="val-strong">${escapeHtml(exam?.subject_name || exam?.course_name || '-')}</td>
                    <td style="width:14%; text-align:center;"><span class="lbl-bm">TAHAP / LEVEL</span></td>
                    <td style="width:8%; text-align:center;" class="val-strong">${escapeHtml(exam?.level || '1')}</td>
                </tr>
                <tr>
                    <td>
                        <span class="lbl-bm">NOMBOR DAN TAJUK MODUL /</span>
                        <span class="lbl-en">MODULE TITLE AND NUMBER</span>
                    </td>
                    <td colspan="2" class="val-strong">${escapeHtml(exam?.module_title || '-')}</td>
                    <td style="text-align:center;"><span class="lbl-bm">SEMESTER</span></td>
                    <td style="text-align:center;" class="val-strong">${escapeHtml(semNum)}</td>
                </tr>
                <tr>
                    <td>
                        <span class="lbl-bm">NOMBOR DAN NAMA SUB MODUL /</span>
                        <span class="lbl-en">SUB MODULE NUMBER AND NAME</span>
                    </td>
                    <td colspan="4" class="val-strong" style="line-height:1.5;">${subModulesHtml}</td>
                </tr>
                <tr>
                    <td>
                        <span class="lbl-bm">NAMA CALON /</span>
                        <span class="lbl-en">CANDIDATE'S NAME</span>
                    </td>
                    <td colspan="4" class="val-strong">${escapeHtml(sub.students_master?.full_name || '-')}</td>
                </tr>
                <tr>
                    <td>
                        <span class="lbl-bm">NO. KAD PENGENALAN /</span>
                        <span class="lbl-en">IC NUMBER</span>
                    </td>
                    <td colspan="2" class="val-strong">${escapeHtml(sub.student_ic)}</td>
                    <td style="text-align:center;">
                        <span class="lbl-bm">TEMPOH /</span>
                        <span class="lbl-en">DURATION:</span>
                    </td>
                    <td style="text-align:center;" class="val-strong">${escapeHtml(durationMins)} MINIT</td>
                </tr>
                <tr>
                    <td>
                        <span class="lbl-bm">KOD PROGRAM /</span>
                        <span class="lbl-en">PROGRAMME CODE</span>
                    </td>
                    <td colspan="2" class="val-strong">${escapeHtml(progCode)}</td>
                    <td style="text-align:center;">
                        <span class="lbl-bm">MARKAH /</span>
                        <span class="lbl-en">SCORE:</span>
                    </td>
                    <td style="text-align:center; font-size:14px;" class="val-strong">${pct} %</td>
                </tr>
                <tr>
                    <td>
                        <span class="lbl-bm">* PENILAIAN /</span>
                        <span class="lbl-en">ASSESSMENT</span>
                    </td>
                    <td style="text-align:center;">
                        <span class="opt-circle ${att === 1 ? 'is-circled' : ''}">KALI<br>PERTAMA</span>
                    </td>
                    <td colspan="3">
                        <div style="display:flex; align-items:center; justify-content:space-around; flex-wrap:wrap; gap:6px;">
                            <div><span class="lbl-bm">ULANGAN / REPEAT</span></div>
                            <div>
                                <span class="num-circle ${att === 2 ? 'is-circled' : ''}">1</span>
                                <span class="num-circle ${att === 3 ? 'is-circled' : ''}">2</span>
                                <span class="num-circle ${att >= 4 ? 'is-circled' : ''}">3</span>
                            </div>
                        </div>
                    </td>
                </tr>
                <tr>
                    <td>
                        <span class="lbl-bm">TARIKH PENILAIAN /</span>
                        <span class="lbl-en">ASSESSMENT DATE</span>
                    </td>
                    <td colspan="4" class="val-strong">${escapeHtml(assessmentDateStr)}</td>
                </tr>
                <tr>
                    <td>
                        <span class="lbl-bm">* KEPUTUSAN /</span>
                        <span class="lbl-en">RESULT</span>
                    </td>
                    <td colspan="2" style="text-align:center;">
                        <span class="opt-circle ${passed ? 'is-circled' : ''}">LULUS / PASSED</span>
                    </td>
                    <td colspan="2" style="text-align:center;">
                        <span class="opt-circle ${!passed ? 'is-circled' : ''}">GAGAL / FAILED</span>
                    </td>
                </tr>
            </table>

            <div class="ilkbs-footnote">Bulatkan pada yang bertanda (*)</div>
            ${renderFooter()}
        </div>

        <!-- HALAMAN 2: LEMBARAN JAWAPAN CALON & RUANG STAMPING PS / PVS -->
        <div class="ilkbs-page">
            ${renderCodeBar('Pengesahan PS & PVS')}

            <div style="font-weight:700; font-size:12px; margin-bottom:6px; text-transform:uppercase;">
                LEMBARAN JAWAPAN BERSEMAK CALON (${escapeHtml(sub.students_master?.full_name || sub.student_ic)} — Markah Mentah: ${sub.score} / ${maxM})
            </div>

            ${sectionsHtml}

            <!-- JADUAL RASMI PENGESAHAN PS & PVS (RUANG LUAS UNTUK COP JAWATAN & TANDATANGAN HIDUP) -->
            <table class="ilkbs-box-table" style="margin-top:10px;">
                <tr>
                    <td style="width:36%;">
                        <span class="lbl-bm">MARKAH KESELURUHAN /</span>
                        <span class="lbl-en">TOTAL MARK</span>
                    </td>
                    <td colspan="2" style="text-align:center; font-size:16px; font-weight:700;">
                        <span style="display:inline-block; min-width:120px; border-bottom:1.5px solid #000; padding-bottom:2px;">${pct}</span> %
                    </td>
                </tr>
                <tr>
                    <td><span class="lbl-bm">* KEPUTUSAN / RESULT</span></td>
                    <td style="width:32%; text-align:center;">
                        <span class="opt-circle ${passed ? 'is-circled' : ''}">LULUS</span>
                    </td>
                    <td style="width:32%; text-align:center;">
                        <span class="opt-circle ${!passed ? 'is-circled' : ''}">GAGAL</span>
                    </td>
                </tr>
                <tr>
                    <td style="vertical-align:top; padding-top:10px !important;">
                        <span class="lbl-bm" style="text-decoration:underline; margin-bottom:12px;">PENGAJAR SUBJEK (PS) :</span>
                        <span class="lbl-bm">NAMA DAN TANDATANGAN /</span>
                        <span class="lbl-en">NAME AND SIGNATURE</span>
                    </td>
                    <td colspan="2" class="stamp-box-cell">
                        <!-- Ruang kosong luas 125px khusus untuk Cop Rasmi Jawatan PS & Tandatangan Hidup -->
                        ${psNameClean ? `<div style="font-size:10.5px; color:#222;">Disemak oleh: <strong>${escapeHtml(psNameClean)}</strong></div>` : '&nbsp;'}
                    </td>
                </tr>
                <tr>
                    <td>
                        <span class="lbl-bm">TARIKH SEMAKAN /</span>
                        <span class="lbl-en">MARKING DATE</span>
                    </td>
                    <td colspan="2" class="val-strong">${escapeHtml(markingDateStr)}</td>
                </tr>
                <tr>
                    <td><span class="lbl-bm">* ULASAN PS / PS's COMMENT</span></td>
                    <td colspan="2" style="text-align:center;">
                        <span class="opt-circle ${isUlangNilai ? 'is-circled' : ''}">ULANG NILAI</span>
                        <span style="font-weight:700; margin:0 6px;">/</span>
                        <span class="opt-circle ${isMinLulus ? 'is-circled' : ''}">MINIMUM LULUS</span>
                    </td>
                </tr>
                <tr>
                    <td style="vertical-align:top; padding-top:10px !important;">
                        <span class="lbl-bm" style="text-decoration:underline; margin-bottom:12px;">PEGAWAI VERIFIKASI SUBJEK (PVS) :</span>
                        <span class="lbl-bm">NAMA DAN TANDATANGAN /</span>
                        <span class="lbl-en">NAME AND SIGNATURE</span>
                    </td>
                    <td colspan="2" class="stamp-box-cell">
                        <!-- Ruang kosong luas 125px khusus untuk Cop Rasmi Jawatan PVS & Tandatangan Hidup -->
                        &nbsp;
                    </td>
                </tr>
                <tr>
                    <td>
                        <span class="lbl-bm">TARIKH PENGESAHAN /</span>
                        <span class="lbl-en">VALIDATION DATE</span>
                    </td>
                    <td colspan="2">&nbsp;</td>
                </tr>
            </table>

            <div class="ilkbs-footnote">Bulatkan pada yang bertanda (*)</div>
            ${renderFooter()}
        </div>
    `;

    document.getElementById('paper-modal').classList.remove('hidden');
}

// ============================================================================
// JANA PDF PENUH FAIL KULIT KERAS (KERTAS SOALAN ASAL 8 M/S + LEMBARAN JAWAPAN + MUKA DEPAN & PS/PVS)
// ============================================================================
async function downloadFullPortfolioPdf() {
    if (!activeSlipContext || typeof PDFLib === 'undefined') {
        showAlert('Pustaka PDF belum sedia. Sila refresh halaman.');
        return;
    }

    const { sub, exam } = activeSlipContext;
    const btn = document.getElementById('btn-download-full-pdf');
    const origText = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Menjana PDF Penuh...';

    try {
        // 1. Muat turun PDF kertas soalan asal dari Supabase Storage
        const { data: sUrl, error: sErr } = await supabaseClient.storage
            .from('exam-papers')
            .createSignedUrl(exam.pdf_path, 600);
        if (sErr || !sUrl?.signedUrl) throw new Error('Gagal mendapatkan fail PDF kertas soalan asal.');

        const pdfBytes = await fetch(sUrl.signedUrl).then((r) => r.arrayBuffer());
        const { PDFDocument, StandardFonts, rgb } = PDFLib;

        const srcDoc = await PDFDocument.load(pdfBytes);
        const outDoc = await PDFDocument.create();
        const fontBold = await outDoc.embedFont(StandardFonts.HelveticaBold);
        const fontReg = await outDoc.embedFont(StandardFonts.Helvetica);

        // Cuba muat turun kedua-dua logo untuk dipaparkan pada halaman Lembaran Jawapan
        let kbsImg = null;
        let ilkbsImg = null;
        try {
            const kbsBuf = await fetch(KBS_LOGO_URL).then((r) => (r.ok ? r.arrayBuffer() : null));
            if (kbsBuf) kbsImg = await outDoc.embedPng(kbsBuf);
        } catch (_) {}
        try {
            const ilkbsBuf = await fetch(ILKBS_LOGO_URL).then((r) => (r.ok ? r.arrayBuffer() : null));
            if (ilkbsBuf) ilkbsImg = await outDoc.embedPng(ilkbsBuf);
        } catch (_) {}

        const group = groups.find((g) => g.id === activeGroupId);
        const maxM = sub.max_marks || exam?.total_marks || sub.total_questions || 1;
        const pct = sub.percentage !== null && sub.percentage !== undefined
            ? Number(sub.percentage)
            : Number(((sub.score / maxM) * 100).toFixed(2));
        const passed = pct >= (exam?.pass_mark || 50);
        const att = Number(sub.attempt_number) || 1;
        const candidateName = (sub.students_master?.full_name || '-').toUpperCase();
        const progCode = (sub.students_master?.course_code || group?.code || '-').toUpperCase();
        const assessmentDateStr = formatDateMY(sub.submitted_at);
        const markingDateStr = formatDateMY(new Date());

        const totalSrcPages = srcDoc.getPageCount();
        const copiedPages = await outDoc.copyPages(srcDoc, srcDoc.getPageIndices());

        // 2. Masukkan Halaman 1 hingga Halaman Kedua Terakhir (Kertas Soalan Asal)
        //    Pada Halaman 1 (Muka Hadapan Asal PDF), kita tulis Nama Calon, No KP, Kod Program, Markah %, Tarikh & Keputusan!
        for (let idx = 0; idx < totalSrcPages - 1; idx++) {
            const p = copiedPages[idx];
            outDoc.addPage(p);

            if (idx === 0) {
                const { width, height } = p.getSize();
                // Koordinat standard Muka Hadapan Borang Ujian Teori ILKBS v3.1 (A4: 595 x 842 pt)
                const sx = width / 595.28;
                const sy = height / 841.89;
                const blueInk = rgb(0.04, 0.22, 0.62);
                const redPen = rgb(0.8, 0.08, 0.08);

                p.drawText(candidateName, { x: 195 * sx, y: 378 * sy, size: 10.5, font: fontBold, color: blueInk });
                p.drawText(String(sub.student_ic), { x: 195 * sx, y: 335 * sy, size: 11, font: fontBold, color: blueInk });
                p.drawText(progCode, { x: 195 * sx, y: 292 * sy, size: 11, font: fontBold, color: blueInk });
                p.drawText(`${pct}%`, { x: 488 * sx, y: 292 * sy, size: 12, font: fontBold, color: redPen });
                p.drawText(assessmentDateStr, { x: 195 * sx, y: 198 * sy, size: 10.5, font: fontBold, color: blueInk });

                // Bulatkan KALI PERTAMA / ULANGAN & LULUS / GAGAL pada Muka Hadapan
                const attX = att === 1 ? 235 : (att === 2 ? 452 : (att === 3 ? 488 : 522));
                p.drawEllipse({ x: attX * sx, y: 245 * sy, xScale: (att === 1 ? 38 : 13) * sx, yScale: 16 * sy, borderColor: redPen, borderWidth: 1.8 });

                const resX = passed ? 265 : 460;
                p.drawEllipse({ x: resX * sx, y: 152 * sy, xScale: 52 * sx, yScale: 16 * sy, borderColor: redPen, borderWidth: 2 });
            }
        }

        // 3. Selitkan Halaman Khas: LEMBARAN JAWAPAN DIGITAL CALON BERSEMAK (sebelum Muka Surat Pengesahan PS/PVS)
        const ansPage = outDoc.addPage([595.28, 841.89]);
        let curY = 790;

        if (kbsImg) ansPage.drawImage(kbsImg, { x: 42, y: curY - 24, width: 42, height: 42 });
        if (ilkbsImg) ansPage.drawImage(ilkbsImg, { x: 510, y: curY - 24, width: 42, height: 42 });

        ansPage.drawText('LAMPIRAN REKOD JAWAPAN DIGITAL CALON (SEMAKAN SISTEM)', { x: 105, y: curY, size: 11.5, font: fontBold });
        curY -= 16;
        ansPage.drawText(`Kod Kertas: ${exam?.paper_code || '-'}   |   Tarikh Penilaian: ${assessmentDateStr}`, { x: 145, y: curY, size: 9.5, font: fontReg });
        curY -= 26;

        ansPage.drawRectangle({ x: 40, y: curY - 34, width: 515, height: 42, borderColor: rgb(0, 0, 0), borderWidth: 1 });
        ansPage.drawText(`NAMA CALON: ${candidateName}`, { x: 48, y: curY - 10, size: 9.5, font: fontBold });
        ansPage.drawText(`NO. KP: ${sub.student_ic}   |   PROGRAM: ${progCode}   |   MARKAH: ${sub.score}/${maxM} (${pct}%) — ${passed ? 'LULUS' : 'GAGAL'}`, {
            x: 48, y: curY - 25, size: 9.5, font: fontBold, color: passed ? rgb(0.08, 0.48, 0.18) : rgb(0.8, 0.08, 0.08)
        });
        curY -= 54;

        const sectionsList = (Array.isArray(exam?.sections) && exam.sections.length > 0)
            ? exam.sections
            : [{ id: 'A', title: 'Section A - Multiple Choice', question_count: exam?.total_questions || 0, marks_per_question: 1, answers: exam?.answer_key || {} }];

        const studentAns = sub.answers || {};
        sectionsList.forEach((sec) => {
            if (curY < 110) return;
            let secEarned = 0;
            const secMax = (Number(sec.question_count) || 0) * (Number(sec.marks_per_question) || 1);
            for (let i = 1; i <= sec.question_count; i++) {
                const sA = String(studentAns[`${sec.id}_${i}`] ?? (sec.id === 'A' ? studentAns[String(i)] : '') ?? '').trim().toUpperCase();
                const kA = String((sec.answers && sec.answers[String(i)]) || '').trim().toUpperCase();
                if (sA && sA === kA) secEarned += Number(sec.marks_per_question) || 1;
            }

            ansPage.drawRectangle({ x: 40, y: curY - 14, width: 515, height: 18, color: rgb(0.94, 0.95, 0.97), borderColor: rgb(0, 0, 0), borderWidth: 0.8 });
            ansPage.drawText(`${sec.title}  (Markah: ${secEarned} / ${secMax})`, { x: 46, y: curY - 9, size: 9.5, font: fontBold });
            curY -= 30;

            const cols = 3;
            const colW = 171;
            for (let i = 1; i <= sec.question_count; i++) {
                const colIdx = (i - 1) % cols;
                const xPos = 42 + colIdx * colW;
                const rawS = String(studentAns[`${sec.id}_${i}`] ?? (sec.id === 'A' ? studentAns[String(i)] : '-') ?? '-');
                const rawK = String((sec.answers && sec.answers[String(i)]) || '-');
                const right = rawS.trim().toUpperCase() === rawK.trim().toUpperCase() && rawS.trim() !== '-';

                const lineTxt = `${sec.id}${i}: ${rawS.slice(0, 14)} [Skema: ${rawK.slice(0, 10)}] ${right ? '(BETUL)' : '(SALAH)'}`;
                ansPage.drawText(lineTxt, {
                    x: xPos,
                    y: curY,
                    size: 8,
                    font: right ? fontBold : fontReg,
                    color: right ? rgb(0.08, 0.48, 0.18) : rgb(0.78, 0.1, 0.1)
                });

                if (colIdx === cols - 1 || i === sec.question_count) {
                    curY -= 14;
                }
            }
            curY -= 10;
        });

        // 4. Masukkan Halaman Terakhir Asal (Muka Surat 8: Jadual Pengesahan PS & PVS)
        if (totalSrcPages >= 2) {
            const lastP = copiedPages[totalSrcPages - 1];
            outDoc.addPage(lastP);

            const { width, height } = lastP.getSize();
            const sx = width / 595.28;
            const sy = height / 841.89;
            const redPen = rgb(0.8, 0.08, 0.08);
            const blueInk = rgb(0.04, 0.22, 0.62);

            // Tulis Markah Keseluruhan %, Bulatkan LULUS/GAGAL & Tarikh Semakan pada Muka Surat Akhir
            // Ruang Kotak PS & PVS dibiarkan BERSIH untuk Stamping Cop Jawatan & Tandatangan Hidup!
            lastP.drawText(`${pct}`, { x: 355 * sx, y: 702 * sy, size: 15, font: fontBold, color: redPen });

            const resLastX = passed ? 312 : 478;
            lastP.drawEllipse({ x: resLastX * sx, y: 646 * sy, xScale: 42 * sx, yScale: 14 * sy, borderColor: redPen, borderWidth: 2 });

            if (lecturerProfile.full_name) {
                lastP.drawText(lecturerProfile.full_name, { x: 240 * sx, y: 512 * sy, size: 8.5, font: fontReg, color: blueInk });
            }
            lastP.drawText(markingDateStr, { x: 240 * sx, y: 472 * sy, size: 10.5, font: fontBold, color: blueInk });

            if (!passed) {
                lastP.drawEllipse({ x: 332 * sx, y: 432 * sy, xScale: 48 * sx, yScale: 13 * sy, borderColor: redPen, borderWidth: 1.8 });
            } else if (att > 1) {
                lastP.drawEllipse({ x: 448 * sx, y: 432 * sy, xScale: 56 * sx, yScale: 13 * sy, borderColor: redPen, borderWidth: 1.8 });
            }
        }

        // 5. Muat turun fail PDF siap gabung untuk dicetak & difailkan dalam Fail Kulit Keras Pelajar
        const finalBytes = await outDoc.save();
        const blob = new Blob([finalBytes], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        const cleanCode = (exam?.subject_code || 'SUBJEK').replace(/[^A-Z0-9]/gi, '');
        a.href = url;
        a.download = `Bukti_Penilaian_${cleanCode}_${sub.student_ic}_${candidateName.replace(/\s+/g, '_')}.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch (err) {
        showAlert('Gagal menjana PDF penuh: ' + (err.message || err));
    } finally {
        btn.disabled = false;
        btn.textContent = origText;
    }
}

document.getElementById('btn-download-full-pdf').addEventListener('click', downloadFullPortfolioPdf);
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
        btn.className = 'btn btn-sm btn-danger-outline'; btn.textContent = 'Padam';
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
        btn.className = 'btn btn-sm btn-danger-outline'; btn.textContent = 'Padam';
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

            const headers = raw[hIdx].map((h) => String(h || '').trim().toLowerCase());
            const codeIdx = headers.indexOf('kod kursus') !== -1 ? headers.indexOf('kod kursus') : headers.indexOf('code');
            const nameIdx = headers.indexOf('nama kursus') !== -1 ? headers.indexOf('nama kursus') : headers.indexOf('name');

            const map = new Map();
            raw.slice(hIdx + 1).forEach((r) => {
                const code = String(r[codeIdx] || '').trim().toUpperCase();
                const name = String(r[nameIdx] || '').trim().toUpperCase();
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
    const { data, error } = await supabaseClient.from('profiles').select('id, email, full_name, role').order('email', { ascending: true });
    if (error) { tbody.innerHTML = '<tr><td colspan="3">Gagal memuatkan senarai pengguna.</td></tr>'; return; }

    tbody.innerHTML = '';
    (data || []).forEach((u) => {
        const tr = document.createElement('tr');
        const tdEmail = document.createElement('td'); tdEmail.textContent = u.email;
        const tdName = document.createElement('td'); tdName.textContent = u.full_name || '-';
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
        tr.append(tdEmail, tdName, tdRole);
        tbody.appendChild(tr);
    });
}

document.addEventListener('DOMContentLoaded', initLecturer);
