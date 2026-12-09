// js/lecturer.js (v10 - Soalan Digital Word/AI + Semakan 2-Peringkat PS & PVS + Kertas ILKBS v3.1)
const KBS_LOGO_URL = 'https://zschpplwautgiwdfwkau.supabase.co/storage/v1/object/public/logo/kbs-logo.png';
const ILKBS_LOGO_URL = 'https://zschpplwautgiwdfwkau.supabase.co/storage/v1/object/public/logo/ilkbs_1.png';

const SEMESTERS = ['Sem 1', 'Sem 2', 'Sem 3', 'Sem 4', 'Sem 5', 'Sem 6'];
const EXAM_TITLE_EN_MAP = {
    'UJIAN TEORI 1': 'THEORY TEST 1',
    'UJIAN TEORI 2': 'THEORY TEST 2',
    'KUIZ 1': 'QUIZ 1',
    'KUIZ 2': 'QUIZ 2',
    'TUGASAN': 'ASSIGNMENT',
    'OTHER ASSESSMENT (OA)': 'OTHER ASSESSMENT',
    'PEPERIKSAAN AKHIR TEORI': 'FINAL THEORY EXAMINATION'
};

const authGuard = document.getElementById('auth-guard');
const lecturerApp = document.getElementById('lecturer-app');
const globalAlert = document.getElementById('global-alert');

let currentUserId = null;
let userRole = 'lecturer'; // 'lecturer' (PS), 'pvs' (PVS), 'admin'
let staffProfile = { email: '', full_name: '', job_title: 'PENGAJAR SUBJEK', signature_url: '' };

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

// State Pembina Soalan Digital
let editingExamId = null;
let draftQuestions = [];

// State Meja Semakan PS / PVS
let activeGradingSub = null;
let activeGradingExam = null;
let activeGradingAnswers = [];

// State Kanvas Tandatangan
let sigCanvasHasNewStroke = false;
let sigCanvasBound = false;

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
    if (!dateInput) return '';
    const d = new Date(dateInput);
    return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
}

function randomPin() {
    return String(Math.floor(1000 + Math.random() * 9000));
}

// Mampat & muat naik gambar rajah soalan ke bucket 'evidens-sas'
async function compressAndUploadQuestionImage(file) {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 1200 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * scale);
    c.height = Math.round(bmp.height * scale);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(bmp, 0, 0, c.width, c.height);

    const blob = await new Promise((res) => c.toBlob(res, 'image/jpeg', 0.78));
    const path = `rajah_soalan/${Date.now()}_${Math.random().toString(36).slice(2, 7)}.jpg`;
    const { error } = await supabaseClient.storage.from('evidens-sas').upload(path, blob, { contentType: 'image/jpeg' });
    if (error) throw new Error(error.message);
    return supabaseClient.storage.from('evidens-sas').getPublicUrl(path).data.publicUrl;
}

// ============================================================================
// INIT & PROFIL TANDATANGAN DIGITAL PS / PVS
// ============================================================================
async function initLecturer() {
    const { data: { session } } = await supabaseClient.auth.getSession();
    if (!session) { window.location.replace('index.html'); return; }

    currentUserId = session.user.id;
    const { data: profile, error } = await supabaseClient
        .from('profiles')
        .select('role, email, full_name, job_title, signature_url')
        .eq('id', session.user.id)
        .single();

    if (error || !profile || !['lecturer', 'pvs', 'admin'].includes(profile.role)) {
        window.location.replace('index.html');
        return;
    }

    userRole = profile.role;
    const defaultJob = userRole === 'pvs' ? 'PEGAWAI VERIFIKASI SUBJEK (PVS)' : 'PENGAJAR SUBJEK (PS)';
    const metaName = (session.user.user_metadata?.full_name || session.user.user_metadata?.name || '').toUpperCase();

    staffProfile = {
        email: profile.email || session.user.email || '',
        full_name: (profile.full_name || metaName || '').toUpperCase(),
        job_title: (profile.job_title || defaultJob).toUpperCase(),
        signature_url: profile.signature_url || ''
    };

    updateHeaderBar();

    const roleBadge = document.getElementById('role-badge');
    if (userRole === 'admin') {
        roleBadge.textContent = 'Admin / CPKK';
        roleBadge.classList.add('admin-pill');
        document.getElementById('tab-btn-admin').classList.remove('hidden');
    } else if (userRole === 'pvs') {
        roleBadge.textContent = 'PVS (Verifikasi)';
        roleBadge.classList.add('pvs-pill');
    } else {
        roleBadge.textContent = 'PS (Pengajar Subjek)';
    }

    authGuard.classList.add('hidden');
    lecturerApp.classList.remove('hidden');

    await loadMasterData();
    await loadGroups();
    if (userRole === 'admin') {
        await loadAdminUsers();
        await checkGeminiKeyStatus();
    }
}

function updateHeaderBar() {
    document.getElementById('lecturer-display-name').textContent = staffProfile.full_name || '';
    document.getElementById('lecturer-email').textContent = `(${staffProfile.email})`;
}

// Kanvas Tandatangan PS / PVS
function bindSignatureCanvas() {
    if (sigCanvasBound) return;
    sigCanvasBound = true;
    const c = document.getElementById('sig-canvas');
    const ctx = c.getContext('2d');
    let drawing = false;

    const getPos = (e) => {
        const r = c.getBoundingClientRect();
        const cx = e.touches ? e.touches[0].clientX : e.clientX;
        const cy = e.touches ? e.touches[0].clientY : e.clientY;
        return { x: (cx - r.left) * (c.width / r.width), y: (cy - r.top) * (c.height / r.height) };
    };

    const start = (e) => {
        e.preventDefault();
        drawing = true;
        sigCanvasHasNewStroke = true;
        ctx.strokeStyle = '#1e3a8a';
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        const p = getPos(e);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
    };
    const move = (e) => {
        if (!drawing) return;
        e.preventDefault();
        const p = getPos(e);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
    };
    const end = () => { drawing = false; };

    c.addEventListener('mousedown', start);
    c.addEventListener('mousemove', move);
    window.addEventListener('mouseup', end);
    c.addEventListener('touchstart', start, { passive: false });
    c.addEventListener('touchmove', move, { passive: false });
    window.addEventListener('touchend', end);
}

function clearSigCanvas() {
    const c = document.getElementById('sig-canvas');
    c.getContext('2d').clearRect(0, 0, c.width, c.height);
    sigCanvasHasNewStroke = false;
}

document.getElementById('btn-open-sig-modal').addEventListener('click', () => {
    document.getElementById('prof-full-name').value = staffProfile.full_name || '';
    document.getElementById('prof-job-title').value = staffProfile.job_title || '';
    if (staffProfile.signature_url) {
        document.getElementById('existing-sig-img').src = staffProfile.signature_url;
        document.getElementById('existing-sig-box').classList.remove('hidden');
    } else {
        document.getElementById('existing-sig-box').classList.add('hidden');
    }
    clearSigCanvas();
    bindSignatureCanvas();
    document.getElementById('sig-modal').classList.remove('hidden');
});

document.getElementById('btn-close-sig-modal').addEventListener('click', () => document.getElementById('sig-modal').classList.add('hidden'));
document.getElementById('btn-clear-sig').addEventListener('click', clearSigCanvas);

document.getElementById('btn-save-sig-profile').addEventListener('click', async () => {
    const fullName = document.getElementById('prof-full-name').value.trim().toUpperCase();
    const jobTitle = document.getElementById('prof-job-title').value.trim().toUpperCase();
    if (!fullName) { window.alert('Sila masukkan Nama Penuh Rasmi anda.'); return; }

    let sigUrl = staffProfile.signature_url || '';
    if (sigCanvasHasNewStroke) {
        sigUrl = document.getElementById('sig-canvas').toDataURL('image/png');
    }
    if (!sigUrl) { window.alert('Sila lukis Tandatangan Digital anda di dalam kotak kanvas.'); return; }

    const { error } = await supabaseClient
        .from('profiles')
        .update({ full_name: fullName, job_title: jobTitle, signature_url: sigUrl })
        .eq('id', currentUserId);

    if (error) { showAlert('Gagal menyimpan profil & tandatangan: ' + error.message); return; }

    staffProfile.full_name = fullName;
    staffProfile.job_title = jobTitle;
    staffProfile.signature_url = sigUrl;
    updateHeaderBar();
    document.getElementById('sig-modal').classList.add('hidden');
    showAlert('Profil, Cop Jawatan & Tandatangan Digital berjaya disimpan!', 'success');
});

// Sidebar & Tab Navigasi
document.getElementById('btn-toggle-sidebar-close').addEventListener('click', () => {
    document.getElementById('sidebar-groups').classList.add('collapsed');
    document.getElementById('btn-toggle-sidebar-open').style.display = 'block';
});
document.getElementById('btn-toggle-sidebar-open').addEventListener('click', () => {
    document.getElementById('sidebar-groups').classList.remove('collapsed');
    document.getElementById('btn-toggle-sidebar-open').style.display = 'none';
});
document.getElementById('btn-logout').addEventListener('click', async () => {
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
// 1. KUMPULAN & IMPORT SENARAI PELAJAR EXCEL
// ============================================================================
async function importStudentsFromFile(file, group) {
    try {
        const buffer = await file.arrayBuffer();
        const workbook = XLSX.read(new Uint8Array(buffer), { type: 'array' });
        const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
        const rawRows = XLSX.utils.sheet_to_json(firstSheet, { header: 1, defval: '' });

        const headerRowIndex = rawRows.findIndex((row) =>
            row.some((cell) => ['no. kad pengenalan', 'ic_number'].includes(String(cell).trim().toLowerCase()))
        );
        if (headerRowIndex === -1) return { ok: false, message: 'Tajuk lajur "No. Kad Pengenalan" tidak ditemui.' };

        const headers = rawRows[headerRowIndex].map((h) => String(h || '').trim().toLowerCase());
        const dataRows = rawRows.slice(headerRowIndex + 1);
        const getVal = (row, keys) => {
            for (const k of keys) {
                const idx = headers.indexOf(k);
                if (idx !== -1 && row[idx] !== undefined && String(row[idx]).trim() !== '') return String(row[idx]).trim();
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
        if (!formatted.length) return { ok: false, message: 'Tiada rekod pelajar sah ditemui dalam fail Excel.' };
        const { error } = await supabaseClient.from('students_master').upsert(formatted, { onConflict: 'ic_number' });
        if (error) return { ok: false, message: error.message };
        return { ok: true, count: formatted.length };
    } catch (_) {
        return { ok: false, message: 'Gagal membaca fail Excel/CSV.' };
    }
}

async function loadMasterData() {
    const [sessRes, courseRes] = await Promise.all([
        supabaseClient.from('ref_sessions').select('*').order('session_code', { ascending: false }),
        supabaseClient.from('ref_courses').select('*').order('code', { ascending: true })
    ]);
    refSessions = sessRes.data || [];
    refCourses = courseRes.data || [];

    const gs = document.getElementById('group-session-select');
    gs.innerHTML = '<option value="">-- Pilih Sesi --</option>';
    refSessions.forEach((s) => { const o = document.createElement('option'); o.value = s.session_code; o.textContent = s.session_code; gs.appendChild(o); });

    const gc = document.getElementById('group-course-select');
    gc.innerHTML = '<option value="">-- Pilih Kursus --</option>';
    refCourses.forEach((c) => { const o = document.createElement('option'); o.value = c.code; o.dataset.name = c.name; o.textContent = `${c.code} — ${c.name}`; gc.appendChild(o); });

    if (userRole === 'admin') renderAdminMasterTables();
}

document.getElementById('btn-create-group').addEventListener('click', () => document.getElementById('group-modal').classList.remove('hidden'));
document.getElementById('btn-close-group-modal').addEventListener('click', () => document.getElementById('group-modal').classList.add('hidden'));

document.getElementById('create-group-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const gs = document.getElementById('group-session-select');
    const gc = document.getElementById('group-course-select');
    const semVal = document.getElementById('group-sem-select').value || 'Sem 1';
    const courseName = gc.options[gc.selectedIndex]?.dataset?.name || '';
    const excelFile = document.getElementById('group-excel-file').files[0];

    const btn = document.getElementById('btn-submit-group');
    btn.disabled = true; btn.textContent = 'Menyimpan...';
    try {
        const { data: newGroup, error } = await supabaseClient
            .from('groups')
            .insert({ code: gc.value, session: gs.value, course_name: courseName, current_semester: semVal, status: 'active', created_by: currentUserId })
            .select().single();
        if (error) { showAlert('Gagal mencipta kumpulan: ' + error.message); return; }

        let msg = `Kumpulan ${newGroup.code} • ${newGroup.session} berjaya dicipta!`;
        if (excelFile) {
            const res = await importStudentsFromFile(excelFile, newGroup);
            if (res.ok) msg = `Kumpulan dicipta bersama ${res.count} rekod pelajar!`;
        }
        document.getElementById('group-modal').classList.add('hidden');
        document.getElementById('create-group-form').reset();
        showAlert(msg, 'success');
        activeGroupId = newGroup.id;
        await loadGroups();
    } finally {
        btn.disabled = false; btn.textContent = 'Cipta Kumpulan';
    }
});

document.getElementById('cb-show-archived').addEventListener('change', () => renderGroupList());

async function loadGroups() {
    const { data } = await supabaseClient.from('groups').select('*').order('session', { ascending: false });
    groups = data || [];
    renderGroupList();
    const visible = getVisibleGroups();
    if (activeGroupId && groups.some((g) => g.id === activeGroupId)) await selectGroup(activeGroupId);
    else if (visible.length > 0) await selectGroup(visible[0].id);
}

function getVisibleGroups() {
    return document.getElementById('cb-show-archived').checked ? groups : groups.filter((g) => (g.status || 'active') === 'active');
}

function renderGroupList() {
    const box = document.getElementById('group-list');
    box.innerHTML = '';
    const list = getVisibleGroups();
    if (!list.length) {
        box.innerHTML = '<div style="color:var(--gh-muted);font-size:12px;padding:8px;">Tiada kumpulan aktif.</div>';
        return;
    }
    list.forEach((g) => {
        const isArch = g.status === 'archived';
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `group-item ${g.id === activeGroupId ? 'active' : ''}`;
        btn.innerHTML = `
            <div class="group-code">
                <span>${escapeHtml(g.code)} • ${escapeHtml(g.session)}</span>
                <span class="sem-pill ${isArch ? 'archived' : ''}">${isArch ? 'Arkib' : escapeHtml(g.current_semester || 'Sem 1')}</span>
            </div>
            <div class="group-name">${escapeHtml(g.course_name || '')}</div>`;
        btn.addEventListener('click', () => selectGroup(g.id));
        box.appendChild(btn);
    });
}

async function selectGroup(groupId) {
    activeGroupId = groupId;
    renderGroupList();
    const g = groups.find((x) => x.id === groupId);
    if (g) {
        const isArch = g.status === 'archived';
        const sem = g.current_semester || 'Sem 1';
        document.getElementById('active-group-crumb').textContent = `${g.code} • ${g.session}`;
        const semEl = document.getElementById('active-group-sem');
        semEl.textContent = isArch ? `${sem} (Arkib)` : sem;
        semEl.className = `sem-pill ${isArch ? 'archived' : ''}`;
        document.getElementById('active-group-desc').textContent = `(${g.course_name})`;
        document.getElementById('group-actions-bar').classList.remove('hidden');

        const nextIdx = SEMESTERS.indexOf(sem) + 1;
        const btnProm = document.getElementById('btn-promote-sem');
        if (nextIdx > 0 && nextIdx < SEMESTERS.length && !isArch) {
            btnProm.textContent = `Naik ke ${SEMESTERS[nextIdx]} ↑`;
            btnProm.classList.remove('hidden');
        } else btnProm.classList.add('hidden');
        document.getElementById('btn-archive-group').textContent = isArch ? 'Aktifkan Semula' : 'Arkib / Tamat';
    }
    await loadStudents();
    await loadExams();
}

document.getElementById('btn-promote-sem').addEventListener('click', async () => {
    const g = groups.find((x) => x.id === activeGroupId);
    if (!g) return;
    const nextIdx = SEMESTERS.indexOf(g.current_semester || 'Sem 1') + 1;
    if (nextIdx <= 0 || nextIdx >= SEMESTERS.length) return;
    const nextSem = SEMESTERS[nextIdx];
    if (!window.confirm(`Naikkan kumpulan ${g.code} dan semua pelajar AKTIF ke ${nextSem}?`)) return;
    await supabaseClient.from('groups').update({ current_semester: nextSem }).eq('id', activeGroupId);
    await supabaseClient.from('students_master').update({ semester: nextSem }).eq('group_id', activeGroupId).eq('status', 'Aktif');
    showAlert(`Berjaya dinaikkan ke ${nextSem}!`, 'success');
    await loadGroups();
});

document.getElementById('btn-archive-group').addEventListener('click', async () => {
    const g = groups.find((x) => x.id === activeGroupId);
    if (!g) return;
    const isArch = g.status === 'archived';
    const newSt = isArch ? 'active' : 'archived';
    if (!window.confirm(isArch ? 'Aktifkan semula kumpulan ini?' : 'Arkibkan kumpulan ini?')) return;
    await supabaseClient.from('groups').update({ status: newSt }).eq('id', activeGroupId);
    if (newSt === 'archived') await supabaseClient.from('students_master').update({ status: 'Tamat' }).eq('group_id', activeGroupId).eq('status', 'Aktif');
    await loadGroups();
});

// ============================================================================
// 2. SENARAI PELAJAR
// ============================================================================
const hiddenExcel = document.getElementById('excel-file');
document.getElementById('btn-import-excel-trigger').addEventListener('click', () => {
    if (!activeGroupId) { showAlert('Pilih kumpulan dahulu.'); return; }
    hiddenExcel.click();
});
hiddenExcel.addEventListener('change', async () => {
    const file = hiddenExcel.files[0];
    const g = groups.find((x) => x.id === activeGroupId);
    if (!file || !g) return;
    const res = await importStudentsFromFile(file, g);
    hiddenExcel.value = '';
    if (!res.ok) { showAlert(res.message); return; }
    showAlert(`Berjaya import ${res.count} pelajar.`, 'success');
    await loadStudents();
});

document.getElementById('btn-add-student').addEventListener('click', () => document.getElementById('student-modal').classList.remove('hidden'));
document.getElementById('btn-close-student-modal').addEventListener('click', () => document.getElementById('student-modal').classList.add('hidden'));
document.getElementById('add-student-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const g = groups.find((x) => x.id === activeGroupId);
    if (!g) return;
    const ic = document.getElementById('st-ic').value.replace(/[^0-9]/g, '').trim();
    if (ic.length !== 12) { showAlert('No. KP mesti 12 digit.'); return; }
    const { error } = await supabaseClient.from('students_master').upsert({
        ic_number: ic,
        full_name: document.getElementById('st-name').value.trim().toUpperCase(),
        gender: document.getElementById('st-gender').value,
        race: document.getElementById('st-race').value.trim() || '-',
        source_updated_at: document.getElementById('st-matric').value.trim() || '-',
        intake_session: g.session, course_code: g.code, course_name: g.course_name,
        semester: g.current_semester || 'Sem 1', status: 'Aktif', group_id: activeGroupId
    }, { onConflict: 'ic_number' });
    if (error) { showAlert(error.message); return; }
    document.getElementById('student-modal').classList.add('hidden');
    document.getElementById('add-student-form').reset();
    await loadStudents();
});

document.getElementById('btn-toggle-pii').addEventListener('click', () => {
    showFullPii = !showFullPii;
    document.getElementById('btn-toggle-pii').textContent = showFullPii ? 'Sembunyi No. KP' : 'Papar No. KP Penuh';
    renderStudentsTable();
});

async function loadStudents() {
    const tbody = document.getElementById('students-tbody');
    if (!activeGroupId) { tbody.innerHTML = '<tr><td colspan="11">Pilih kumpulan dahulu.</td></tr>'; return; }
    const { data } = await supabaseClient.from('students_master').select('*').eq('group_id', activeGroupId).order('full_name');
    allStudents = data || [];
    selectedIcs.clear();
    populateFilterDropdowns();
    applyStudentFilters(true);
}

function populateFilterDropdowns() {
    const genders = [...new Set(allStudents.map((s) => s.gender).filter((v) => v && v !== '-'))].sort();
    const races = [...new Set(allStudents.map((s) => s.race).filter((v) => v && v !== '-'))].sort();
    const gSel = document.getElementById('f-gender'); gSel.innerHTML = '<option value="">Semua</option>';
    const rSel = document.getElementById('f-race'); rSel.innerHTML = '<option value="">Semua</option>';
    genders.forEach((v) => { const o = document.createElement('option'); o.value = v; o.textContent = v; gSel.appendChild(o); });
    races.forEach((v) => { const o = document.createElement('option'); o.value = v; o.textContent = v; rSel.appendChild(o); });
}

function applyStudentFilters(reset = true) {
    const fs = document.getElementById('f-session').value.trim().toLowerCase();
    const fc = document.getElementById('f-code').value.trim().toLowerCase();
    const fsem = document.getElementById('f-sem').value.trim().toLowerCase();
    const fic = document.getElementById('f-ic').value.trim().toLowerCase();
    const fn = document.getElementById('f-name').value.trim().toLowerCase();
    const fg = document.getElementById('f-gender').value;
    const fr = document.getElementById('f-race').value;
    const fm = document.getElementById('f-matric').value.trim().toLowerCase();
    const fts = document.getElementById('f-train-status').value;
    const fst = document.getElementById('f-status').value;

    filteredStudents = allStudents.filter((s) => {
        if (fs && !(s.intake_session || '').toLowerCase().includes(fs)) return false;
        if (fc && !(s.course_code || '').toLowerCase().includes(fc)) return false;
        if (fsem && !(s.semester || '').toLowerCase().includes(fsem)) return false;
        if (fic && !(s.ic_number || '').toLowerCase().includes(fic)) return false;
        if (fn && !(s.full_name || '').toLowerCase().includes(fn)) return false;
        if (fg && s.gender !== fg) return false;
        if (fr && s.race !== fr) return false;
        if (fm && !(s.source_updated_at || '').toLowerCase().includes(fm)) return false;
        if (fts && (s.status || 'Aktif') !== fts) return false;
        if (fst === 'bound' && !s.user_id) return false;
        if (fst === 'unbound' && s.user_id) return false;
        return true;
    });
    if (reset) currentPage = 1;
    renderStudentsTable();
}

function renderStudentsTable() {
    const tbody = document.getElementById('students-tbody');
    const total = filteredStudents.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    if (currentPage > totalPages) currentPage = totalPages;

    document.getElementById('total-records').textContent = total;
    document.getElementById('total-pages').textContent = totalPages;
    document.getElementById('input-page-num').value = currentPage;
    document.getElementById('btn-first-page').disabled = currentPage <= 1;
    document.getElementById('btn-prev-page').disabled = currentPage <= 1;
    document.getElementById('btn-next-page').disabled = currentPage >= totalPages;
    document.getElementById('btn-last-page').disabled = currentPage >= totalPages;

    const pageData = filteredStudents.slice((currentPage - 1) * pageSize, currentPage * pageSize);
    tbody.innerHTML = '';
    if (!pageData.length) {
        tbody.innerHTML = `<tr><td colspan="11">${allStudents.length ? 'Tiada rekod sepadan.' : 'Belum ada senarai pelajar.'}</td></tr>`;
        return;
    }

    pageData.forEach((s) => {
        const tr = document.createElement('tr');
        const tdCb = document.createElement('td'); tdCb.className = 'cb-col';
        const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = selectedIcs.has(s.ic_number);
        cb.addEventListener('change', () => {
            if (cb.checked) selectedIcs.add(s.ic_number); else selectedIcs.delete(s.ic_number);
            document.getElementById('selected-count').textContent = selectedIcs.size;
            document.getElementById('btn-delete-selected').classList.toggle('hidden', selectedIcs.size === 0);
        });
        tdCb.appendChild(cb); tr.appendChild(tdCb);

        [s.intake_session || '-', s.course_code || '-', s.semester || 'Sem 1', maskIc(s.ic_number), s.full_name || '-', s.gender || '-', s.race || '-', s.source_updated_at || '-'].forEach((v) => {
            const td = document.createElement('td'); td.textContent = v; tr.appendChild(td);
        });

        const tdSt = document.createElement('td');
        const stVal = s.status || 'Aktif';
        const sel = document.createElement('select');
        sel.className = `status-select st-${stVal.toLowerCase()}`;
        ['Aktif', 'Berhenti', 'Tangguh', 'Tamat'].forEach((ov) => {
            const o = document.createElement('option'); o.value = ov; o.textContent = ov;
            if (ov === stVal) o.selected = true;
            sel.appendChild(o);
        });
        sel.addEventListener('change', async () => {
            sel.className = `status-select st-${sel.value.toLowerCase()}`;
            await supabaseClient.from('students_master').update({ status: sel.value }).eq('ic_number', s.ic_number);
            s.status = sel.value;
        });
        tdSt.appendChild(sel); tr.appendChild(tdSt);

        const tdG = document.createElement('td');
        tdG.textContent = s.user_id ? 'Diikat' : 'Belum';
        tdG.style.fontWeight = '600';
        tdG.style.color = s.user_id ? '#1a7f37' : '#656d76';
        tr.appendChild(tdG);
        tbody.appendChild(tr);
    });
}

['f-session', 'f-code', 'f-sem', 'f-ic', 'f-name', 'f-matric'].forEach((id) => document.getElementById(id).addEventListener('input', () => applyStudentFilters(true)));
['f-gender', 'f-race', 'f-train-status', 'f-status'].forEach((id) => document.getElementById(id).addEventListener('change', () => applyStudentFilters(true)));
document.getElementById('btn-first-page').addEventListener('click', () => { currentPage = 1; renderStudentsTable(); });
document.getElementById('btn-prev-page').addEventListener('click', () => { if (currentPage > 1) { currentPage--; renderStudentsTable(); } });
document.getElementById('btn-next-page').addEventListener('click', () => { currentPage++; renderStudentsTable(); });
document.getElementById('btn-last-page').addEventListener('click', () => { currentPage = Math.max(1, Math.ceil(filteredStudents.length / pageSize)); renderStudentsTable(); });
document.getElementById('select-page-size').addEventListener('change', (e) => { pageSize = parseInt(e.target.value, 10) || 50; currentPage = 1; renderStudentsTable(); });
document.getElementById('cb-select-all').addEventListener('change', (e) => {
    const pageData = filteredStudents.slice((currentPage - 1) * pageSize, currentPage * pageSize);
    pageData.forEach((s) => { if (e.target.checked) selectedIcs.add(s.ic_number); else selectedIcs.delete(s.ic_number); });
    document.getElementById('selected-count').textContent = selectedIcs.size;
    document.getElementById('btn-delete-selected').classList.toggle('hidden', selectedIcs.size === 0);
    renderStudentsTable();
});
document.getElementById('btn-delete-selected').addEventListener('click', async () => {
    if (!selectedIcs.size || !window.confirm(`Padam ${selectedIcs.size} pelajar dipilih?`)) return;
    await supabaseClient.from('students_master').delete().in('ic_number', Array.from(selectedIcs));
    await loadStudents();
});

// ============================================================================
// 3. PEMBANTU GEMINI AI & PARSER WORD (.DOCX / PDF / GAMBAR / TEKS)
// ============================================================================
async function getGeminiApiKey() {
    const { data } = await supabaseClient.from('ai_settings').select('value').eq('key', 'gemini_api_key').maybeSingle();
    return data?.value?.trim() || '';
}

async function callGeminiJson(apiKey, parts) {
    const models = ['gemini-2.5-flash', 'gemini-flash-latest', 'gemini-2.0-flash'];
    let lastErr = '';
    for (const m of models) {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${encodeURIComponent(apiKey)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts }],
                generationConfig: { responseMimeType: 'application/json', temperature: 0.15, maxOutputTokens: 8192 }
            })
        });
        const d = await res.json();
        if (res.ok && d.candidates?.[0]?.content?.parts?.[0]?.text) {
            return JSON.parse(d.candidates[0].content.parts[0].text);
        }
        lastErr = d.error?.message || `HTTP ${res.status}`;
    }
    throw new Error(lastErr);
}

function mammothHtmlToText(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const walk = (node, depth = 0) => {
        if (node.nodeType === Node.TEXT_NODE) return node.nodeValue;
        if (node.nodeType !== Node.ELEMENT_NODE) return '';
        const tag = node.tagName.toLowerCase();
        if (tag === 'strong' || tag === 'b') {
            const inner = Array.from(node.childNodes).map((c) => walk(c, depth)).join('').trim();
            return inner ? `**${inner}**` : '';
        }
        if (tag === 'ol' || tag === 'ul') {
            const items = Array.from(node.children).filter((el) => el.tagName.toLowerCase() === 'li');
            return '\n' + items.map((li, idx) => {
                const pref = tag === 'ol' ? (depth === 0 ? `${idx + 1}. ` : `${['A', 'B', 'C', 'D'][idx] || idx + 1}. `) : '• ';
                return pref + Array.from(li.childNodes).map((c) => walk(c, depth + 1)).join('').trim();
            }).join('\n') + '\n';
        }
        if (tag === 'p' || tag === 'div' || tag === 'tr') {
            return Array.from(node.childNodes).map((c) => walk(c, depth)).join(' ') + '\n';
        }
        if (tag === 'br') return '\n';
        return Array.from(node.childNodes).map((c) => walk(c, depth)).join('');
    };
    return walk(doc.body, 0).replace(/\n{3,}/g, '\n\n').trim();
}

function localFallbackParseQuestions(rawText) {
    const blocks = rawText.split(/\n(?=\s*\d+[\.\)]\s+)/);
    const out = [];
    blocks.forEach((b) => {
        const lines = b.split('\n').map((l) => l.trim()).filter(Boolean);
        if (!lines.length || !/^\d+[\.\)]/.test(lines[0])) return;
        const qText = lines[0].replace(/^\d+[\.\)]\s*/, '').replace(/\*\*/g, '').trim();
        const findOpt = (letter) => {
            const found = lines.find((l) => new RegExp(`^\\*{0,2}[\\(\\[]?${letter}[\\.\\)\\]]\\s*`, 'i').test(l));
            return found ? found.replace(new RegExp(`^\\*{0,2}[\\(\\[]?${letter}[\\.\\)\\]]\\s*`, 'i'), '').replace(/\*\*/g, '').trim() : '';
        };
        const A = findOpt('A'), B = findOpt('B'), C = findOpt('C'), D = findOpt('D');
        const ansLine = lines.find((l) => /^(jawapan|answer|skema|ans)\s*[:\-]/i.test(l));

        if (A && B && C && D) {
            const ans = ansLine ? (ansLine.match(/[ABCD]/i)?.[0]?.toUpperCase() || 'A') : 'A';
            out.push({
                section_label: 'A', question_type: 'MCQ', question_text: qText,
                option_a: A, option_b: B, option_c: C, option_d: D,
                correct_answer: ans, marks: 1, rubric: '', image_url: ''
            });
        } else if (qText.length > 4) {
            out.push({
                section_label: 'B', question_type: 'STRUKTUR_TEKS', question_text: qText,
                option_a: '', option_b: '', option_c: '', option_d: '',
                correct_answer: 'A', marks: 5,
                rubric: ansLine ? ansLine.replace(/^(jawapan|answer|skema|ans)\s*[:\-]\s*/i, '') : '',
                image_url: ''
            });
        }
    });
    return out;
}

async function parseQuestionsWithAiOrFallback(textToParse, imageParts = []) {
    const statusEl = document.getElementById('import-status-msg');
    statusEl.textContent = '⏳ Mengasingkan soalan...';
    const apiKey = await getGeminiApiKey();

    if (apiKey) {
        try {
            const prompt = `Ekstrak SEMUA soalan penilaian daripada dokumen ini kepada JSON Array sahaja. Abaikan muka depan & arahan umum.
Setiap objek MESTI ada:
- "section_label": "A" atau "B" atau "C"
- "question_type": "MCQ" (jika pilihan A,B,C,D) atau "STRUKTUR_TEKS" (jika soalan pendek/isian/padanan) atau "LUKISAN_KANVAS" (jika melukis)
- "question_text": teks penuh soalan tanpa nombor awalan
- "option_a", "option_b", "option_c", "option_d": teks pilihan (atau "" jika bukan MCQ)
- "correct_answer": "A"|"B"|"C"|"D" bagi jawapan paling tepat untuk MCQ
- "marks": nombor markah (1 untuk MCQ atau ikut kertas)
- "rubric": jawapan betul / skema ringkas jika bukan MCQ
${textToParse ? '\nTEKS DOKUMEN:\n' + textToParse : ''}`;

            const res = await callGeminiJson(apiKey, [...imageParts, { text: prompt }]);
            const arr = Array.isArray(res) ? res : (res.questions || res.soalan || []);
            if (arr.length > 0) {
                arr.forEach((q) => {
                    draftQuestions.push({
                        section_label: (q.section_label || (q.question_type === 'MCQ' ? 'A' : 'B')).toUpperCase(),
                        question_type: ['MCQ', 'STRUKTUR_TEKS', 'LUKISAN_KANVAS', 'TULISAN_GAMBAR'].includes(q.question_type) ? q.question_type : 'MCQ',
                        question_text: (q.question_text || '').trim(),
                        option_a: q.option_a || '', option_b: q.option_b || '', option_c: q.option_c || '', option_d: q.option_d || '',
                        correct_answer: ['A', 'B', 'C', 'D'].includes(String(q.correct_answer || '').toUpperCase()) ? String(q.correct_answer).toUpperCase() : 'A',
                        marks: parseFloat(q.marks) || (q.question_type === 'MCQ' ? 1 : 5),
                        rubric: q.rubric || '',
                        image_url: ''
                    });
                });
                renderDraftQuestions();
                statusEl.textContent = `✓ ${arr.length} soalan berjaya diekstrak oleh AI!`;
                return;
            }
        } catch (err) {
            if (!textToParse) {
                statusEl.textContent = 'Ralat AI: ' + err.message;
                return;
            }
        }
    }

    if (textToParse) {
        const local = localFallbackParseQuestions(textToParse);
        if (local.length) {
            draftQuestions.push(...local);
            renderDraftQuestions();
            statusEl.textContent = `✓ ${local.length} soalan berjaya diasingkan!`;
        } else {
            statusEl.textContent = '⚠️ Format nombor tidak dikesan. Simpan Kunci Gemini AI di tab Admin untuk imbasan pintar.';
        }
    } else {
        statusEl.textContent = '⚠️ Sila simpan Kunci Gemini AI di tab Admin untuk membaca fail PDF/Gambar.';
    }
}

document.getElementById('word-ai-file').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const statusEl = document.getElementById('import-status-msg');
    statusEl.textContent = `⏳ Membaca ${file.name}...`;

    try {
        if (file.name.toLowerCase().endsWith('.docx')) {
            const buf = await file.arrayBuffer();
            const res = await mammoth.convertToHtml({ arrayBuffer: buf });
            const txt = mammothHtmlToText(res.value);
            document.getElementById('raw-word-text').value = txt;
            await parseQuestionsWithAiOrFallback(txt, []);
        } else if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
            if (!window.pdfjsLib) {
                await new Promise((resolve, reject) => {
                    const s = document.createElement('script');
                    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
                    s.onload = resolve; s.onerror = reject; document.head.appendChild(s);
                });
                window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
            }
            const pdf = await window.pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
            const maxP = Math.min(pdf.numPages, 7);
            const parts = [];
            for (let p = 1; p <= maxP; p++) {
                const pg = await pdf.getPage(p);
                const vp = pg.getViewport({ scale: 1.5 });
                const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
                await pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
                parts.push({ inlineData: { mimeType: 'image/jpeg', data: c.toDataURL('image/jpeg', 0.8).split(',')[1] } });
            }
            await parseQuestionsWithAiOrFallback('', parts);
        } else if (file.type.startsWith('image/')) {
            const bmp = await createImageBitmap(file);
            const sc = Math.min(1, 1400 / Math.max(bmp.width, bmp.height));
            const c = document.createElement('canvas'); c.width = Math.round(bmp.width * sc); c.height = Math.round(bmp.height * sc);
            c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
            await parseQuestionsWithAiOrFallback('', [{ inlineData: { mimeType: 'image/jpeg', data: c.toDataURL('image/jpeg', 0.82).split(',')[1] } }]);
        }
    } catch (err) {
        statusEl.textContent = 'Gagal membaca fail: ' + err.message;
    }
    e.target.value = '';
});

document.getElementById('btn-parse-raw-text').addEventListener('click', async () => {
    const txt = document.getElementById('raw-word-text').value.trim();
    if (!txt) { window.alert('Tampal teks soalan dahulu.'); return; }
    await parseQuestionsWithAiOrFallback(txt, []);
});

// ============================================================================
// 4. STUDIO KERTAS SOALAN DIGITAL & PIN SESI
// ============================================================================
function addBlankQuestion(qType) {
    draftQuestions.push({
        section_label: qType === 'MCQ' ? 'A' : 'B',
        question_type: qType,
        question_text: '',
        option_a: '', option_b: '', option_c: '', option_d: '',
        correct_answer: 'A',
        marks: qType === 'MCQ' ? 1 : 5,
        rubric: '',
        image_url: ''
    });
    renderDraftQuestions();
}

document.getElementById('btn-add-q-mcq').addEventListener('click', () => addBlankQuestion('MCQ'));
document.getElementById('btn-add-q-text').addEventListener('click', () => addBlankQuestion('STRUKTUR_TEKS'));
document.getElementById('btn-add-q-canvas').addEventListener('click', () => addBlankQuestion('LUKISAN_KANVAS'));
document.getElementById('btn-add-q-photo').addEventListener('click', () => addBlankQuestion('TULISAN_GAMBAR'));
document.getElementById('btn-rand-pin').addEventListener('click', () => { document.getElementById('exam-pin').value = randomPin(); });

function updateQuestionsSummary() {
    const totalM = draftQuestions.reduce((acc, q) => acc + (parseFloat(q.marks) || 1), 0);
    const mcqCount = draftQuestions.filter((q) => q.question_type === 'MCQ').length;
    const otherCount = draftQuestions.length - mcqCount;
    document.getElementById('questions-live-summary').textContent =
        `${draftQuestions.length} Soalan (${mcqCount} Objektif, ${otherCount} Subjektif/Lukisan) | Jumlah: ${totalM} Markah (100%)`;
}

function renderDraftQuestions() {
    updateQuestionsSummary();
    const list = document.getElementById('questions-draft-list');
    list.innerHTML = '';

    if (!draftQuestions.length) {
        list.innerHTML = '<div style="text-align:center;color:var(--gh-muted);padding:24px;border:1px dashed var(--gh-border);border-radius:8px;">Belum ada soalan. Muat naik fail Word (.docx) di atas atau klik butang "+ Objektif / Struktur / Lukisan".</div>';
        return;
    }

    draftQuestions.forEach((q, idx) => {
        const isMcq = q.question_type === 'MCQ';
        const card = document.createElement('div');
        card.className = `q-draft-card ${isMcq ? '' : 'non-mcq'}`;
        card.tabIndex = 0; // Membolehkan kad menerima fokus untuk Ctrl+V di luar kotak input
        card.style.outline = 'none';

        card.innerHTML = `
            <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
                <div style="display:flex;align-items:center;gap:8px;">
                    <strong>Soalan #${idx + 1}</strong>
                    <input type="text" class="q-sec-inp" value="${escapeHtml(q.section_label || 'A')}" title="Section (A/B/C)" style="width:46px;padding:3px 6px;font-weight:700;text-align:center;border:1px solid var(--gh-border);border-radius:4px;">
                    <select class="q-type-sel" style="padding:3px 8px;border:1px solid var(--gh-border);border-radius:6px;font-weight:600;font-size:12px;">
                        <option value="MCQ" ${q.question_type === 'MCQ' ? 'selected' : ''}>🔘 Objektif (A, B, C, D)</option>
                        <option value="STRUKTUR_TEKS" ${q.question_type === 'STRUKTUR_TEKS' ? 'selected' : ''}>⌨️ Struktur / Isian / Padanan Teks</option>
                        <option value="LUKISAN_KANVAS" ${q.question_type === 'LUKISAN_KANVAS' ? 'selected' : ''}>🎨 Lukisan Kanvas di Skrin</option>
                        <option value="TULISAN_GAMBAR" ${q.question_type === 'TULISAN_GAMBAR' ? 'selected' : ''}>📷 Kamera Tulisan Tangan / Fail PDF</option>
                    </select>
                </div>
                <div style="display:flex;align-items:center;gap:6px;">
                    <span style="font-size:12px;font-weight:600;">Markah:</span>
                    <input type="number" class="q-marks-inp" min="0.5" max="100" step="0.5" value="${q.marks}" style="width:64px;padding:3px 6px;text-align:center;font-weight:700;border:1px solid var(--gh-border);border-radius:6px;">
                    <button type="button" class="btn btn-sm btn-danger-outline q-del-btn">Padam</button>
                </div>
            </div>

            <textarea class="q-text-inp" rows="2" placeholder="Taip teks soalan di sini (atau tekan Ctrl+V terus untuk tampal gambar Snipping Tool)..." style="width:100%;padding:6px 8px;border:1px solid var(--gh-border);border-radius:6px;font-size:13px;margin-bottom:8px;">${escapeHtml(q.question_text)}</textarea>

            <div style="display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-bottom:8px;font-size:12px;">
                <label style="cursor:pointer;color:var(--gh-accent);font-weight:600;margin:0;">
                    🖼️ ${q.image_url ? 'Tukar Gambar Rajah' : 'Lampirkan Gambar Rajah (Pilihan)'}
                    <input type="file" class="q-img-inp hidden" accept="image/*">
                </label>
                <button type="button" class="btn btn-sm btn-outline q-paste-btn" title="Tampal gambar terus dari Snipping Tool / Clipboard">
                    📋 Tampal Gambar (Ctrl+V)
                </button>
                <span class="q-upload-status" style="color:var(--gh-accent);font-weight:600;"></span>
                ${q.image_url ? `<img src="${escapeHtml(q.image_url)}" style="height:54px;border:1px solid var(--gh-border);border-radius:4px;padding:2px;background:#fff;"><button type="button" class="btn btn-sm btn-danger-outline q-rm-img">Buang Gambar</button>` : ''}
            </div>

            ${isMcq ? `
                <div class="grid-2" style="margin-bottom:8px;">
                    <input type="text" class="q-opt-a" placeholder="Pilihan A" value="${escapeHtml(q.option_a)}" style="padding:5px 8px;border:1px solid var(--gh-border);border-radius:6px;font-size:12.5px;">
                    <input type="text" class="q-opt-b" placeholder="Pilihan B" value="${escapeHtml(q.option_b)}" style="padding:5px 8px;border:1px solid var(--gh-border);border-radius:6px;font-size:12.5px;">
                    <input type="text" class="q-opt-c" placeholder="Pilihan C" value="${escapeHtml(q.option_c)}" style="padding:5px 8px;border:1px solid var(--gh-border);border-radius:6px;font-size:12.5px;">
                    <input type="text" class="q-opt-d" placeholder="Pilihan D" value="${escapeHtml(q.option_d)}" style="padding:5px 8px;border:1px solid var(--gh-border);border-radius:6px;font-size:12.5px;">
                </div>
                <div style="display:flex;align-items:center;gap:8px;font-size:12.5px;">
                    <strong style="color:#1a7f37;">Skema Jawapan Betul:</strong>
                    <select class="q-ans-sel" style="padding:3px 10px;border:2px solid #1a7f37;border-radius:6px;font-weight:800;background:#dafbe1;">
                        ${['A', 'B', 'C', 'D'].map((h) => `<option value="${h}" ${q.correct_answer === h ? 'selected' : ''}>${h}</option>`).join('')}
                    </select>
                </div>
            ` : `
                <div>
                    <input type="text" class="q-rubric-inp" placeholder="Skema Jawapan / Kriteria Rubrik (Rujukan Pemeriksa PS & AI Vision)" value="${escapeHtml(q.rubric)}" style="width:100%;padding:6px 8px;border:1px solid #d8b9ff;background:#fff;border-radius:6px;font-size:12.5px;">
                </div>
            `}
        `;

        // Fungsi kongsi untuk mampat & muat naik gambar (dari File atau Clipboard Paste)
        const statusSpan = card.querySelector('.q-upload-status');
        const processImageBlob = async (fileOrBlob) => {
            if (!fileOrBlob) return;
            statusSpan.textContent = '⏳ Memampat & memuat naik rajah...';
            try {
                q.image_url = await compressAndUploadQuestionImage(fileOrBlob);
                renderDraftQuestions();
            } catch (err) {
                statusSpan.textContent = '';
                window.alert('Gagal memuat naik gambar rajah: ' + err.message);
            }
        };

        // 1. Kekalkan fungsi pilih fail (Attachment biasa)
        card.querySelector('.q-img-inp').addEventListener('change', (ev) => {
            const f = ev.target.files?.[0];
            if (f) processImageBlob(f);
        });

        // 2. Fungsi Paste Papan Kekunci (Ctrl + V) di mana-mana bahagian dalam Kad Soalan ini
        card.addEventListener('paste', (ev) => {
            const items = ev.clipboardData?.items;
            if (!items) return;
            for (const item of items) {
                if (item.type.startsWith('image/')) {
                    ev.preventDefault(); // Elak gangguan teks jika sedang fokus dalam textarea/input
                    const blob = item.getAsFile();
                    if (blob) processImageBlob(blob);
                    return;
                }
            }
            // Jika yang di-paste ialah teks biasa (bukan gambar), biarkan pelayar paste teks seperti biasa
        });

        // 3. Fungsi Klik Butang "📋 Tampal Gambar" (guna Clipboard API pelayar)
        card.querySelector('.q-paste-btn').addEventListener('click', async () => {
            if (!navigator.clipboard?.read) {
                window.alert('Sila klik di dalam kotak teks soalan ini dan tekan kekunci Ctrl + V pada papan kekunci anda.');
                return;
            }
            try {
                const clipItems = await navigator.clipboard.read();
                for (const clipItem of clipItems) {
                    const imgType = clipItem.types.find((t) => t.startsWith('image/'));
                    if (imgType) {
                        const blob = await clipItem.getType(imgType);
                        await processImageBlob(blob);
                        return;
                    }
                }
                window.alert('Tiada gambar ditemui dalam Clipboard. Sila crop/copy gambar guna Snipping Tool (Win + Shift + S) dahulu.');
            } catch (_) {
                card.querySelector('.q-text-inp').focus();
                window.alert('Pelayar meminta kebenaran papan kekunci: sila tekan terus Ctrl + V sekarang.');
            }
        });

        const rmImgBtn = card.querySelector('.q-rm-img');
        if (rmImgBtn) rmImgBtn.addEventListener('click', () => { q.image_url = ''; renderDraftQuestions(); });

        card.querySelector('.q-sec-inp').addEventListener('input', (ev) => { q.section_label = ev.target.value.trim().toUpperCase() || 'A'; });
        card.querySelector('.q-type-sel').addEventListener('change', (ev) => {
            q.question_type = ev.target.value;
            q.marks = q.question_type === 'MCQ' ? 1 : 5;
            renderDraftQuestions();
        });
        card.querySelector('.q-marks-inp').addEventListener('change', (ev) => {
            q.marks = Math.max(0.5, parseFloat(ev.target.value) || 1);
            updateQuestionsSummary();
        });
        card.querySelector('.q-del-btn').addEventListener('click', () => {
            draftQuestions.splice(idx, 1);
            renderDraftQuestions();
        });
        card.querySelector('.q-text-inp').addEventListener('input', (ev) => { q.question_text = ev.target.value; });

        if (isMcq) {
            card.querySelector('.q-opt-a').addEventListener('input', (ev) => { q.option_a = ev.target.value; });
            card.querySelector('.q-opt-b').addEventListener('input', (ev) => { q.option_b = ev.target.value; });
            card.querySelector('.q-opt-c').addEventListener('input', (ev) => { q.option_c = ev.target.value; });
            card.querySelector('.q-opt-d').addEventListener('input', (ev) => { q.option_d = ev.target.value; });
            card.querySelector('.q-ans-sel').addEventListener('change', (ev) => { q.correct_answer = ev.target.value; });
        } else {
            card.querySelector('.q-rubric-inp').addEventListener('input', (ev) => { q.rubric = ev.target.value; });
        }

        list.appendChild(card);
    });
}

document.getElementById('btn-open-new-exam').addEventListener('click', () => {
    if (!activeGroupId) {
        showAlert('Pilih kumpulan pelajar di sidebar kiri dahulu.');
        return;
    }
    window.open(`exam-builder.html?group_id=${encodeURIComponent(activeGroupId)}`, '_blank');
});

function openEditDigitalExam(exam) {
    window.open(`exam-builder.html?exam_id=${encodeURIComponent(exam.id)}`, '_blank');
}

// Auto-segarkan senarai kertas soalan apabila pengajar tekan Simpan di dalam tab exam-builder.html
window.addEventListener('storage', (e) => {
    if (e.key === 'sas_exam_updated_ts' && activeGroupId) {
        loadExams();
    }
});

document.getElementById('btn-close-exam-modal').addEventListener('click', () => document.getElementById('exam-modal').classList.add('hidden'));

document.getElementById('exam-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!activeGroupId) return;
    if (!draftQuestions.length) { window.alert('Sila tambah sekurang-kurangnya 1 soalan.'); return; }

    for (let i = 0; i < draftQuestions.length; i++) {
        const q = draftQuestions[i];
        if (!q.question_text.trim()) { window.alert(`Teks Soalan #${i + 1} masih kosong.`); return; }
        if (q.question_type === 'MCQ' && (!q.option_a.trim() || !q.option_b.trim() || !q.option_c.trim() || !q.option_d.trim())) {
            window.alert(`Sila lengkapkan pilihan A, B, C dan D bagi Soalan Objektif #${i + 1}.`);
            return;
        }
    }

    const totalMarks = draftQuestions.reduce((acc, q) => acc + (parseFloat(q.marks) || 1), 0);
    const activeGroup = groups.find((g) => g.id === activeGroupId);
    const payload = {
        title: document.getElementById('exam-type-select').value,
        paper_code: document.getElementById('exam-paper-code').value.trim().toUpperCase(),
        level: document.getElementById('exam-level').value,
        session_pin: document.getElementById('exam-pin').value.trim().toUpperCase(),
        subject_code: document.getElementById('exam-subject-code').value.trim().toUpperCase(),
        subject_name: document.getElementById('exam-subject-name').value.trim().toUpperCase(),
        module_title: document.getElementById('exam-module-title').value.trim().toUpperCase(),
        sub_modules: document.getElementById('exam-sub-modules').value.trim().toUpperCase(),
        duration_minutes: parseInt(document.getElementById('exam-duration').value, 10) || 30,
        pass_mark: parseFloat(document.getElementById('exam-pass-mark').value) || 50,
        total_questions: draftQuestions.length,
        total_marks: totalMarks,
        answer_key: {}
    };

    const btn = document.getElementById('btn-save-exam');
    btn.disabled = true; btn.textContent = 'Menyimpan kertas & soalan...';

    let newlyCreatedExamId = null;
    try {
        let examId = editingExamId;
        if (examId) {
            const { error: upErr } = await supabaseClient.from('exams').update(payload).eq('id', examId);
            if (upErr) throw new Error(upErr.message);
            const { error: delErr } = await supabaseClient.from('exam_questions').delete().eq('exam_id', examId);
            if (delErr) throw new Error('Kertas ini sudah mempunyai jawapan pelajar dan tidak boleh diubah struktur soalannya: ' + delErr.message);
        } else {
            payload.course_name = activeGroup?.course_name || '';
            payload.is_active = true;
            payload.created_by = currentUserId;
            payload.group_id = activeGroupId;
            payload.semester = activeGroup?.current_semester || 'Sem 1';

            const { data: created, error: insErr } = await supabaseClient.from('exams').insert(payload).select().single();
            if (insErr || !created) throw new Error(insErr?.message || 'Gagal mencipta kertas soalan.');
            examId = created.id;
            newlyCreatedExamId = created.id;
        }

        const qInserts = draftQuestions.map((q, idx) => ({
            exam_id: examId,
            question_no: idx + 1,
            section_label: q.section_label || 'A',
            question_type: q.question_type,
            question_text: q.question_text.trim(),
            image_url: q.image_url || null,
            option_a: q.question_type === 'MCQ' ? q.option_a.trim() : null,
            option_b: q.question_type === 'MCQ' ? q.option_b.trim() : null,
            option_c: q.question_type === 'MCQ' ? q.option_c.trim() : null,
            option_d: q.question_type === 'MCQ' ? q.option_d.trim() : null,
            correct_answer: q.question_type === 'MCQ' ? q.correct_answer : null,
            marks: parseFloat(q.marks) || 1,
            rubric: q.question_type !== 'MCQ' ? (q.rubric.trim() || null) : null
        }));

        const { error: qErr } = await supabaseClient.from('exam_questions').insert(qInserts);
        if (qErr) {
            // Jika kertas baru gagal simpan soalan, padam kepala kertas kosong supaya tidak mengelirukan
            if (newlyCreatedExamId) {
                await supabaseClient.from('exams').delete().eq('id', newlyCreatedExamId);
            }
            throw new Error('Gagal menyimpan senarai soalan: ' + qErr.message);
        }

        document.getElementById('exam-modal').classList.add('hidden');
        showAlert(`Berjaya menyimpan ${qInserts.length} soalan! Kod PIN Pelajar: ${payload.session_pin || 'Tiada PIN'}`, 'success');
        await loadExams();
    } catch (err) {
        window.alert('Ralat Simpanan: ' + err.message);
        showAlert(err.message);
    } finally {
        btn.disabled = false; btn.textContent = '🚀 Simpan Kertas Soalan & Buka PIN Sesi';
    }
});

async function loadExams() {
    const tbody = document.getElementById('exams-tbody');
    const selectRes = document.getElementById('result-exam-select');
    const prevVal = selectRes.value;
    if (!activeGroupId) { tbody.innerHTML = '<tr><td colspan="7">Pilih kumpulan dahulu.</td></tr>'; return; }

    const { data } = await supabaseClient.from('exams').select('*').eq('group_id', activeGroupId).order('created_at', { ascending: false });
    currentExams = data || [];
    tbody.innerHTML = '';
    selectRes.innerHTML = '<option value="">-- Pilih Kertas Penilaian --</option>';

    if (!currentExams.length) {
        tbody.innerHTML = '<tr><td colspan="7">Belum ada kertas soalan digital bagi kumpulan ini.</td></tr>';
        return;
    }

    currentExams.forEach((ex) => {
        const semLabel = ex.semester || 'Sem 1';
        const o = document.createElement('option');
        o.value = ex.id;
        o.textContent = `[${semLabel}] ${ex.paper_code ? ex.paper_code + ' — ' : ''}${ex.title} (${ex.subject_code || ex.course_name})`;
        selectRes.appendChild(o);

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${escapeHtml(ex.title)}</strong><div style="font-size:11.5px;color:var(--gh-muted);">${escapeHtml(ex.paper_code || '-')}</div></td>
            <td><strong>${escapeHtml(ex.subject_code || '-')}</strong> ${escapeHtml(ex.subject_name || '')}<div style="font-size:11.5px;color:var(--gh-muted);">${escapeHtml(ex.module_title || '')}</div></td>
            <td><span class="sem-pill">${escapeHtml(semLabel)}</span></td>
            <td>${ex.total_questions || 0} Soalan<div style="font-size:11.5px;color:var(--gh-muted);">Markah Penuh: <strong>${ex.total_marks || ex.total_questions || 0}</strong></div></td>
            <td><span class="pin-badge">PIN: ${escapeHtml(ex.session_pin || 'TIADA')}</span><div style="font-size:11.5px;color:var(--gh-muted);margin-top:3px;">${ex.duration_minutes || 30} Minit • Lulus &ge;${ex.pass_mark || 50}%</div></td>
            <td><span class="status-pill ${ex.is_active ? 'status-active' : 'status-inactive'}">${ex.is_active ? '🟢 Dibuka' : '🔒 Ditutup'}</span></td>
            <td><div class="act-box" style="display:flex;flex-wrap:wrap;gap:5px;"></div></td>
        `;

        const actBox = tr.querySelector('.act-box');
        if (userRole !== 'pvs') {
            const btnEdit = document.createElement('button');
            btnEdit.className = 'btn btn-sm btn-outline'; btnEdit.textContent = 'Edit Soalan';
            btnEdit.addEventListener('click', () => openEditDigitalExam(ex));

            const btnTog = document.createElement('button');
            btnTog.className = 'btn btn-sm btn-outline'; btnTog.textContent = ex.is_active ? 'Tutup Sesi' : 'Buka Sesi';
            btnTog.addEventListener('click', async () => {
                await supabaseClient.from('exams').update({ is_active: !ex.is_active }).eq('id', ex.id);
                await loadExams();
            });

            const btnDel = document.createElement('button');
            btnDel.className = 'btn btn-sm btn-danger-outline'; btnDel.textContent = 'Padam';
            btnDel.addEventListener('click', async () => {
                if (!window.confirm(`Padam kertas "${ex.title} (${ex.paper_code || '-'})"?`)) return;
                const { error } = await supabaseClient.from('exams').delete().eq('id', ex.id);
                if (error) showAlert('Tidak dapat memadam kertas ini: ' + error.message);
                else await loadExams();
            });

            actBox.append(btnEdit, btnTog, btnDel);
        }
        tbody.appendChild(tr);
    });

    if (prevVal && currentExams.some((x) => x.id === prevVal)) {
        selectRes.value = prevVal;
        await loadExamSubmissions(prevVal);
    }
}

// ============================================================================
// 5. MEJA SEMAKAN 2-PERINGKAT (PS -> PVS -> e-PORTFOLIO) & CETAKAN ILKBS v3.1
// ============================================================================
document.getElementById('result-exam-select').addEventListener('change', (e) => loadExamSubmissions(e.target.value));

async function loadExamSubmissions(examId) {
    const tbody = document.getElementById('results-tbody');
    if (!examId) { tbody.innerHTML = '<tr><td colspan="5">Pilih kertas penilaian di atas.</td></tr>'; return; }

    const exam = currentExams.find((x) => x.id === examId);
    const { data: subs, error } = await supabaseClient
        .from('submissions')
        .select('*, students_master(full_name, course_code, course_name, semester)')
        .eq('exam_id', examId)
        .order('submitted_at', { ascending: false });

    if (error) { tbody.innerHTML = '<tr><td colspan="5">Gagal memuatkan rekod.</td></tr>'; return; }
    currentSubmissions = subs || [];
    tbody.innerHTML = '';

    if (!currentSubmissions.length) {
        tbody.innerHTML = '<tr><td colspan="5">Belum ada pelajar menghantar jawapan bagi kertas ini.</td></tr>';
        return;
    }

    currentSubmissions.forEach((sub) => {
        const maxM = Number(sub.max_marks) || Number(exam?.total_marks) || Number(sub.total_questions) || 1;
        const earned = Number(sub.raw_score ?? sub.score) || 0;
        const pct = Number(sub.percentage) || 0;
        const att = sub.attempt_number || 1;
        const vStatus = sub.verify_status || 'SELESAI';
        const passed = pct >= (exam?.pass_mark || 50) && sub.result_label !== 'MENUNGGU SEMAKAN';

        let stageHtml = '<span class="status-pill status-warn">1. Menunggu Semakan PS</span>';
        if (vStatus === 'DISAHKAN_PS') stageHtml = '<span class="status-pill status-blue">2. Disahkan PS • Menunggu PVS</span>';
        if (vStatus === 'DISAHKAN_PVS') stageHtml = '<span class="status-pill status-active">✓ Lengkap PS &amp; PVS (Dalam Peti e-Portfolio)</span>';

        const resBadge = sub.needs_manual_grading || sub.result_label === 'MENUNGGU SEMAKAN'
            ? '<span class="status-pill status-warn">Menunggu Markah Subjektif</span>'
            : `<span class="status-pill ${passed ? 'status-active' : 'status-fail'}">${passed ? 'LULUS' : 'GAGAL'}</span>`;

        const warnCount = sub.tab_switch_count || 0;
        const integHtml = warnCount === 0
            ? '<span style="color:#1a7f37;font-size:11.5px;font-weight:600;">🛡️ Bersih</span>'
            : `<span style="color:#cf222e;font-size:11.5px;font-weight:700;">⚠️ ${warnCount}x Tukar Skrin</span>`;

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${escapeHtml(sub.students_master?.full_name || '-')}</strong><div style="font-size:11.5px;color:var(--gh-muted);">${escapeHtml(maskIc(sub.student_ic))} • ${new Date(sub.submitted_at).toLocaleString('ms-MY')}</div></td>
            <td><strong>${att === 1 ? 'Kali Pertama' : `Ulangan ${att - 1}`}</strong><div>${integHtml}</div></td>
            <td><strong>${earned} / ${maxM} (${pct}%)</strong><div style="margin-top:2px;">${resBadge}</div></td>
            <td>${stageHtml}</td>
            <td><div class="row-actions" style="display:flex;flex-wrap:wrap;gap:6px;"></div></td>
        `;

        const act = tr.querySelector('.row-actions');

        // Butang Mengikut Peranan (PS vs PVS vs Admin)
        if ((userRole === 'lecturer' || userRole === 'admin') && vStatus === 'SELESAI') {
            const bPs = document.createElement('button');
            bPs.className = 'btn btn-sm btn-accent';
            bPs.textContent = '🔍 Semak & Sahkan PS';
            bPs.addEventListener('click', () => openGradingModal(sub, exam, 'PS'));
            act.appendChild(bPs);
        }

        if ((userRole === 'pvs' || userRole === 'admin') && vStatus === 'DISAHKAN_PS') {
            const bPvs = document.createElement('button');
            bPvs.className = 'btn btn-sm btn-primary';
            bPvs.textContent = '✅ Verifikasi & Sahkan PVS';
            bPvs.addEventListener('click', () => openGradingModal(sub, exam, 'PVS'));
            act.appendChild(bPvs);
        }

        // Butang Lihat / Cetak Kertas Soalan & Jawapan Penuh ILKBS v3.1
        const bPrint = document.createElement('button');
        bPrint.className = 'btn btn-sm btn-outline';
        bPrint.textContent = '🖨️ Kertas Rasmi ILKBS';
        bPrint.addEventListener('click', () => openFullIlkbsPaperModal(sub, exam));
        act.appendChild(bPrint);

        // Butang Benarkan Ulangan jika GAGAL
        if (!passed && sub.result_label !== 'MENUNGGU SEMAKAN' && !sub.allow_repeat && att <= 3 && userRole !== 'pvs') {
            const bRep = document.createElement('button');
            bRep.className = 'btn btn-sm btn-outline';
            bRep.textContent = `Benarkan Ulangan ${att}`;
            bRep.addEventListener('click', async () => {
                if (!window.confirm(`Benarkan calon ini menduduki Ulangan ${att}? (Markah lulus ulangan dihadkan kepada Minimum Lulus).`)) return;
                await supabaseClient.from('submissions').update({ allow_repeat: true }).eq('id', sub.id);
                await loadExamSubmissions(examId);
            });
            act.appendChild(bRep);
        }

        tbody.appendChild(tr);
    });
}

// Buka Modal Semakan PS / Verifikasi PVS
async function openGradingModal(sub, exam, mode) {
    if (!staffProfile.signature_url || !staffProfile.full_name) {
        window.alert('Sila lengkapkan Nama Penuh, Cop Jawatan dan Tandatangan Digital anda terlebih dahulu (klik butang "✍️ Profil, Cop & Tandatangan" di penjuru kanan atas).');
        document.getElementById('btn-open-sig-modal').click();
        return;
    }

    activeGradingSub = sub;
    activeGradingExam = exam;

    const { data: ansRows, error } = await supabaseClient
        .from('submission_answers')
        .select('*, exam_questions(*)')
        .eq('submission_id', sub.id);

    if (error) { showAlert('Gagal memuatkan skrip jawapan: ' + error.message); return; }

    activeGradingAnswers = (ansRows || []).sort((a, b) => (a.exam_questions?.question_no || 1) - (b.exam_questions?.question_no || 1));

    const badge = document.getElementById('grade-stage-badge');
    badge.textContent = mode === 'PVS' ? 'Peringkat 2: Verifikasi Pegawai Verifikasi Subjek (PVS)' : 'Peringkat 1: Semakan & Pemarkahan Pengajar Subjek (PS)';
    badge.className = `status-pill ${mode === 'PVS' ? 'status-blue' : 'status-warn'}`;

    document.getElementById('grade-student-title').textContent = sub.students_master?.full_name || sub.student_ic;
    document.getElementById('grade-student-meta').textContent = `No. KP: ${sub.student_ic} • Kertas: ${exam.paper_code || exam.title}`;
    document.getElementById('grade-ps-comment').value = sub.ps_comment || '';
    document.getElementById('grade-ps-comment').disabled = mode === 'PVS';

    const hasManual = activeGradingAnswers.some((a) => (a.exam_questions?.question_type || 'MCQ') !== 'MCQ');
    document.getElementById('btn-ai-grade-all').classList.toggle('hidden', !(mode === 'PS' && hasManual));
    document.getElementById('btn-confirm-ps').classList.toggle('hidden', mode !== 'PS');
    document.getElementById('btn-confirm-pvs').classList.toggle('hidden', mode !== 'PVS');

    renderGradingAnswersList(mode === 'PS');
    document.getElementById('grade-modal').classList.remove('hidden');
}

function renderGradingAnswersList(canEditMarks) {
    const box = document.getElementById('grade-answers-list');
    box.innerHTML = '';

    activeGradingAnswers.forEach((item) => {
        const q = item.exam_questions || {};
        const qType = q.question_type || 'MCQ';
        const maxM = Number(q.marks) || 1;
        const div = document.createElement('div');
        div.className = `grade-card ${qType === 'MCQ' ? '' : 'manual-card'}`;

        if (qType === 'MCQ') {
            const chosenTxt = item.selected_option ? q[`option_${item.selected_option.toLowerCase()}`] : 'Tidak dijawab';
            div.innerHTML = `
                <div style="display:flex;justify-content:space-between;gap:8px;">
                    <strong>${q.question_no}. ${escapeHtml(q.question_text)}</strong>
                    <span class="status-pill ${item.is_correct ? 'status-active' : 'status-fail'}">
                        ${item.is_correct ? `✓ Betul (${maxM}/${maxM})` : `✗ Salah (Skema: ${escapeHtml(q.correct_answer)})`}
                    </span>
                </div>
                <div style="font-size:12.5px;color:var(--gh-muted);margin-top:4px;">
                    Jawapan Calon: <strong>${escapeHtml(item.selected_option || '-')}. ${escapeHtml(chosenTxt || '')}</strong>
                </div>
            `;
        } else if (qType === 'MATCHING') {
            let sPairs = {};
            try { sPairs = JSON.parse(item.answer_text || '{}') || {}; } catch (_) {}
            const keyPairs = Array.isArray(q.matching_pairs) ? q.matching_pairs : [];
            const rowsHtml = keyPairs.map((kp, i) => {
                const chosen = sPairs[kp.left] || '-';
                const ok = chosen.trim().toUpperCase() === (kp.right || '').trim().toUpperCase();
                return `<div style="display:flex;justify-content:space-between;gap:8px;padding:4px 0;border-bottom:1px dashed var(--gh-border);font-size:12px;">
                    <span><strong>${i + 1}. ${escapeHtml(kp.left)}</strong> &rarr; ${escapeHtml(chosen)}</span>
                    <span style="font-weight:700;color:${ok ? '#1a7f37' : '#cf222e'};">${ok ? '✓ Betul' : `✗ (Skema: ${escapeHtml(kp.right)})`}</span>
                </div>`;
            }).join('');

            div.innerHTML = `
                <div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:6px;">
                    <strong>${q.question_no}. ${escapeHtml(q.question_text)}</strong>
                    <span class="status-pill status-blue">Auto-Semak: ${item.marks_awarded ?? 0} / ${maxM}m</span>
                </div>
                ${rowsHtml}
            `;
        } else {
            const fileHtml = item.answer_file_url
                ? (item.answer_file_url.toLowerCase().endsWith('.pdf')
                    ? `<a href="${escapeHtml(item.answer_file_url)}" target="_blank" class="btn btn-sm btn-outline" style="margin:6px 0;">📄 Buka Fail PDF Tugasan Pelajar ↗</a>`
                    : `<img src="${escapeHtml(item.answer_file_url)}" style="max-height:220px;border:1px solid var(--gh-border);border-radius:6px;padding:4px;background:#fff;margin:6px 0;display:block;">`)
                : '';

            div.innerHTML = `
                <div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:6px;">
                    <strong>${q.question_no}. ${escapeHtml(q.question_text)}</strong>
                    <span class="status-pill status-blue">Maks: ${maxM} Markah</span>
                </div>
                ${q.rubric ? `<div style="font-size:12px;background:#f6f8fa;border:1px solid var(--gh-border);padding:6px 8px;border-radius:6px;margin-bottom:6px;"><strong>Skema / Rubrik:</strong> ${escapeHtml(q.rubric)}</div>` : ''}
                ${fileHtml}
                ${item.answer_text ? `<div style="font-size:13px;background:#fff;border:1px solid var(--gh-border);padding:8px;border-radius:6px;white-space:pre-line;margin-bottom:8px;">${escapeHtml(item.answer_text)}</div>` : ''}
                ${item.ai_feedback ? `<div style="font-size:12px;background:#fbefff;border:1px solid #d8b9ff;padding:6px 8px;border-radius:6px;margin-bottom:8px;color:#5a32a3;"><strong>🤖 Cadangan AI:</strong> ${escapeHtml(item.ai_feedback)} (${item.ai_suggested_marks ?? 0}/${maxM}m)</div>` : ''}
                <div class="grid-3" style="align-items:end;">
                    <div>
                        <label style="font-size:11.5px;font-weight:600;display:block;margin-bottom:3px;">Markah Diberi (0 - ${maxM})</label>
                        <input type="number" class="inp-grade-mark" data-id="${item.id}" min="0" max="${maxM}" step="0.5" value="${item.marks_awarded ?? 0}" ${canEditMarks ? '' : 'disabled'} style="width:100%;padding:5px 8px;border:2px solid #1f883d;border-radius:6px;font-weight:800;">
                    </div>
                    <div style="grid-column:span 2;">
                        <label style="font-size:11.5px;font-weight:600;display:block;margin-bottom:3px;">Catatan Pemeriksa PS (Pilihan)</label>
                        <input type="text" class="inp-grade-rem" data-id="${item.id}" value="${escapeHtml(item.ps_remark || '')}" ${canEditMarks ? '' : 'disabled'} placeholder="Catatan pen merah..." style="width:100%;padding:5px 8px;border:1px solid var(--gh-border);border-radius:6px;font-size:12.5px;">
                    </div>
               <div style="grid-column:span 2;">
                        <label style="font-size:11.5px;font-weight:600;display:block;margin-bottom:3px;">Catatan Pemeriksa PS (Pilihan)</label>
                        <input type="text" class="inp-grade-rem" data-id="${item.id}" value="${escapeHtml(item.ps_remark || '')}" ${canEditMarks ? '' : 'disabled'} placeholder="Catatan pen merah..." style="width:100%;padding:5px 8px;border:1px solid var(--gh-border);border-radius:6px;font-size:12.5px;">
                    </div>
                </div>
            `;
        }
            earned += a.is_correct ? qMax : 0;
        } else if (q.question_type === 'MATCHING') {
            earned += Number(a.marks_awarded || 0);
        } else {
            
            
        box.appendChild(div);
    });

    box.querySelectorAll('.inp-grade-mark').forEach((inp) => {
        inp.addEventListener('input', () => recalcLiveGradeModal());
    });
    recalcLiveGradeModal();
}

function recalcLiveGradeModal() {
    let earned = 0;
    let maxM = 0;
    activeGradingAnswers.forEach((a) => {
        const q = a.exam_questions || {};
        const qMax = Number(q.marks) || 1;
        maxM += qMax;
        if ((q.question_type || 'MCQ') === 'MCQ') {
            earned += a.is_correct ? qMax : 0;
        } else if (q.question_type === 'MATCHING') {
            earned += Number(a.marks_awarded || 0);
        } else {
            const inp = document.querySelector(`.inp-grade-mark[data-id="${a.id}"]`);
            const val = inp ? Math.min(qMax, Math.max(0, parseFloat(inp.value) || 0)) : Number(a.marks_awarded || 0);
            earned += val;
        }
    });

    const rawPct = maxM > 0 ? Number(((earned / maxM) * 100).toFixed(2)) : 0;
    const passMark = Number(activeGradingExam?.pass_mark) || 50;
    const passed = rawPct >= passMark;
    const att = Number(activeGradingSub?.attempt_number) || 1;
    const finalPct = (att > 1 && passed) ? Math.min(rawPct, passMark) : rawPct;

    document.getElementById('grade-live-score').textContent =
        `Markah: ${earned} / ${maxM} (${finalPct}%) — ${passed ? 'LULUS' : 'GAGAL'}`;
    return { earned, maxM, rawPct, finalPct, passed };
}

document.getElementById('btn-close-grade-modal').addEventListener('click', () => document.getElementById('grade-modal').classList.add('hidden'));

// Semak AI untuk Soalan Pendek
document.getElementById('btn-ai-grade-all').addEventListener('click', async () => {
    const apiKey = await getGeminiApiKey();
    if (!apiKey) { window.alert('Sila minta Admin simpan Kunci Gemini AI di tab Tetapan Admin & AI.'); return; }

    const manualItems = activeGradingAnswers.filter((a) => (a.exam_questions?.question_type || 'MCQ') !== 'MCQ');
    if (!manualItems.length) return;

    const btn = document.getElementById('btn-ai-grade-all');
    btn.disabled = true; btn.textContent = '⏳ AI Menyemak...';
    try {
        const payload = manualItems.map((a) => ({
            id: a.id,
            soalan: a.exam_questions?.question_text || '',
            markah_penuh: Number(a.exam_questions?.marks) || 5,
            skema: a.exam_questions?.rubric || 'Nilai mengikut ketepatan fakta',
            jawapan_pelajar: a.answer_text || '(Jawapan bergambar/lukisan)'
        }));
        const res = await callGeminiJson(apiKey, [{
            text: `Semak jawapan pelajar berikut berpandukan skema. Pulangkan JSON Array sahaja: [{"id":"...","markah":nombor,"ulasan":"ulasan ringkas BM"}]\nData: ${JSON.stringify(payload)}`
        }]);
        const arr = Array.isArray(res) ? res : [];
        arr.forEach((r) => {
            const target = activeGradingAnswers.find((x) => String(x.id) === String(r.id));
            if (!target) return;
            const qMax = Number(target.exam_questions?.marks) || 5;
            target.marks_awarded = Math.min(qMax, Math.max(0, parseFloat(r.markah) || 0));
            target.ai_suggested_marks = target.marks_awarded;
            target.ai_feedback = r.ulasan || '';
            target.ps_remark = target.ps_remark || target.ai_feedback;
        });
        renderGradingAnswersList(true);
    } catch (err) {
        window.alert('Ralat AI: ' + err.message);
    } finally {
        btn.disabled = false; btn.textContent = '🤖 Cadang Markah dengan AI';
    }
});

// Pengesahan Peringkat 1: PS
document.getElementById('btn-confirm-ps').addEventListener('click', async () => {
    if (!activeGradingSub) return;
    const btn = document.getElementById('btn-confirm-ps');
    btn.disabled = true; btn.textContent = 'Menyimpan pengesahan PS...';

    try {
        for (const a of activeGradingAnswers) {
            const q = a.exam_questions || {};
            if ((q.question_type || 'MCQ') !== 'MCQ') {
                const qMax = Number(q.marks) || 1;
                const inpM = document.querySelector(`.inp-grade-mark[data-id="${a.id}"]`);
                const inpR = document.querySelector(`.inp-grade-rem[data-id="${a.id}"]`);
                const mVal = inpM ? Math.min(qMax, Math.max(0, parseFloat(inpM.value) || 0)) : 0;
                const rVal = inpR ? inpR.value.trim() : '';

                await supabaseClient.from('submission_answers').update({
                    marks_awarded: mVal,
                    is_correct: mVal >= qMax * 0.5,
                    ps_remark: rVal || null,
                    ai_suggested_marks: a.ai_suggested_marks ?? null,
                    ai_feedback: a.ai_feedback || null,
                    graded_by_ps: true
                }).eq('id', a.id);
            }
        }

        const { earned, maxM, rawPct, finalPct, passed } = recalcLiveGradeModal();
        const att = Number(activeGradingSub.attempt_number) || 1;
        const defaultComment = !passed ? 'ULANG NILAI' : (att > 1 ? 'MINIMUM LULUS' : 'LULUS');
        const psComment = document.getElementById('grade-ps-comment').value.trim().toUpperCase() || defaultComment;

        const { error } = await supabaseClient.from('submissions').update({
            score: Math.round(earned),
            raw_score: earned,
            max_marks: maxM,
            raw_percentage: rawPct,
            percentage: finalPct,
            is_passed: passed,
            result_label: passed ? 'LULUS' : 'GAGAL',
            needs_manual_grading: false,
            ps_id: currentUserId,
            ps_comment: psComment,
            ps_verified_at: new Date().toISOString(),
            verify_status: 'DISAHKAN_PS'
        }).eq('id', activeGradingSub.id);

        if (error) throw new Error(error.message);
        document.getElementById('grade-modal').classList.add('hidden');
        showAlert('Pengesahan PS selesai! Rekod kini menunggu verifikasi PVS.', 'success');
        await loadExamSubmissions(activeGradingExam.id);
    } catch (err) {
        showAlert('Ralat pengesahan PS: ' + err.message);
    } finally {
        btn.disabled = false; btn.textContent = '✍️ Simpan Markah & Sahkan PS (Hantar ke PVS)';
    }
});

// Pengesahan Peringkat 2: PVS -> Lepaskan ke Peti e-Portfolio Pelajar!
document.getElementById('btn-confirm-pvs').addEventListener('click', async () => {
    if (!activeGradingSub) return;
    const btn = document.getElementById('btn-confirm-pvs');
    btn.disabled = true; btn.textContent = 'Mengesahkan Verifikasi PVS...';

    try {
        const { error } = await supabaseClient.from('submissions').update({
            pvs_id: currentUserId,
            pvs_verified_at: new Date().toISOString(),
            verify_status: 'DISAHKAN_PVS'
        }).eq('id', activeGradingSub.id);

        if (error) throw new Error(error.message);
        document.getElementById('grade-modal').classList.add('hidden');
        showAlert('Verifikasi PVS selesai! Kertas rasmi telah dilepaskan ke dalam Peti e-Portfolio Pelajar.', 'success');
        await loadExamSubmissions(activeGradingExam.id);
    } catch (err) {
        showAlert('Ralat verifikasi PVS: ' + err.message);
    } finally {
        btn.disabled = false; btn.textContent = '✅ Sahkan Verifikasi PVS (Lepaskan ke e-Portfolio Pelajar)';
    }
});

// ============================================================================
// 6. CETAKAN KERTAS SOALAN & JAWAPAN PENUH RASMI 100% FORMAT ILKBS VERSION 3.1
// ============================================================================
async function openFullIlkbsPaperModal(sub, exam) {
    const [{ data: ansRows }, { data: staffRows }] = await Promise.all([
        supabaseClient.from('submission_answers').select('*, exam_questions(*)').eq('submission_id', sub.id),
        supabaseClient.from('profiles').select('id, full_name, email, job_title, signature_url').in('id', [sub.ps_id, sub.pvs_id].filter(Boolean))
    ]);

    const sortedAns = (ansRows || []).sort((a, b) => (a.exam_questions?.question_no || 1) - (b.exam_questions?.question_no || 1));
    const staffMap = {};
    (staffRows || []).forEach((p) => { staffMap[p.id] = p; });

    const psInfo = staffMap[sub.ps_id] || null;
    const pvsInfo = staffMap[sub.pvs_id] || null;

    const group = groups.find((g) => g.id === activeGroupId);
    const maxM = Number(sub.max_marks) || Number(exam?.total_marks) || 1;
    const pct = Number(sub.percentage) || 0;
    const passed = pct >= (exam?.pass_mark || 50) && sub.result_label !== 'MENUNGGU SEMAKAN';
    const att = Number(sub.attempt_number) || 1;
    const semNum = String(sub.students_master?.semester || exam?.semester || group?.current_semester || '1').replace(/[^0-9]/g, '') || '1';

    const paperCode = exam?.paper_code || '-';
    const examTitleBM = (exam?.title || 'UJIAN TEORI 1').toUpperCase();
    const examTitleEN = EXAM_TITLE_EN_MAP[examTitleBM] || 'THEORY ASSESSMENT';
    const progCode = sub.students_master?.course_code || group?.code || '-';

    const rawSubMods = String(exam?.sub_modules || '').trim();
    const subModulesHtml = rawSubMods
        ? rawSubMods.split(/\r?\n/).map((line) => `<div>${escapeHtml(line)}</div>`).join('')
        : '-';

    // Pecahkan soalan kepada helaian halaman (4 soalan MCQ setiap muka surat supaya kemas A4)
    const questionPages = [];
    let bucket = [];
    let weight = 0;
    sortedAns.forEach((item) => {
        const q = item.exam_questions || {};
        const w = (q.question_type !== 'MCQ' || q.image_url) ? 2 : 1;
        if (weight + w > 4 && bucket.length > 0) {
            questionPages.push(bucket);
            bucket = [];
            weight = 0;
        }
        bucket.push(item);
        weight += w;
    });
    if (bucket.length > 0) questionPages.push(bucket);

    const totalPages = 1 + questionPages.length + 1; // Muka 1 + Helaian Soalan + Muka Akhir PS/PVS

    const renderCodeBar = (pageNo) => `
        <table class="ilkbs-codebar">
            <tr>
                <td style="width:16%;text-align:center;">Code</td>
                <td style="width:62%;text-align:center;font-weight:700;">${escapeHtml(paperCode)}</td>
                <td style="width:22%;text-align:center;">Page : ${pageNo} of ${totalPages}</td>
            </tr>
        </table>
    `;

    const renderFooter = () => `
        <div class="ilkbs-doc-footer">
            <div><strong>Cawangan Teknikal &amp; Kualiti Latihan</strong></div>
            <div>Version 3.1 (2022)</div>
        </div>
    `;

    // Bina HTML setiap halaman soalan penuh (Jawapan dibulatkan biru + tanda semakan merah)
    const questionPagesHtml = questionPages.map((items, pIdx) => {
        const qListHtml = items.map((it) => {
            const q = it.exam_questions || {};
            const qType = q.question_type || 'MCQ';
            const imgHtml = q.image_url ? `<div style="margin:6px 0 6px 18px;"><img src="${escapeHtml(q.image_url)}" style="max-height:150px;border:1px solid #ccc;padding:3px;"></div>` : '';

            if (qType === 'MCQ') {
                const optsHtml = ['A', 'B', 'C', 'D'].map((letter) => {
                    const isChosen = (it.selected_option || '').toUpperCase() === letter;
                    const optText = q[`option_${letter.toLowerCase()}`] || '';
                    const markIcon = isChosen
                        ? (it.is_correct ? '<span class="red-tick">✓</span>' : '<span class="red-tick">✗</span>')
                        : '';
                    return `
                        <div class="paper-opt-row">
                            <span class="${isChosen ? 'blue-pen-circle' : 'plain-opt-letter'}">${letter}.</span>
                            <span>${escapeHtml(optText)}</span>
                            ${markIcon}
                        </div>`;
                }).join('');

                return `
                    <div class="paper-q-item">
                        <div style="font-weight:700;margin-bottom:4px;">${q.question_no}. ${escapeHtml(q.question_text)} <span style="font-weight:400;font-size:10.5px;color:#444;">(${q.marks || 1} markah)</span></div>
                        ${imgHtml}
                        ${optsHtml}
                    </div>`;
            }

            // Soalan Struktur / Lukisan / Gambar
            return `
                <div class="paper-q-item">
                    <div style="display:flex;justify-content:space-between;gap:8px;font-weight:700;margin-bottom:4px;">
                        <span>${q.question_no}. ${escapeHtml(q.question_text)}</span>
                        <span style="color:#dc2626;border:1.5px solid #dc2626;padding:1px 7px;border-radius:4px;white-space:nowrap;">✓ ${it.marks_awarded ?? 0} / ${q.marks || 1}m</span>
                    </div>
                    ${imgHtml}
                    ${it.answer_file_url && !it.answer_file_url.toLowerCase().endsWith('.pdf') ? `<img src="${escapeHtml(it.answer_file_url)}" style="max-height:190px;border:1px solid #000;padding:4px;margin:4px 0 4px 18px;display:block;">` : ''}
                    ${it.answer_text ? `<div style="margin-left:18px;padding:6px 10px;border:1px solid #000;background:#f8fafc;color:#1e3a8a;font-weight:600;white-space:pre-line;">${escapeHtml(it.answer_text)}</div>` : ''}
                    ${it.ps_remark ? `<div style="margin-left:18px;margin-top:3px;font-size:10.5px;color:#dc2626;font-style:italic;">Ulasan PS: ${escapeHtml(it.ps_remark)}</div>` : ''}
                </div>`;
        }).join('');

        return `
            <div class="ilkbs-page">
                ${renderCodeBar(pIdx + 2)}
                ${pIdx === 0 ? `<div style="font-weight:700;border:1.2px solid #000;padding:5px 8px;margin-bottom:12px;text-align:center;">JAWAB SEMUA SOALAN / ANSWER ALL QUESTIONS</div>` : ''}
                ${qListHtml}
                ${renderFooter()}
            </div>`;
    }).join('');

    const psStampHtml = psInfo ? `
        ${psInfo.signature_url ? `<img src="${escapeHtml(psInfo.signature_url)}" class="sig-img-print" alt="TT PS">` : ''}
        <div class="official-stamp-text">
            ${escapeHtml(psInfo.full_name || psInfo.email)}<br>
            ${escapeHtml(psInfo.job_title || 'PENGAJAR SUBJEK (PS)')}<br>
            IKTBN CHEMBONG
        </div>` : '&nbsp;';

    const pvsStampHtml = pvsInfo ? `
        ${pvsInfo.signature_url ? `<img src="${escapeHtml(pvsInfo.signature_url)}" class="sig-img-print" alt="TT PVS">` : ''}
        <div class="official-stamp-text">
            ${escapeHtml(pvsInfo.full_name || pvsInfo.email)}<br>
            ${escapeHtml(pvsInfo.job_title || 'PEGAWAI VERIFIKASI SUBJEK (PVS)')}<br>
            IKTBN CHEMBONG
        </div>` : '&nbsp;';

    const isUlangNilai = !passed;
    const isMinLulus = passed && att > 1;

    document.getElementById('official-print-content').innerHTML = `
        <!-- HALAMAN 1: MUKA HADAPAN RASMI ILKBS VERSION 3.1 -->
        <div class="ilkbs-page">
            ${renderCodeBar(1)}
            <table class="ilkbs-logo-header">
                <tr>
                    <td style="width:20%;text-align:left;"><img src="${KBS_LOGO_URL}" class="ilkbs-logo-img" alt="KBS" onerror="this.style.display='none'"></td>
                    <td style="width:60%;text-align:center;">
                        <div style="font-size:11px;font-weight:700;">KEMENTERIAN BELIA DAN SUKAN</div>
                        <div style="font-size:13.5px;font-weight:700;margin-top:2px;">INSTITUSI LATIHAN KEMAHIRAN BELIA DAN SUKAN</div>
                        <div style="font-size:15.5px;font-weight:700;margin-top:8px;">${escapeHtml(examTitleBM)}</div>
                        <div style="font-size:12px;font-style:italic;font-weight:700;">(${escapeHtml(examTitleEN)})</div>
                    </td>
                    <td style="width:20%;text-align:right;"><img src="${ILKBS_LOGO_URL}" class="ilkbs-logo-img" alt="ILKBS" onerror="this.style.display='none'"></td>
                </tr>
            </table>

            <table class="ilkbs-box-table">
                <tr>
                    <td style="width:28%;"><span class="lbl-bm">KOD DAN NAMA SUBJEK /</span><span class="lbl-en">SUBJECT'S CODE AND NAME</span></td>
                    <td style="width:16%;text-align:center;" class="val-strong">${escapeHtml(exam?.subject_code || '-')}</td>
                    <td style="width:34%;" class="val-strong">${escapeHtml(exam?.subject_name || exam?.course_name || '-')}</td>
                    <td style="width:14%;text-align:center;"><span class="lbl-bm">TAHAP / LEVEL</span></td>
                    <td style="width:8%;text-align:center;" class="val-strong">${escapeHtml(exam?.level || '1')}</td>
                </tr>
                <tr>
                    <td><span class="lbl-bm">NOMBOR DAN TAJUK MODUL /</span><span class="lbl-en">MODULE TITLE AND NUMBER</span></td>
                    <td colspan="2" class="val-strong">${escapeHtml(exam?.module_title || '-')}</td>
                    <td style="text-align:center;"><span class="lbl-bm">SEMESTER</span></td>
                    <td style="text-align:center;" class="val-strong">${escapeHtml(semNum)}</td>
                </tr>
                <tr>
                    <td><span class="lbl-bm">NOMBOR DAN NAMA SUB MODUL /</span><span class="lbl-en">SUB MODULE NUMBER AND NAME</span></td>
                    <td colspan="4" class="val-strong" style="line-height:1.45;">${subModulesHtml}</td>
                </tr>
                <tr>
                    <td><span class="lbl-bm">NAMA CALON /</span><span class="lbl-en">CANDIDATE'S NAME</span></td>
                    <td colspan="4" class="val-strong">${escapeHtml(sub.students_master?.full_name || '-')}</td>
                </tr>
                <tr>
                    <td><span class="lbl-bm">NO. KAD PENGENALAN /</span><span class="lbl-en">IC NUMBER</span></td>
                    <td colspan="2" class="val-strong">${escapeHtml(sub.student_ic)}</td>
                    <td style="text-align:center;"><span class="lbl-bm">TEMPOH /</span><span class="lbl-en">DURATION:</span></td>
                    <td style="text-align:center;" class="val-strong">${escapeHtml(exam?.duration_minutes || 30)} MINIT</td>
                </tr>
                <tr>
                    <td><span class="lbl-bm">KOD PROGRAM /</span><span class="lbl-en">PROGRAMME CODE</span></td>
                    <td colspan="2" class="val-strong">${escapeHtml(progCode)}</td>
                    <td style="text-align:center;"><span class="lbl-bm">MARKAH /</span><span class="lbl-en">SCORE:</span></td>
                    <td style="text-align:center;font-size:14px;color:#dc2626;" class="val-strong">${pct} %</td>
                </tr>
                <tr>
                    <td><span class="lbl-bm">* PENILAIAN /</span><span class="lbl-en">ASSESSMENT</span></td>
                    <td style="text-align:center;"><span class="opt-circle ${att === 1 ? 'is-circled' : ''}">KALI<br>PERTAMA</span></td>
                    <td colspan="3">
                        <div style="display:flex;align-items:center;justify-content:space-around;">
                            <span class="lbl-bm">ULANGAN / REPEAT</span>
                            <div>
                                <span class="num-circle ${att === 2 ? 'is-circled' : ''}">1</span>
                                <span class="num-circle ${att === 3 ? 'is-circled' : ''}">2</span>
                                <span class="num-circle ${att >= 4 ? 'is-circled' : ''}">3</span>
                            </div>
                        </div>
                    </td>
                </tr>
                <tr>
                    <td><span class="lbl-bm">TARIKH PENILAIAN /</span><span class="lbl-en">ASSESSMENT DATE</span></td>
                    <td colspan="4" class="val-strong">${escapeHtml(formatDateMY(sub.submitted_at))}</td>
                </tr>
                <tr>
                    <td><span class="lbl-bm">* KEPUTUSAN /</span><span class="lbl-en">RESULT</span></td>
                    <td colspan="2" style="text-align:center;"><span class="opt-circle ${passed ? 'is-circled' : ''}">LULUS / PASSED</span></td>
                    <td colspan="2" style="text-align:center;"><span class="opt-circle ${!passed ? 'is-circled' : ''}">GAGAL / FAILED</span></td>
                </tr>
            </table>
            <div class="ilkbs-footnote">Bulatkan pada yang bertanda (*)</div>
            ${renderFooter()}
        </div>

        <!-- HALAMAN 2..N-1: SOALAN PENUH BESERTA BULATAN JAWAPAN CALON & SEMAKAN MERAH -->
        ${questionPagesHtml}

        <!-- HALAMAN AKHIR: JADUAL PENGESAHAN & COP RASMI PS / PVS -->
        <div class="ilkbs-page">
            ${renderCodeBar(totalPages)}
            <table class="ilkbs-box-table" style="margin-top:10px;">
                <tr>
                    <td style="width:36%;"><span class="lbl-bm">MARKAH KESELURUHAN /</span><span class="lbl-en">TOTAL MARK</span></td>
                    <td colspan="2" style="text-align:center;font-size:16px;font-weight:700;color:#dc2626;">
                        <span style="display:inline-block;min-width:120px;border-bottom:1.5px solid #000;padding-bottom:2px;">${pct}</span> %
                    </td>
                </tr>
                <tr>
                    <td><span class="lbl-bm">* KEPUTUSAN / RESULT</span></td>
                    <td style="width:32%;text-align:center;"><span class="opt-circle ${passed ? 'is-circled' : ''}">LULUS</span></td>
                    <td style="width:32%;text-align:center;"><span class="opt-circle ${!passed ? 'is-circled' : ''}">GAGAL</span></td>
                </tr>
                <tr>
                    <td style="vertical-align:top;padding-top:10px !important;">
                        <span class="lbl-bm" style="text-decoration:underline;margin-bottom:12px;">PENGAJAR SUBJEK (PS) :</span>
                        <span class="lbl-bm">NAMA DAN TANDATANGAN /</span><span class="lbl-en">NAME AND SIGNATURE</span>
                    </td>
                    <td colspan="2" class="stamp-box-cell">${psStampHtml}</td>
                </tr>
                <tr>
                    <td><span class="lbl-bm">TARIKH SEMAKAN /</span><span class="lbl-en">MARKING DATE</span></td>
                    <td colspan="2" class="val-strong">${escapeHtml(formatDateMY(sub.ps_verified_at))}</td>
                </tr>
                <tr>
                    <td><span class="lbl-bm">* ULASAN PS / PS's COMMENT</span></td>
                    <td colspan="2" style="text-align:center;">
                        <span class="opt-circle ${isUlangNilai ? 'is-circled' : ''}">ULANG NILAI</span>
                        <span style="font-weight:700;margin:0 6px;">/</span>
                        <span class="opt-circle ${isMinLulus ? 'is-circled' : ''}">MINIMUM LULUS</span>
                    </td>
                </tr>
                <tr>
                    <td style="vertical-align:top;padding-top:10px !important;">
                        <span class="lbl-bm" style="text-decoration:underline;margin-bottom:12px;">PEGAWAI VERIFIKASI SUBJEK (PVS) :</span>
                        <span class="lbl-bm">NAMA DAN TANDATANGAN /</span><span class="lbl-en">NAME AND SIGNATURE</span>
                    </td>
                    <td colspan="2" class="stamp-box-cell">${pvsStampHtml}</td>
                </tr>
                <tr>
                    <td><span class="lbl-bm">TARIKH PENGESAHAN /</span><span class="lbl-en">VALIDATION DATE</span></td>
                    <td colspan="2" class="val-strong">${escapeHtml(formatDateMY(sub.pvs_verified_at))}</td>
                </tr>
            </table>
            <div class="ilkbs-footnote">Bulatkan pada yang bertanda (*)</div>
            ${renderFooter()}
        </div>
    `;

    document.getElementById('paper-modal').classList.remove('hidden');
}

document.getElementById('btn-close-modal').addEventListener('click', () => document.getElementById('paper-modal').classList.add('hidden'));
document.getElementById('btn-print-paper').addEventListener('click', () => window.print());

// ============================================================================
// 7. MOD ADMIN (KUNCI AI, SESI, KURSUS & PERANAN PENGGUNA PS / PVS / ADMIN)
// ============================================================================
async function checkGeminiKeyStatus() {
    const k = await getGeminiApiKey();
    const el = document.getElementById('gemini-key-status');
    if (k) {
        document.getElementById('admin-gemini-key').value = k;
        el.textContent = `✓ Kunci Gemini AI aktif tersimpan (...${k.slice(-4)})`;
        el.style.color = '#1a7f37';
    } else {
        el.textContent = 'Belum ada kunci Gemini AI disimpan.';
    }
}

document.getElementById('btn-save-gemini-key').addEventListener('click', async () => {
    const val = document.getElementById('admin-gemini-key').value.trim();
    if (!val) return;
    const { error } = await supabaseClient.from('ai_settings').upsert({ key: 'gemini_api_key', value: val, updated_at: new Date().toISOString() }, { onConflict: 'key' });
    if (error) { showAlert('Gagal simpan kunci AI: ' + error.message); return; }
    showAlert('Kunci Gemini AI berjaya disimpan!', 'success');
    await checkGeminiKeyStatus();
});

function renderAdminMasterTables() {
    const sTbody = document.getElementById('admin-sessions-tbody');
    sTbody.innerHTML = '';
    refSessions.forEach((s) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `<td>${escapeHtml(s.session_code)}</td><td><button class="btn btn-sm btn-danger-outline">Padam</button></td>`;
        tr.querySelector('button').addEventListener('click', async () => {
            if (!window.confirm(`Padam sesi ${s.session_code}?`)) return;
            await supabaseClient.from('ref_sessions').delete().eq('id', s.id);
            await loadMasterData();
        });
        sTbody.appendChild(tr);
    });

    const cTbody = document.getElementById('admin-courses-tbody');
    cTbody.innerHTML = '';
    refCourses.forEach((c) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `<td><strong>${escapeHtml(c.code)}</strong></td><td>${escapeHtml(c.name)}</td><td><button class="btn btn-sm btn-danger-outline">Padam</button></td>`;
        tr.querySelector('button').addEventListener('click', async () => {
            if (!window.confirm(`Padam kursus ${c.code}?`)) return;
            await supabaseClient.from('ref_courses').delete().eq('id', c.id);
            await loadMasterData();
        });
        cTbody.appendChild(tr);
    });
}

document.getElementById('admin-session-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const val = document.getElementById('admin-session-input').value.trim();
    if (!val) return;
    await supabaseClient.from('ref_sessions').insert({ session_code: val });
    document.getElementById('admin-session-input').value = '';
    await loadMasterData();
});

document.getElementById('admin-course-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const code = document.getElementById('admin-course-code').value.trim().toUpperCase();
    const name = document.getElementById('admin-course-name').value.trim().toUpperCase();
    if (!code || !name) return;
    await supabaseClient.from('ref_courses').upsert({ code, name }, { onConflict: 'code' });
    document.getElementById('admin-course-form').reset();
    await loadMasterData();
});

document.getElementById('btn-upload-courses').addEventListener('click', async () => {
    const file = document.getElementById('admin-course-excel').files[0];
    if (!file) return;
    const wb = XLSX.read(new Uint8Array(await file.arrayBuffer()), { type: 'array' });
    const raw = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '' });
    const hIdx = raw.findIndex((r) => r.some((c) => ['kod kursus', 'code'].includes(String(c).trim().toLowerCase())));
    if (hIdx === -1) { showAlert('Tajuk lajur "Kod Kursus" tidak ditemui.'); return; }
    const headers = raw[hIdx].map((h) => String(h || '').trim().toLowerCase());
    const cIdx = headers.indexOf('kod kursus') !== -1 ? headers.indexOf('kod kursus') : headers.indexOf('code');
    const nIdx = headers.indexOf('nama kursus') !== -1 ? headers.indexOf('nama kursus') : headers.indexOf('name');
    const map = new Map();
    raw.slice(hIdx + 1).forEach((r) => {
        const code = String(r[cIdx] || '').trim().toUpperCase();
        const name = String(r[nIdx] || '').trim().toUpperCase();
        if (code && name) map.set(code, { code, name });
    });
    const list = Array.from(map.values());
    if (list.length) await supabaseClient.from('ref_courses').upsert(list, { onConflict: 'code' });
    document.getElementById('admin-course-excel').value = '';
    await loadMasterData();
});

async function loadAdminUsers() {
    const tbody = document.getElementById('admin-users-tbody');
    const { data } = await supabaseClient.from('profiles').select('id, email, full_name, job_title, signature_url, role').order('email');
    tbody.innerHTML = '';
    (data || []).forEach((u) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${escapeHtml(u.email)}</td>
            <td><strong>${escapeHtml(u.full_name || '-')}</strong><div style="font-size:11px;color:var(--gh-muted);">${escapeHtml(u.job_title || '')}</div></td>
            <td>${u.signature_url ? '<span class="status-pill status-active">✓ Ada</span>' : '<span class="status-pill status-inactive">Tiada</span>'}</td>
            <td></td>
        `;
        const sel = document.createElement('select');
        sel.className = 'filter-select';
        [
            { v: 'student', l: 'student (Pelajar)' },
            { v: 'lecturer', l: 'lecturer (PS - Pengajar)' },
            { v: 'pvs', l: 'pvs (PVS - Verifikasi)' },
            { v: 'admin', l: 'admin (Admin / CPKK)' }
        ].forEach((r) => {
            const o = document.createElement('option'); o.value = r.v; o.textContent = r.l;
            if (u.role === r.v) o.selected = true;
            sel.appendChild(o);
        });
        sel.addEventListener('change', async () => {
            const { error } = await supabaseClient.from('profiles').update({ role: sel.value }).eq('id', u.id);
            if (error) showAlert(error.message);
            else showAlert(`Peranan ${u.email} dikemas kini kepada ${sel.value}.`, 'success');
        });
        tr.children[3].appendChild(sel);
        tbody.appendChild(tr);
    });
}

document.addEventListener('DOMContentLoaded', initLecturer);
