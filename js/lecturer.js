// js/lecturer.js
const authGuard = document.getElementById('auth-guard');
const lecturerApp = document.getElementById('lecturer-app');
const lecturerEmailEl = document.getElementById('lecturer-email');
const globalAlert = document.getElementById('global-alert');
const btnLogout = document.getElementById('btn-logout');

let showFullPii = false;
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

function maskPhone(phone) {
    if (!phone) return '-';
    if (showFullPii) return phone;
    const str = String(phone).trim();
    if (str.length <= 4) return '****';
    return `${str.slice(0, 3)}***${str.slice(-2)}`;
}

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
    await loadStudents();
    await loadExams();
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
// 1. SENARAI PELAJAR (EXCEL / CSV)
// ============================================================================
document.getElementById('btn-toggle-pii').addEventListener('click', async () => {
    showFullPii = !showFullPii;
    document.getElementById('btn-toggle-pii').textContent = showFullPii ? 'Sembunyi No. KP' : 'Papar No. KP Penuh';
    await loadStudents();
});

async function loadStudents() {
    const tbody = document.getElementById('students-tbody');
    const { data, error } = await supabaseClient
        .from('students_master')
        .select('*')
        .order('intake_session', { ascending: false });

    if (error) {
        tbody.innerHTML = '<tr><td colspan="9">Gagal memuatkan senarai pelajar.</td></tr>';
        return;
    }

    tbody.innerHTML = '';
    if (!data || data.length === 0) {
        const tr = document.createElement('tr');
        const td = document.createElement('td');
        td.colSpan = 9;
        td.textContent = 'Belum ada senarai pelajar dimuat naik.';
        tr.appendChild(td);
        tbody.appendChild(tr);
        return;
    }

    data.forEach((s) => {
        const tr = document.createElement('tr');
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
}

document.getElementById('btn-upload-students').addEventListener('click', async () => {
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

            // Baca sebagai jadual 2D dahulu untuk cari baris tajuk secara automatik
            const rawRows = XLSX.utils.sheet_to_json(firstSheet, { header: 1, defval: '' });
            const headerRowIndex = rawRows.findIndex((row) =>
                row.some((cell) => {
                    const txt = String(cell).trim().toLowerCase();
                    return txt === 'no. kad pengenalan' || txt === 'ic_number';
                })
            );

            if (headerRowIndex === -1) {
                showAlert('Tajuk lajur "No. Kad Pengenalan" tidak ditemui dalam fail Excel.');
                return;
            }

            // Tukar data bermula dari baris tajuk yang dijumpai
            const rows = XLSX.utils.sheet_to_json(firstSheet, {
                range: headerRowIndex,
                defval: ''
            });

            // Guna Map untuk elak ralat jika No. KP sama berulang
            const uniqueMap = new Map();
            rows.forEach((r) => {
                let ic = String(r['No. Kad Pengenalan'] || r.ic_number || '').replace(/[^0-9]/g, '').trim();
                // Jika Excel buang angka '0' di depan (11 digit), tambah balik '0'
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
                        semester: String(r['Semester'] || r.semester || '-').trim()
                    });
                }
            });

            const formatted = Array.from(uniqueMap.values());
            if (!formatted.length) {
                showAlert('Tiada rekod sah ditemui. Pastikan lajur "No. Kad Pengenalan" (12 digit), "Nama Pelajar", dan "Nama Kursus" diisi.');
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
            showAlert(`Berjaya memuat naik ${formatted.length} rekod pelajar.`, 'success');
            await loadStudents();
        } catch (err) {
            showAlert('Gagal membaca fail Excel/CSV.');
        }
    };
    reader.readAsArrayBuffer(file);
});

// ============================================================================
// 2. KERTAS SOALAN PDF & SKEMA JAWAPAN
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
    const title = document.getElementById('exam-title').value.trim();
    const courseName = document.getElementById('exam-course').value.trim();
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
        showAlert('Gagal memuat naik PDF ke storan: ' + uploadErr.message);
        btnSave.disabled = false;
        btnSave.textContent = 'Simpan & Aktifkan Penilaian';
        return;
    }

    const { data: { session } } = await supabaseClient.auth.getSession();
    const { error: insertErr } = await supabaseClient.from('exams').insert({
        title,
        course_name: courseName,
        pdf_path: filePath,
        total_questions: totalQ,
        answer_key: answerKey,
        is_active: true,
        created_by: session.user.id
    });

    btnSave.disabled = false;
    btnSave.textContent = 'Simpan & Aktifkan Penilaian';

    if (insertErr) {
        showAlert('Gagal menyimpan maklumat penilaian: ' + insertErr.message);
        return;
    }

    document.getElementById('exam-form').reset();
    renderAnswerSchemeGrid(10);
    showAlert('Kertas soalan & skema jawapan berjaya dimuat naik!', 'success');
    await loadExams();
});

async function loadExams() {
    const { data, error } = await supabaseClient
        .from('exams')
        .select('*')
        .order('created_at', { ascending: false });

    const tbody = document.getElementById('exams-tbody');
    const selectRes = document.getElementById('result-exam-select');

    if (error) {
        tbody.innerHTML = '<tr><td colspan="5">Gagal memuatkan penilaian.</td></tr>';
        return;
    }

    currentExams = data || [];
    tbody.innerHTML = '';
    selectRes.innerHTML = '<option value="">-- Pilih Penilaian --</option>';

    if (!currentExams.length) {
        const tr = document.createElement('tr');
        const td = document.createElement('td');
        td.colSpan = 5;
        td.textContent = 'Belum ada kertas soalan dimuat naik.';
        tr.appendChild(td);
        tbody.appendChild(tr);
        return;
    }

    currentExams.forEach((ex) => {
        const opt = document.createElement('option');
        opt.value = ex.id;
        opt.textContent = `${ex.title} (${ex.course_name})`;
        selectRes.appendChild(opt);

        const tr = document.createElement('tr');

        const tdTitle = document.createElement('td');
        tdTitle.textContent = ex.title;

        const tdCourse = document.createElement('td');
        tdCourse.textContent = ex.course_name;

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

        tr.append(tdTitle, tdCourse, tdCount, tdStatus, tdAction);
        tbody.appendChild(tr);
    });
}

// ============================================================================
// 3. SEMAKAN MARKAH & KERTAS JAWAPAN PELAJAR
// ============================================================================
document.getElementById('result-exam-select').addEventListener('change', async (e) => {
    const examId = e.target.value;
    const tbody = document.getElementById('results-tbody');
    if (!examId) {
        tbody.innerHTML = '<tr><td colspan="6">Pilih penilaian di atas untuk melihat keputusan.</td></tr>';
        return;
    }

    const { data: subs, error } = await supabaseClient
        .from('submissions')
        .select('*, students_master(full_name, course_name)')
        .eq('exam_id', examId)
        .order('submitted_at', { ascending: false });

    if (error) {
        tbody.innerHTML = '<tr><td colspan="6">Gagal memuatkan markah pelajar.</td></tr>';
        return;
    }

    currentSubmissions = subs || [];
    tbody.innerHTML = '';

    if (!currentSubmissions.length) {
        const tr = document.createElement('tr');
        const td = document.createElement('td');
        td.colSpan = 6;
        td.textContent = 'Belum ada pelajar menghantar jawapan bagi penilaian ini.';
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

        const tdCourse = document.createElement('td');
        tdCourse.textContent = sub.students_master?.course_name || '-';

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

        tr.append(tdName, tdIc, tdCourse, tdScore, tdTime, tdView);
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
