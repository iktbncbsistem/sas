// js/student.js (v2 - Multi-Section ILKBS + Countdown Timer + Auto-Save Draf)
const authGuard = document.getElementById('auth-guard');
const studentApp = document.getElementById('student-app');
const studentAlert = document.getElementById('student-alert');

const viewList = document.getElementById('view-list');
const viewExam = document.getElementById('view-exam');
const viewThankyou = document.getElementById('view-thankyou');

const pdfIframe = document.getElementById('pdf-iframe');
const omrList = document.getElementById('omr-list');
const answerProgress = document.getElementById('answer-progress');
const examTimerEl = document.getElementById('exam-timer');
const btnSubmitExam = document.getElementById('btn-submit-exam');

let activeExam = null;
let activeSections = [];
let totalExamQuestions = 0;
let selectedAnswers = {};
let timerInterval = null;
let isSubmitting = false;

function showAlert(msg, type = 'error') {
    studentAlert.textContent = msg;
    studentAlert.className = `alert ${type === 'success' ? 'alert-success' : 'alert-error'}`;
    studentAlert.classList.remove('hidden');
}

function stopExamTimer() {
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
}

function showSection(section) {
    viewList.classList.add('hidden');
    viewExam.classList.add('hidden');
    viewThankyou.classList.add('hidden');
    section.classList.remove('hidden');
}

// Simpan & baca draf jawapan sementara dalam sessionStorage (elak hilang bila ter-refresh)
function getDraftKey(examId, attempt) {
    return `sas_draft_${examId}_att_${attempt || 1}`;
}

function getEndTimeKey(examId, attempt) {
    return `sas_endtime_${examId}_att_${attempt || 1}`;
}

function saveDraftAnswers() {
    if (!activeExam) return;
    try {
        sessionStorage.setItem(
            getDraftKey(activeExam.id, activeExam.next_attempt),
            JSON.stringify(selectedAnswers)
        );
    } catch (_) { /* abaikan jika storan penuh */ }
}

function clearExamSessionStorage(exam) {
    if (!exam) return;
    try {
        sessionStorage.removeItem(getDraftKey(exam.id, exam.next_attempt));
        sessionStorage.removeItem(getEndTimeKey(exam.id, exam.next_attempt));
    } catch (_) {}
}

// 1. Semak sesi & identiti pelajar
async function initStudent() {
    const { data: { session } } = await supabaseClient.auth.getSession();
    if (!session) {
        window.location.replace('index.html');
        return;
    }

    const { data: profile } = await supabaseClient
        .from('profiles')
        .select('role')
        .eq('id', session.user.id)
        .single();

    if (profile && ['lecturer', 'admin'].includes(profile.role)) {
        window.location.replace('lecturer.html');
        return;
    }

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

// 2. Muatkan senarai penilaian aktif dari VIEW selamat (tiada skema jawapan)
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
        const titleWrap = document.createElement('div');
        titleWrap.className = 'exam-title';

        const titleSpan = document.createElement('span');
        const codePrefix = ex.paper_code ? `[${ex.paper_code}] ` : '';
        titleSpan.textContent = `${codePrefix}${ex.title}`;
        titleWrap.appendChild(titleSpan);

        const nextAtt = Number(ex.next_attempt) || 1;
        if (!ex.already_submitted && nextAtt > 1) {
            const repBadge = document.createElement('span');
            repBadge.className = 'repeat-badge';
            repBadge.textContent = `Ulangan ${nextAtt - 1}`;
            titleWrap.appendChild(repBadge);
        }

        const meta = document.createElement('div');
        meta.className = 'exam-meta';
        const semLabel = ex.semester || 'Sem 1';
        const subjLabel = ex.subject_code
            ? `${ex.subject_code} ${ex.subject_name || ''}`.trim()
            : ex.course_name;
        const durLabel = `${ex.duration_minutes || 30} Minit`;
        const marksLabel = ex.total_marks ? `${ex.total_marks} Markah` : `${ex.total_questions} Soalan`;
        meta.textContent = `${semLabel} • ${subjLabel} • ${ex.total_questions} Soalan (${marksLabel}) • Tempoh: ${durLabel}`;

        left.append(titleWrap, meta);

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
            btnStart.textContent = nextAtt > 1 ? `Jawab Ulangan ${nextAtt - 1}` : 'Mula Menjawab';
            btnStart.addEventListener('click', () => openExam(ex));
            right.appendChild(btnStart);
        }

        row.append(left, right);
        container.appendChild(row);
    });
}

// 3. Buka paparan Split-Screen (PDF Signed URL + Multi-Section + Timer)
async function openExam(exam) {
    studentAlert.classList.add('hidden');
    const durMins = Number(exam.duration_minutes) || 30;
    const signedSeconds = Math.max(3600, (durMins + 30) * 60);

    const { data, error } = await supabaseClient.storage
        .from('exam-papers')
        .createSignedUrl(exam.pdf_path, signedSeconds);

    if (error || !data?.signedUrl) {
        showAlert('Gagal memuatkan fail kertas soalan PDF. Sila hubungi pengajar.');
        return;
    }

    activeExam = exam;
    selectedAnswers = {};

    // Muatkan draf jawapan jika pelajar pernah mula menjawab dalam sesi ini
    try {
        const saved = sessionStorage.getItem(getDraftKey(exam.id, exam.next_attempt));
        if (saved) selectedAnswers = JSON.parse(saved) || {};
    } catch (_) {
        selectedAnswers = {};
    }

    // Sediakan struktur bahagian (Multi-Section atau fallback kertas lama)
    if (Array.isArray(exam.sections_public) && exam.sections_public.length > 0) {
        activeSections = exam.sections_public;
    } else {
        activeSections = [{
            id: 'A',
            title: 'Section A - Multiple Choice Question (Objektif)',
            type: 'mcq',
            question_count: exam.total_questions || 10,
            marks_per_question: 1,
            options: ['A', 'B', 'C', 'D']
        }];
    }

    totalExamQuestions = activeSections.reduce((acc, s) => acc + (Number(s.question_count) || 0), 0);

    document.getElementById('active-exam-title').textContent = exam.title;
    document.getElementById('active-exam-sub').textContent = exam.paper_code ? `(${exam.paper_code})` : '';
    pdfIframe.src = `${data.signedUrl}#toolbar=0&navpanes=0`;

    renderMultiSectionSheet();
    startExamTimer(durMins);
    showSection(viewExam);
}

function startExamTimer(durationMinutes) {
    stopExamTimer();
    const endKey = getEndTimeKey(activeExam.id, activeExam.next_attempt);
    let endTime = Number(sessionStorage.getItem(endKey));

    if (!endTime || isNaN(endTime)) {
        endTime = Date.now() + durationMinutes * 60 * 1000;
        try { sessionStorage.setItem(endKey, String(endTime)); } catch (_) {}
    }

    const tick = () => {
        const diffSec = Math.max(0, Math.floor((endTime - Date.now()) / 1000));
        const mins = Math.floor(diffSec / 60);
        const secs = diffSec % 60;
        examTimerEl.textContent = `⏱ ${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

        if (diffSec <= 300) {
            examTimerEl.classList.add('warning');
        } else {
            examTimerEl.classList.remove('warning');
        }

        if (diffSec <= 0) {
            stopExamTimer();
            autoSubmitWhenTimeUp();
        }
    };

    tick();
    timerInterval = setInterval(tick, 1000);
}

function renderMultiSectionSheet() {
    omrList.innerHTML = '';

    activeSections.forEach((sec) => {
        const block = document.createElement('div');
        block.className = 'sec-block';

        const header = document.createElement('div');
        header.className = 'sec-header';

        const titleEl = document.createElement('div');
        titleEl.className = 'sec-title';
        titleEl.textContent = sec.title || `Section ${sec.id}`;

        const subEl = document.createElement('div');
        subEl.className = 'sec-sub';
        const qCount = Number(sec.question_count) || 0;
        const mPerQ = Number(sec.marks_per_question) || 1;
        let instruction = `${qCount} Soalan • ${mPerQ} markah setiap soalan`;
        if (sec.type === 'matching') {
            instruction += ' • Pilih kotak kanan (P1 = kotak paling atas)';
        } else if (sec.type === 'fib_bank') {
            instruction += ' • Pilih jawapan yang tepat';
        }
        subEl.textContent = instruction;

        header.append(titleEl, subEl);
        block.appendChild(header);

        // Sediakan pilihan bagi dropdown (Section B / Section C)
        let dropdownOpts = [];
        if (sec.type === 'matching') {
            dropdownOpts = (sec.options && sec.options.length)
                ? sec.options
                : Array.from({ length: qCount }, (_, idx) => `P${idx + 1}`);
        } else if (sec.type === 'fib_bank') {
            // Susun ikut abjad A-Z supaya urutan asal Word Bank pengajar tidak bocor
            dropdownOpts = [...(sec.options || [])].sort((a, b) =>
                String(a).localeCompare(String(b), 'ms', { sensitivity: 'base' })
            );
        }

        for (let i = 1; i <= qCount; i++) {
            const ansKey = `${sec.id}_${i}`;
            const currentVal = selectedAnswers[ansKey] || '';

            const row = document.createElement('div');
            row.className = 'q-row';

            const num = document.createElement('span');
            num.className = 'q-num';
            num.textContent = `${sec.id}${i}.`;

            row.appendChild(num);

            if (sec.type === 'mcq') {
                const group = document.createElement('div');
                group.className = 'opt-group';

                ['A', 'B', 'C', 'D'].forEach((opt) => {
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = `opt-btn ${currentVal === opt ? 'selected' : ''}`;
                    btn.textContent = opt;
                    btn.addEventListener('click', () => {
                        selectedAnswers[ansKey] = opt;
                        saveDraftAnswers();
                        group.querySelectorAll('.opt-btn').forEach((b) => b.classList.remove('selected'));
                        btn.classList.add('selected');
                        updateProgress();
                    });
                    group.appendChild(btn);
                });

                row.appendChild(group);
            } else {
                const sel = document.createElement('select');
                sel.className = `ans-select ${currentVal ? 'answered' : ''}`;

                const defOpt = document.createElement('option');
                defOpt.value = '';
                defOpt.textContent = sec.type === 'matching' ? '-- Pilih Kotak Padanan --' : '-- Pilih Jawapan --';
                sel.appendChild(defOpt);

                dropdownOpts.forEach((optVal) => {
                    const o = document.createElement('option');
                    o.value = optVal;
                    if (sec.type === 'matching') {
                        const boxNum = String(optVal).replace(/[^0-9]/g, '');
                        o.textContent = `Kotak ke-${boxNum} (${optVal})`;
                    } else {
                        o.textContent = optVal;
                    }
                    if (currentVal === optVal) o.selected = true;
                    sel.appendChild(o);
                });

                sel.addEventListener('change', () => {
                    if (sel.value) {
                        selectedAnswers[ansKey] = sel.value;
                        sel.classList.add('answered');
                    } else {
                        delete selectedAnswers[ansKey];
                        sel.classList.remove('answered');
                    }
                    saveDraftAnswers();
                    updateProgress();
                });

                row.appendChild(sel);
            }

            block.appendChild(row);
        }

        omrList.appendChild(block);
    });

    updateProgress();
}

function updateProgress() {
    if (!activeExam) return;
    const answered = Object.keys(selectedAnswers).filter((k) => selectedAnswers[k]).length;
    answerProgress.textContent = `${answered} / ${totalExamQuestions} dijawab`;
}

// 4. Hantar jawapan ke pelayan (Manual atau Auto bila masa tamat)
async function executeExamSubmission(isAutoTimeout = false) {
    if (!activeExam || isSubmitting) return;
    isSubmitting = true;
    stopExamTimer();

    btnSubmitExam.disabled = true;
    btnSubmitExam.textContent = isAutoTimeout ? 'Masa Tamat — Menghantar...' : 'Menghantar...';

    const examToClear = activeExam;
    const { data, error } = await supabaseClient.rpc('submit_exam', {
        p_exam_id: activeExam.id,
        p_answers: selectedAnswers
    });

    isSubmitting = false;
    btnSubmitExam.disabled = false;
    btnSubmitExam.textContent = 'Hantar Jawapan';

    if (error || !data?.success) {
        window.alert(data?.message || 'Gagal menghantar jawapan. Sila cuba lagi.');
        return;
    }

    clearExamSessionStorage(examToClear);
    pdfIframe.src = 'about:blank';
    activeExam = null;
    activeSections = [];
    selectedAnswers = {};

    document.getElementById('thankyou-msg').textContent = isAutoTimeout
        ? 'Masa menjawab telah tamat dan semua jawapan anda telah dihantar secara automatik.'
        : 'Jawapan anda telah berjaya direkodkan ke dalam sistem.';

    showSection(viewThankyou);
}

async function autoSubmitWhenTimeUp() {
    await executeExamSubmission(true);
}

btnSubmitExam.addEventListener('click', async () => {
    if (!activeExam || isSubmitting) return;

    const answeredCount = Object.keys(selectedAnswers).filter((k) => selectedAnswers[k]).length;
    const unanswered = totalExamQuestions - answeredCount;
    const confirmMsg = unanswered > 0
        ? `Anda masih mempunyai ${unanswered} soalan yang belum dijawab. Teruskan hantar jawapan?`
        : 'Adakah anda pasti mahu menghantar jawapan sekarang? Anda tidak boleh mengubah jawapan selepas dihantar.';

    if (!window.confirm(confirmMsg)) return;
    await executeExamSubmission(false);
});

// Butang Navigasi & Log Keluar
document.getElementById('btn-back-list').addEventListener('click', () => {
    if (window.confirm('Keluar sementara ke senarai penilaian? Masa menjawab akan terus berjalan.')) {
        stopExamTimer();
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
    stopExamTimer();
    await supabaseClient.auth.signOut();
    window.location.replace('index.html');
}

document.getElementById('btn-logout').addEventListener('click', handleLogout);
document.getElementById('btn-ty-logout').addEventListener('click', handleLogout);

document.addEventListener('DOMContentLoaded', initStudent);
