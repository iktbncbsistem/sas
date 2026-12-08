// js/student.js
const authGuard = document.getElementById('auth-guard');
const studentApp = document.getElementById('student-app');
const studentAlert = document.getElementById('student-alert');

const viewList = document.getElementById('view-list');
const viewExam = document.getElementById('view-exam');
const viewThankyou = document.getElementById('view-thankyou');

const pdfIframe = document.getElementById('pdf-iframe');
const omrList = document.getElementById('omr-list');
const answerProgress = document.getElementById('answer-progress');
const btnSubmitExam = document.getElementById('btn-submit-exam');

let activeExam = null;
let selectedAnswers = {};

function showAlert(msg, type = 'error') {
    studentAlert.textContent = msg;
    studentAlert.className = `alert ${type === 'success' ? 'alert-success' : 'alert-error'}`;
    studentAlert.classList.remove('hidden');
}

function showSection(section) {
    viewList.classList.add('hidden');
    viewExam.classList.add('hidden');
    viewThankyou.classList.add('hidden');
    section.classList.remove('hidden');
}

// 1. Semak sesi & identiti pelajar
async function initStudent() {
    const { data: { session } } = await supabaseClient.auth.getSession();
    if (!session) {
        window.location.replace('index.html');
        return;
    }

    // Jika pengajar atau admin termasuk ke halaman ini, alihkan ke dashboard pengajar
    const { data: profile } = await supabaseClient
        .from('profiles')
        .select('role')
        .eq('id', session.user.id)
        .single();

    if (profile && ['lecturer', 'admin'].includes(profile.role)) {
        window.location.replace('lecturer.html');
        return;
    }

    // Sahkan rekod pelajar dalam students_master (termasuk status latihan)
    const { data: student, error } = await supabaseClient
        .from('students_master')
        .select('full_name, course_name, semester, intake_session, status')
        .eq('user_id', session.user.id)
        .maybeSingle();

    if (error || !student) {
        window.location.replace('index.html');
        return;
    }

    document.getElementById('student-name-top').textContent = student.full_name;
    document.getElementById('info-name').textContent = student.full_name;
    document.getElementById('info-course').textContent = student.course_name;
    document.getElementById('info-semester').textContent = student.semester || 'Sem 1';
    document.getElementById('info-session').textContent = student.intake_session;

    authGuard.classList.add('hidden');
    studentApp.classList.remove('hidden');

    // Sekat paparan soalan jika status latihan bukan 'Aktif'
    const studentStatus = student.status || 'Aktif';
    if (studentStatus !== 'Aktif') {
        const container = document.getElementById('exam-list-container');
        container.innerHTML = '';
        const div = document.createElement('div');
        div.className = 'exam-row';
        div.style.color = '#cf222e';
        div.textContent = `Akses penilaian ditutup kerana status latihan anda direkodkan sebagai "${studentStatus}". Sila hubungi pengajar jika ini satu kesilapan.`;
        container.appendChild(div);
        return;
    }

    await loadAvailableExams();
}

// 2. Muatkan senarai penilaian aktif dari VIEW selamat (ikut group_id & semester)
async function loadAvailableExams() {
    const container = document.getElementById('exam-list-container');
    const { data: exams, error } = await supabaseClient
        .from('student_exams_view')
        .select('*')
        .order('created_at', { ascending: false });

    if (error) {
        container.innerHTML = '';
        const div = document.createElement('div');
        div.className = 'exam-row';
        div.textContent = 'Gagal memuatkan senarai penilaian.';
        container.appendChild(div);
        return;
    }

    container.innerHTML = '';
    if (!exams || exams.length === 0) {
        const div = document.createElement('div');
        div.className = 'exam-row';
        div.style.color = '#656d76';
        div.textContent = 'Tiada penilaian aktif buat masa ini bagi kumpulan dan semester anda.';
        container.appendChild(div);
        return;
    }

    exams.forEach((ex) => {
        const row = document.createElement('div');
        row.className = 'exam-row';

        const left = document.createElement('div');
        const title = document.createElement('div');
        title.className = 'exam-title';
        title.textContent = ex.title;

        const meta = document.createElement('div');
        meta.className = 'exam-meta';
        const semLabel = ex.semester || 'Sem 1';
        meta.textContent = `${semLabel} • ${ex.course_name} • ${ex.total_questions} Soalan Objektif`;

        left.append(title, meta);

        const right = document.createElement('div');
        if (ex.already_submitted) {
            const badge = document.createElement('span');
            badge.className = 'status-done';
            badge.textContent = 'Selesai Dihantar';
            right.appendChild(badge);
        } else {
            const btnStart = document.createElement('button');
            btnStart.className = 'btn btn-primary';
            btnStart.type = 'button';
            btnStart.textContent = 'Mula Menjawab';
            btnStart.addEventListener('click', () => openExam(ex));
            right.appendChild(btnStart);
        }

        row.append(left, right);
        container.appendChild(row);
    });
}

// 3. Buka paparan Split-Screen (PDF Signed URL + Borang Objektif)
async function openExam(exam) {
    studentAlert.classList.add('hidden');

    // Jana Signed URL sementara (sah 60 minit) dari private bucket
    const { data, error } = await supabaseClient.storage
        .from('exam-papers')
        .createSignedUrl(exam.pdf_path, 3600);

    if (error || !data?.signedUrl) {
        showAlert('Gagal memuatkan fail kertas soalan PDF. Sila hubungi pengajar.');
        return;
    }

    activeExam = exam;
    selectedAnswers = {};

    document.getElementById('active-exam-title').textContent = exam.title;
    pdfIframe.src = `${data.signedUrl}#toolbar=0&navpanes=0`;

    renderOmrSheet(exam.total_questions);
    showSection(viewExam);
}

function renderOmrSheet(totalQ) {
    omrList.innerHTML = '';
    updateProgress();

    for (let i = 1; i <= totalQ; i++) {
        const qKey = String(i);
        const row = document.createElement('div');
        row.className = 'q-row';

        const num = document.createElement('span');
        num.className = 'q-num';
        num.textContent = `${i}.`;

        const group = document.createElement('div');
        group.className = 'opt-group';

        ['A', 'B', 'C', 'D'].forEach((opt) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'opt-btn';
            btn.textContent = opt;
            btn.addEventListener('click', () => {
                selectedAnswers[qKey] = opt;
                group.querySelectorAll('.opt-btn').forEach((b) => b.classList.remove('selected'));
                btn.classList.add('selected');
                updateProgress();
            });
            group.appendChild(btn);
        });

        row.append(num, group);
        omrList.appendChild(row);
    }
}

function updateProgress() {
    if (!activeExam) return;
    const answered = Object.keys(selectedAnswers).length;
    answerProgress.textContent = `${answered} / ${activeExam.total_questions} dijawab`;
}

// 4. Hantar jawapan ke pelayan (RPC submit_exam) -> Skrin Terima Kasih
btnSubmitExam.addEventListener('click', async () => {
    if (!activeExam) return;

    const answeredCount = Object.keys(selectedAnswers).length;
    const unanswered = activeExam.total_questions - answeredCount;
    const confirmMsg = unanswered > 0
        ? `Anda masih mempunyai ${unanswered} soalan yang belum dijawab. Teruskan hantar jawapan?`
        : 'Adakah anda pasti mahu menghantar jawapan sekarang? Anda tidak boleh mengubah jawapan selepas dihantar.';

    if (!window.confirm(confirmMsg)) return;

    btnSubmitExam.disabled = true;
    btnSubmitExam.textContent = 'Menghantar...';

    const { data, error } = await supabaseClient.rpc('submit_exam', {
        p_exam_id: activeExam.id,
        p_answers: selectedAnswers
    });

    btnSubmitExam.disabled = false;
    btnSubmitExam.textContent = 'Hantar Jawapan';

    if (error || !data?.success) {
        window.alert(data?.message || 'Gagal menghantar jawapan. Sila cuba lagi.');
        return;
    }

    // Kosongkan PDF & jawapan daripada memori, terus papar Terima Kasih SAHAJA
    pdfIframe.src = 'about:blank';
    activeExam = null;
    selectedAnswers = {};
    showSection(viewThankyou);
});

// Butang Navigasi & Log Keluar
document.getElementById('btn-back-list').addEventListener('click', () => {
    if (window.confirm('Keluar dari kertas soalan ini? Pilihan jawapan yang belum dihantar akan hilang.')) {
        pdfIframe.src = 'about:blank';
        activeExam = null;
        showSection(viewList);
    }
});

document.getElementById('btn-ty-home').addEventListener('click', async () => {
    showSection(viewList);
    await loadAvailableExams();
});

async function handleLogout() {
    await supabaseClient.auth.signOut();
    window.location.replace('index.html');
}

document.getElementById('btn-logout').addEventListener('click', handleLogout);
document.getElementById('btn-ty-logout').addEventListener('click', handleLogout);

document.addEventListener('DOMContentLoaded', initStudent);
