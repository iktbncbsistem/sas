// js/lecturer.js
const authGuard = document.getElementById('auth-guard');
const lecturerApp = document.getElementById('lecturer-app');
const lecturerEmailEl = document.getElementById('lecturer-email');
const globalAlert = document.getElementById('global-alert');
const btnLogout = document.getElementById('btn-logout');

// Elemen Sidebar & Sembunyi Sidebar
const sidebarGroups = document.getElementById('sidebar-groups');
const btnToggleClose = document.getElementById('btn-toggle-sidebar-close');
const btnToggleOpen = document.getElementById('btn-toggle-sidebar-open');
const groupListContainer = document.getElementById('group-list');
const btnCreateGroup = document.getElementById('btn-create-group');
const activeGroupCrumb = document.getElementById('active-group-crumb');
const activeGroupDesc = document.getElementById('active-group-desc');

let groups = [];
let activeGroupId = null; // null bermaksud paparan 'Semua Kumpulan' jika tiada kumpulan dipilih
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

// 1. Kawalan Sembunyi / Collapse Sidebar
btnToggleClose.addEventListener('click', () => {
    sidebarGroups.classList.add('collapsed');
    btnToggleOpen.style.display = 'block';
});

btnToggleOpen.addEventListener('click', () => {
    sidebarGroups.classList.remove('collapsed');
    btnToggleOpen.style.display = 'none';
});

// Semak sesi & pastikan role === 'lecturer'
async function initLecturer() {
    const { data: { session } } = await supabaseClient.auth.getSession();
    if (!session) {
        window.location.replace('index.html');
        return;
    }

    const { data: profile, error } = await supabaseClient
        .from('profiles')
        .select('role, email')
        .eq('id', session.user.id)
        .single();

    if (error || !profile || profile.role !== 'lecturer') {
        window.location.replace('index.html');
        return;
    }

    lecturerEmailEl.textContent = profile.email;
    authGuard.classList.add('hidden');
    lecturerApp.classList.remove('hidden');

    renderAnswerSchemeGrid(parseInt(document.getElementById('exam-total-q').value, 10) || 10);
    await loadGroups();
}

btnLogout.addEventListener('click', async () => {
    await supabaseClient.auth.signOut();
    window.location.replace('index.html');
});

// Tukar Tab
document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
        document.querySelectorAll('.panel').forEach((p) => p.classList.add('hidden'));
        btn.classList.add('active');
        document.getElementById(btn.dataset.tab).classList.remove('hidden');
    });
});

// ============================================================================
// 2. PENGURUSAN KUMPULAN (GROUPS)
// ============================================================================
async function loadGroups() {
    const { data, error } = await supabaseClient
        .from('groups')
        .select('*')
        .order('code', { ascending: true });

    groups = data || [];
    renderGroupList();

    // Jika ada kumpulan, pilih yang pertama, jika tiada, kosongkan
    if (groups.length > 0 && !activeGroupId) {
        selectGroup(groups[0].id);
    } else if (activeGroupId) {
        selectGroup(activeGroupId);
    } else {
        activeGroupCrumb.textContent = "Sila Cipta Kumpulan Baru";
        activeGroupDesc.textContent = "";
        allStudents = [];
        applyStudentFilters(true);
    }
}

function renderGroupList() {
    groupListContainer.innerHTML = '';
    if (!groups.length) {
        groupListContainer.innerHTML = '<div style="color: var(--gh-muted); font-size: 12px; padding: 8px;">Tiada kumpulan. Sila klik + Kumpulan Baru.</div>';
        return;
    }

    groups.forEach((g) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `group-item ${g.id === activeGroupId ? 'active' : ''}`;
        btn.addEventListener('click', () => selectGroup(g.id));

        const codeDiv = document.createElement('div');
        codeDiv.className = 'group-code';
        codeDiv.textContent = `${g.code} • ${g.session}`;

        const nameDiv = document.createElement('div');
        nameDiv.className = 'group-name';
        nameDiv.textContent = g.course_name;

        btn.append(codeDiv, nameDiv);
        groupListContainer.appendChild(btn);
    });
}

async function selectGroup(groupId) {
    activeGroupId = groupId;
    renderGroupList();

    const group = groups.find((g) => g.id === groupId);
    if (group) {
        activeGroupCrumb.textContent = `${group.code} • ${group.session}`;
        activeGroupDesc.textContent = `(${group.course_name})`;
    }

    await loadStudents();
    await loadExams();
}

btnCreateGroup.addEventListener('click', async () => {
    const code = window.prompt("Masukkan Kod Kursus (cth: SAE 03):");
    if (!code) return;
    const session = window.prompt("Masukkan Sesi Pengambilan (cth: 202607):");
    if (!session) return;
    const courseName = window.prompt("Masukkan Nama Penuh Kursus (cth: SIJIL LANJUTAN TEKNOLOGI AUTOMOTIF):");
    if (!courseName) return;

    const { data: { session: authSess } } = await supabaseClient.auth.getSession();
    const { data, error } = await supabaseClient
        .from('groups')
        .insert({
            code: code.trim().toUpperCase(),
            session: session.trim(),
            course_name: courseName.trim().toUpperCase(),
            created_by: authSess.user.id
        })
        .select()
        .single();

    if (error) {
        showAlert('Gagal mencipta kumpulan: ' + error.message);
        return;
    }

    showAlert('Kumpulan berjaya dicipta!', 'success');
    activeGroupId = data.id;
    await loadGroups();
});

// ============================================================================
// 3. SENARAI PELAJAR (FILTER, PAGINATION & CHECKBOX)
// ============================================================================
document.getElementById('btn-toggle-pii').addEventListener('click', () => {
    showFullPii = !showFullPii;
    document.getElementById('btn-toggle-pii').textContent = showFullPii ? 'Sembunyi No. KP' : 'Papar No. KP Penuh';
    renderStudentsTable();
});

async function loadStudents() {
    const tbody = document.getElementById('students-tbody');
    if (!activeGroupId) {
        tbody.innerHTML = '<tr><td colspan="10">Sila pilih atau cipta kumpulan terlebih dahulu.</td></tr>';
        return;
    }

    const { data, error } = await supabaseClient
        .from('students_master')
        .select('*')
        .eq('group_id', activeGroupId)
        .order('full_name', { ascending: true });

    if (error) {
        tbody.innerHTML = '<tr><td colspan="10">Gagal memuatkan senarai pelajar.</td></tr>';
        return;
    }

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

    genders.forEach((g) => {
        const opt = document.createElement('option');
        opt.value = g;
        opt.textContent = g;
        gSel.appendChild(opt);
    });

    races.forEach((r) => {
        const opt = document.createElement('option');
        opt.value = r;
        opt.textContent = r;
        rSel.appendChild(opt);
    });
}

function applyStudentFilters(resetPage = true) {
    const fSession = document.getElementById('f-session').value.trim().toLowerCase();
    const fCode = document.getElementById('f-code').value.trim().toLowerCase();
    const fCourse = document.getElementById('f-course').value.trim().toLowerCase();
    const fIc = document.getElementById('f-ic').value.trim().toLowerCase();
    const fName = document.getElementById('f-name').value.trim().toLowerCase();
    const fGender = document.getElementById('f-gender').value;
    const fRace = document.getElementById('f-race').value;
    const fMatric = document.getElementById('f-matric').value.trim().toLowerCase();
    const fStatus = document.getElementById('f-status').value;

    filteredStudents = allStudents.filter((s) => {
        if (fSession && !(s.intake_session || '').toLowerCase().includes(fSession)) return false;
        if (fCode && !(s.course_code || '').toLowerCase().includes(fCode)) return false;
        if (fCourse && !(s.course_name || '').toLowerCase().includes(fCourse)) return false;
        if (fIc && !(s.ic_number || '').toLowerCase().includes(fIc)) return false;
        if (fName && !(s.full_name || '').toLowerCase().includes(fName)) return false;
        if (fGender && s.gender !== fGender) return false;
        if (fRace && s.race !== fRace) return false;
        if (fMatric && !(s.source_updated_at || '').toLowerCase().includes(fMatric)) return false;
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
        td.colSpan = 10;
        td.textContent = allStudents.length ? 'Tiada rekod sepadan dengan tapisan.' : 'Belum ada senarai pelajar dimuat naik.';
        tr.appendChild(td);
        tbody.appendChild(tr);
        updateSelectionUI(pageData);
        return;
    }

    pageData.forEach((s) => {
        const tr = document.createElement('tr');

        // Checkbox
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
            s.intake_session || '-',
            s.course_code || '-',
            s.course_name || '-',
            maskIc(s.ic_number),
            s.full_name || '-',
            s.gender || '-',
            s.race || '-',
            s.source_updated_at || '-',
            s.user_id ? 'Sudah Diikat' : 'Belum Daftar'
        ];
        cells.forEach((val, idx) => {
            const td = document.createElement('td');
            td.textContent = val;
            if (idx === 8) {
                td.style.fontWeight = '600';
                td.style.color = s.user_id ? '#1a7f37' : '#656d76';
            }
            tr.appendChild(td);
        });
        tbody.appendChild(tr);
    });

    updateSelectionUI(pageData);
}

function updateSelectionUI(pageData) {
    const btnDel = document.getElementById('btn-delete-selected');
    document.getElementById('selected-count').textContent = selectedIcs.size;
    if (selectedIcs.size > 0) btnDel.classList.remove('hidden');
    else btnDel.classList.add('hidden');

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
    if (!window.confirm(`Padam ${selectedIcs.size} rekod pelajar yang dipilih daripada kumpulan ini?`)) return;

    const { error } = await supabaseClient
        .from('students_master')
        .delete()
        .in('ic_number', Array.from(selectedIcs));

    if (error) {
        showAlert('Gagal memadam rekod: ' + error.message);
        return;
    }

    showAlert(`Berjaya memadam ${selectedIcs.size} rekod pelajar.`, 'success');
    await loadStudents();
});

// Penapis Lajur
['f-session', 'f-code', 'f-course', 'f-ic', 'f-name', 'f-matric'].forEach((id) => {
    document.getElementById(id).addEventListener('input', () => applyStudentFilters(true));
});
['f-gender', 'f-race', 'f-status'].forEach((id) => {
    document.getElementById(id).addEventListener('change', () => applyStudentFilters(true));
});

// Pagination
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

// Muat Naik Excel ke Kumpulan Aktif
document.getElementById('btn-upload-students').addEventListener('click', async () => {
    if (!activeGroupId) {
        showAlert('Sila pilih atau cipta kumpulan terlebih dahulu.');
        return;
    }

    const fileInput = document.getElementById('excel-file');
    const file = fileInput.files[0];
    if (!file) {
        showAlert('Sila pilih fail .xlsx atau .csv terlebih dahulu.');
        return;
    }

    const reader = new FileReader();
    reader.onload = async (e) => {
        try {
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, { type: 'array' });
            const firstSheet = workbook.Sheets[workbook.SheetNames[0]];

            const rawRows = XLSX.utils.sheet_to_json(firstSheet, { header: 1, defval: '' });
            const headerRowIndex = rawRows.findIndex((row) =>
                row.some((cell) => {
                    const txt = String(cell).trim().toLowerCase();
                    return txt === 'no. kad pengenalan' || txt === 'ic_number';
                })
            );

            if (headerRowIndex === -1) {
                showAlert('Tajuk lajur "No. Kad Pengenalan" tidak ditemui.');
                return;
            }

            const rows = XLSX.utils.sheet_to_json(firstSheet, {
                range: headerRowIndex,
                defval: ''
            });

            const uniqueMap = new Map();
            rows.forEach((r) => {
                let ic = String(r['No. Kad Pengenalan'] || r.ic_number || '').replace(/[^0-9]/g, '').trim();
                if (ic.length === 11) ic = '0' + ic;

                const fullName = String(r['Nama Pelajar'] || r.full_name || '').trim();
                const courseName = String(r['Nama Kursus'] || r.course_name || '').trim();

                if (ic.length === 12 && fullName && courseName) {
                    uniqueMap.set(ic, {
                        ic_number: ic,
                        full_name: fullName,
                        intake_session: String(r['Sesi Pengambilan'] || r.intake_session || '-').trim(),
                        course_code: String(r['Kod Kursus'] || r.course_code || '-').trim(),
                        course_name: courseName,
                        gender: String(r['Jantina'] || r.gender || '-').trim(),
                        race: String(r['Bangsa'] || r.race || '-').trim(),
                        source_updated_at: String(r['No. Matrik'] || r['Tarikh Dikemaskini'] || r.source_updated_at || '-').trim(),
                        semester: String(r['Semester'] || r.semester || '-').trim(),
                        group_id: activeGroupId // Ikat ke kumpulan aktif
                    });
                }
            });

            const formatted = Array.from(uniqueMap.values());
            if (!formatted.length) {
                showAlert('Tiada rekod sah ditemui.');
                return;
            }

            const { error } = await supabaseClient
                .from('students_master')
                .upsert(formatted, { onConflict: 'ic_number' });

            if (error) {
                showAlert('Ralat menyimpan senarai pelajar: ' + error.message);
                return;
            }

            fileInput.value = '';
            showAlert(`Berjaya memuat naik ${formatted.length} rekod pelajar ke kumpulan ini.`, 'success');
            await loadStudents();
        } catch (err) {
            showAlert('Gagal membaca fail Excel.');
        }
    };
    reader.readAsArrayBuffer(file);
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
        label.textContent = `S${i}:`;
        label.style.fontWeight = '600';

        const select = document.createElement('select');
        select.dataset.q = String(i);
        ['A', 'B', 'C', 'D'].forEach((opt) => {
            const o = document.createElement('option');
            o.value = opt;
            o.textContent = opt;
            select.appendChild(o);
        });

        item.appendChild(label);
        item.appendChild(select);
        grid.appendChild(item);
    }
}

document.getElementById('exam-total-q').addEventListener('change', (e) => {
    renderAnswerSchemeGrid(parseInt(e.target.value, 10) || 1);
});

document.getElementById('exam-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!activeGroupId) {
        showAlert('Sila pilih kumpulan terlebih dahulu.');
        return;
    }

    const title = document.getElementById('exam-title').value.trim();
    const pdfFile = document.getElementById('exam-pdf').files[0];
    const totalQ = parseInt(document.getElementById('exam-total-q').value, 10);

    if (!pdfFile || pdfFile.type !== 'application/pdf') {
        showAlert('Sila pilih fail berformat PDF sahaja.');
        return;
    }

    const answerKey = {};
    document.querySelectorAll('#answer-scheme-grid select').forEach((sel) => {
        answerKey[sel.dataset.q] = sel.value;
    });

    const btnSave = document.getElementById('btn-save-exam');
    btnSave.disabled = true;
    btnSave.textContent = 'Memuat naik PDF...';

    const filePath = `${Date.now()}_${pdfFile.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const { error: uploadErr } = await supabaseClient.storage
        .from('exam-papers')
        .upload(filePath, pdfFile, { contentType: 'application/pdf' });

    if (uploadErr) {
        showAlert('Gagal memuat naik PDF: ' + uploadErr.message);
        btnSave.disabled = false;
        btnSave.textContent = 'Simpan & Aktifkan Penilaian';
        return;
    }

    const activeGroup = groups.find(g => g.id === activeGroupId);
    const { data: { session } } = await supabaseClient.auth.getSession();

    const { error: insertErr } = await supabaseClient.from('exams').insert({
        title,
        course_name: activeGroup?.course_name || '',
        pdf_path: filePath,
        total_questions: totalQ,
        answer_key: answerKey,
        is_active: true,
        created_by: session.user.id,
        group_id: activeGroupId // Ikat ke kumpulan
    });

    btnSave.disabled = false;
    btnSave.textContent = 'Simpan & Aktifkan Penilaian';

    if (insertErr) {
        showAlert('Gagal menyimpan penilaian: ' + insertErr.message);
        return;
    }

    document.getElementById('exam-form').reset();
    renderAnswerSchemeGrid(10);
    showAlert('Penilaian berjaya diaktifkan bagi kumpulan ini!', 'success');
    await loadExams();
});

async function loadExams() {
    const tbody = document.getElementById('exams-tbody');
    const selectRes = document.getElementById('result-exam-select');

    if (!activeGroupId) {
        tbody.innerHTML = '<tr><td colspan="4">Pilih kumpulan terlebih dahulu.</td></tr>';
        return;
    }

    const { data, error } = await supabaseClient
        .from('exams')
        .select('*')
        .eq('group_id', activeGroupId)
        .order('created_at', { ascending: false });

    if (error) {
        tbody.innerHTML = '<tr><td colspan="4">Gagal memuatkan penilaian.</td></tr>';
        return;
    }

    currentExams = data || [];
    tbody.innerHTML = '';
    selectRes.innerHTML = '<option value="">-- Pilih Penilaian --</option>';

    if (!currentExams.length) {
        const tr = document.createElement('tr');
        const td = document.createElement('td');
        td.colSpan = 4;
        td.textContent = 'Belum ada penilaian untuk kumpulan ini.';
        tr.appendChild(td);
        tbody.appendChild(tr);
        return;
    }

    currentExams.forEach((ex) => {
        const opt = document.createElement('option');
        opt.value = ex.id;
        opt.textContent = ex.title;
        selectRes.appendChild(opt);

        const tr = document.createElement('tr');

        const tdTitle = document.createElement('td');
        tdTitle.textContent = ex.title;

        const tdCount = document.createElement('td');
        tdCount.textContent = `${ex.total_questions} Soalan`;

        const tdStatus = document.createElement('td');
        const pill = document.createElement('span');
        pill.className = `status-pill ${ex.is_active ? 'status-active' : 'status-inactive'}`;
        pill.textContent = ex.is_active ? 'Aktif' : 'Ditutup';
        tdStatus.appendChild(pill);

        const tdAction = document.createElement('td');
        const btnToggle = document.createElement('button');
        btnToggle.className = 'btn btn-sm btn-outline';
        btnToggle.style.marginTop = '0';
        btnToggle.textContent = ex.is_active ? 'Tutup' : 'Aktifkan';
        btnToggle.addEventListener('click', async () => {
            await supabaseClient
                .from('exams')
                .update({ is_active: !ex.is_active })
                .eq('id', ex.id);
            await loadExams();
        });
        tdAction.appendChild(btnToggle);

        tr.append(tdTitle, tdCount, tdStatus, tdAction);
        tbody.appendChild(tr);
    });
}

// ============================================================================
// 5. SEMAKAN MARKAH & KERTAS JAWAPAN PELAJAR
// ============================================================================
document.getElementById('result-exam-select').addEventListener('change', async (e) => {
    const examId = e.target.value;
    const tbody = document.getElementById('results-tbody');
    if (!examId) {
        tbody.innerHTML = '<tr><td colspan="5">Pilih penilaian di atas untuk melihat keputusan.</td></tr>';
        return;
    }

    const { data: subs, error } = await supabaseClient
        .from('submissions')
        .select('*, students_master(full_name)')
        .eq('exam_id', examId)
        .order('submitted_at', { ascending: false });

    if (error) {
        tbody.innerHTML = '<tr><td colspan="5">Gagal memuatkan markah pelajar.</td></tr>';
        return;
    }

    currentSubmissions = subs || [];
    tbody.innerHTML = '';

    if (!currentSubmissions.length) {
        const tr = document.createElement('tr');
        const td = document.createElement('td');
        td.colSpan = 5;
        td.textContent = 'Belum ada pelajar menghantar jawapan.';
        tr.appendChild(td);
        tbody.appendChild(tr);
        return;
    }

    currentSubmissions.forEach((sub) => {
        const tr = document.createElement('tr');

        const tdName = document.createElement('td');
        tdName.textContent = sub.students_master?.full_name || '-';

        const tdIc = document.createElement('td');
        tdIc.textContent = maskIc(sub.student_ic);

        const tdScore = document.createElement('td');
        tdScore.textContent = `${sub.score} / ${sub.total_questions}`;
        tdScore.style.fontWeight = '700';

        const tdTime = document.createElement('td');
        tdTime.textContent = new Date(sub.submitted_at).toLocaleString('ms-MY');

        const tdView = document.createElement('td');
        const btnView = document.createElement('button');
        btnView.className = 'btn btn-sm btn-primary';
        btnView.textContent = 'Lihat Kertas Jawapan';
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

    document.getElementById('modal-title').textContent =
        `Kertas Jawapan: ${sub.students_master?.full_name || sub.student_ic}`;
    document.getElementById('modal-summary').textContent =
        `Penilaian: ${exam?.title || ''} | Markah: ${sub.score} / ${sub.total_questions}`;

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

document.getElementById('btn-close-modal').addEventListener('click', () => {
    document.getElementById('paper-modal').classList.add('hidden');
});

document.getElementById('btn-print-paper').addEventListener('click', () => {
    window.print();
});

document.addEventListener('DOMContentLoaded', initLecturer);
