// js/student.js (v11 - Kertas Soalan Fizikal A4 ILKBS Penuh: Muka Depan + Helaian Soalan + Muka Belakang)
const SEM_LIST = ['Sem 1', 'Sem 2', 'Sem 3', 'Sem 4', 'Sem 5', 'Sem 6'];

const authGuard = document.getElementById('auth-guard');
const studentApp = document.getElementById('student-app');
const studentAlert = document.getElementById('student-alert');
const viewList = document.getElementById('view-list');
const viewExam = document.getElementById('view-exam');
const viewThankyou = document.getElementById('view-thankyou');

let studentProfile = null;
let pendingPinExam = null;
let activePortfolioSem = 'Sem 1';

// State Sesi Peperiksaan Aktif
let activeExam = null;
let examQuestions = [];
let answersMap = {}; // { [question_id]: { selected_option, answer_text, fileDataUrl, fileMime, fileName, sizeKb, hasCanvas, matchCount } }
let examEndTimeMs = 0;
let timerInterval = null;
let examRunning = false;
let isSubmitting = false;
let tabSwitchCount = 0;
let lastWarnTime = 0;
let cameraGraceUntil = 0;
let antiCheatBound = false;

// State Kanvas Lukisan
const canvasCtxMap = {};
const canvasHistoryMap = {};
const canvasToolMap = {};

function showAlert(msg, type = 'error') {
    studentAlert.textContent = msg;
    studentAlert.className = `alert ${type === 'success' ? 'alert-success' : 'alert-error'}`;
    studentAlert.classList.remove('hidden');
}

function escapeHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function showMainView(viewEl) {
    viewList.classList.add('hidden');
    viewExam.classList.add('hidden');
    viewThankyou.classList.add('hidden');
    document.getElementById('main-student-header').classList.toggle('hidden', viewEl === viewExam);
    document.body.classList.toggle('exam-desk-bg', viewEl === viewExam);
    viewEl.classList.remove('hidden');
}

function shuffleArray(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

// ============================================================================
// PEMAMPAT GAMBAR KAMERA PINTAR (KECILKAN 5-8MB KE ~140KB SECARA AUTOMATIK)
// ============================================================================
function dataUrlToBlob(dataUrl) {
    const parts = dataUrl.split(',');
    const mime = parts[0].match(/:(.*?);/)?.[1] || 'image/jpeg';
    const bstr = atob(parts[1]);
    let n = bstr.length;
    const u8 = new Uint8Array(n);
    while (n--) u8[n] = bstr.charCodeAt(n);
    return new Blob([u8], { type: mime });
}

async function compressImageToDataUrl(file, maxSidePx = 1200, quality = 0.74) {
    const bitmap = await createImageBitmap(file);
    let w = bitmap.width;
    let h = bitmap.height;
    if (w > maxSidePx || h > maxSidePx) {
        if (w > h) {
            h = Math.round((h * maxSidePx) / w);
            w = maxSidePx;
        } else {
            w = Math.round((w * maxSidePx) / h);
            h = maxSidePx;
        }
    }
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(bitmap, 0, 0, w, h);
    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    const approxKb = Math.round((dataUrl.length * 3) / 4 / 1024);
    return { dataUrl, approxKb };
}

function activateCameraGrace() {
    cameraGraceUntil = Date.now() + 90000;
}

window.addEventListener('focus', () => {
    if (cameraGraceUntil > Date.now()) {
        setTimeout(() => { cameraGraceUntil = 0; }, 1800);
    }
});

function getDraftStorageKey(examId, attempt) {
    return `sas_v11_draft_${examId}_${attempt || 1}`;
}

function saveLocalDraft() {
    if (!activeExam) return;
    try {
        localStorage.setItem(getDraftStorageKey(activeExam.id, activeExam.next_attempt), JSON.stringify({
            answersMap,
            examEndTimeMs,
            tabSwitchCount
        }));
    } catch (_) {}
}

function clearLocalDraft(exam) {
    if (!exam) return;
    try { localStorage.removeItem(getDraftStorageKey(exam.id, exam.next_attempt)); } catch (_) {}
}

// ============================================================================
// 1. SEMAK SESI & IDENTITI PELAJAR
// ============================================================================
async function initStudent() {
    const { data: { session } } = await supabaseClient.auth.getSession();
    if (!session) { window.location.replace('index.html'); return; }

    const { data: profile } = await supabaseClient
        .from('profiles').select('role').eq('id', session.user.id).maybeSingle();

    if (profile && ['lecturer', 'pvs', 'admin'].includes(profile.role)) {
        window.location.replace('lecturer.html');
        return;
    }

    const { data: student, error } = await supabaseClient
        .from('students_master')
        .select('*')
        .eq('user_id', session.user.id)
        .maybeSingle();

    if (error || !student) {
        window.location.replace('index.html');
        return;
    }

    studentProfile = student;
    activePortfolioSem = student.semester || 'Sem 1';

    document.getElementById('student-name-top').textContent = student.full_name;
    document.getElementById('info-name').textContent = student.full_name;
    document.getElementById('info-course').textContent = student.course_name;
    document.getElementById('info-semester').textContent = student.semester || 'Sem 1';
    document.getElementById('info-session').textContent = student.intake_session;

    authGuard.classList.add('hidden');
    studentApp.classList.remove('hidden');

    renderPassportSettingsUI();
    renderPortfolioSemButtons();

    if ((student.status || 'Aktif') !== 'Aktif') {
        document.getElementById('exam-list-container').innerHTML =
            `<div class="exam-row" style="color:#cf222e;">Akses penilaian ditutup kerana status latihan anda ialah "${escapeHtml(student.status)}".</div>`;
    } else {
        await loadAvailableExams();
    }

    await refreshPortfolioInboxBadge();
}

document.getElementById('tab-btn-hall').addEventListener('click', () => {
    document.getElementById('tab-btn-hall').classList.add('active');
    document.getElementById('tab-btn-portfolio').classList.remove('active');
    document.getElementById('subview-hall').classList.remove('hidden');
    document.getElementById('subview-portfolio').classList.add('hidden');
});

document.getElementById('tab-btn-portfolio').addEventListener('click', async () => {
    document.getElementById('tab-btn-portfolio').classList.add('active');
    document.getElementById('tab-btn-hall').classList.remove('active');
    document.getElementById('subview-hall').classList.add('hidden');
    document.getElementById('subview-portfolio').classList.remove('hidden');
    await loadPortfolioShelfData();
});

// ============================================================================
// 2. SENARAI PENILAIAN & PENGESAHAN PIN SESI
// ============================================================================
async function loadAvailableExams() {
    const container = document.getElementById('exam-list-container');
    const { data: exams, error } = await supabaseClient
        .from('student_exams_view')
        .select('*')
        .order('created_at', { ascending: false });

    if (error) {
        container.innerHTML = '<div class="exam-row">Gagal memuatkan senarai penilaian.</div>';
        return;
    }

    container.innerHTML = '';
    if (!exams || !exams.length) {
        container.innerHTML = '<div class="exam-row" style="color:var(--gh-muted);">Tiada kertas penilaian dibuka buat masa ini bagi kumpulan dan semester anda.</div>';
        return;
    }

    exams.forEach((ex) => {
        const row = document.createElement('div');
        row.className = 'exam-row';

        const nextAtt = Number(ex.next_attempt) || 1;
        const repBadgeHtml = (!ex.already_submitted && nextAtt > 1)
            ? `<span class="repeat-badge">Ulangan ${nextAtt - 1}</span>`
            : '';

        const left = document.createElement('div');
        const subj = ex.subject_code ? `${ex.subject_code} ${ex.subject_name || ''}`.trim() : ex.course_name;
        left.innerHTML = `
            <div class="exam-title">
                <span>${ex.paper_code ? `[${escapeHtml(ex.paper_code)}] ` : ''}${escapeHtml(ex.title)}</span>
                ${repBadgeHtml}
            </div>
            <div class="exam-meta">
                ${escapeHtml(ex.semester || 'Sem 1')} • ${escapeHtml(subj)} • ${ex.total_questions || 0} Soalan (${ex.total_marks || ex.total_questions || 0} Markah) • Tempoh: ${ex.duration_minutes || 30} Minit
            </div>
        `;

        const right = document.createElement('div');
        if (ex.already_submitted) {
            right.innerHTML = '<span class="status-done">✓ Telah Dihantar</span>';
        } else {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'btn btn-primary';
            btn.textContent = nextAtt > 1 ? `Jawab Ulangan ${nextAtt - 1}` : 'Masuk Dewan & Jawab';
            btn.addEventListener('click', () => promptPinAndStart(ex));
            right.appendChild(btn);
        }

        row.append(left, right);
        container.appendChild(row);
    });
}

function promptPinAndStart(exam) {
    pendingPinExam = exam;
    document.getElementById('pin-exam-name').textContent = `${exam.paper_code ? exam.paper_code + ' — ' : ''}${exam.title}`;
    document.getElementById('pin-code-input').value = '';
    document.getElementById('pin-error-msg').classList.add('hidden');
    document.getElementById('pin-input-wrap').classList.toggle('hidden', !exam.requires_pin);
    document.getElementById('pin-modal').classList.remove('hidden');
    if (exam.requires_pin) setTimeout(() => document.getElementById('pin-code-input').focus(), 100);
}

document.getElementById('btn-cancel-pin').addEventListener('click', () => {
    pendingPinExam = null;
    document.getElementById('pin-modal').classList.add('hidden');
});

document.getElementById('btn-confirm-pin').addEventListener('click', async () => {
    if (!pendingPinExam) return;
    const pinVal = document.getElementById('pin-code-input').value.trim().toUpperCase();
    const errEl = document.getElementById('pin-error-msg');
    errEl.classList.add('hidden');

    if (pendingPinExam.requires_pin && !pinVal) {
        errEl.textContent = 'Sila masukkan Kod PIN daripada Pengajar Subjek.';
        errEl.classList.remove('hidden');
        return;
    }

    const btn = document.getElementById('btn-confirm-pin');
    btn.disabled = true; btn.textContent = 'Mengesahkan...';

    const { data, error } = await supabaseClient.rpc('start_digital_exam', {
        p_exam_id: pendingPinExam.id,
        p_pin: pinVal
    });

    btn.disabled = false; btn.textContent = 'Buka Kertas Soalan →';

    if (error || !data?.success) {
        errEl.textContent = data?.message || error?.message || 'Gagal memulakan penilaian.';
        errEl.classList.remove('hidden');
        return;
    }

    // Lengkapkan butiran Muka Depan kertas (module_title, sub_modules, level, cover_template) jika view tidak memulangkannya
    let fullExamMeta = { ...pendingPinExam };
    try {
        const { data: exMeta } = await supabaseClient
            .from('exams')
            .select('paper_code, title, level, subject_code, subject_name, module_title, sub_modules, duration_minutes, semester, cover_template')
            .eq('id', pendingPinExam.id)
            .maybeSingle();
        if (exMeta) fullExamMeta = { ...fullExamMeta, ...exMeta };
    } catch (_) {}

    pendingPinExam = null;
    document.getElementById('pin-modal').classList.add('hidden');
    await launchDigitalExamSession(fullExamMeta, data.questions || []);
});

// ============================================================================
// 3. DEWAN PEPERIKSAAN DIGITAL (KERTAS FIZIKAL A4 ILKBS DARI MUKA DEPAN KE BELAKANG)
// ============================================================================
function paginateQuestionsForStudentPaper(questions) {
    const pages = [];
    let current = [];
    let weight = 0;

    questions.forEach((q) => {
        const qType = q.question_type || 'MCQ';
        const hasRealInCurrent = current.some((x) => (x.question_type || 'MCQ') !== 'ARAHAN');

        if (qType === 'ARAHAN' && hasRealInCurrent) {
            pages.push(current);
            current = [];
            weight = 0;
        }

        const w = qType === 'ARAHAN' ? 1.0
            : (qType === 'MATCHING' ? 4.0
            : (qType === 'MCQ' ? (q.image_url ? 1.8 : 1.0)
            : (qType === 'STRUKTUR_TEKS' ? 1.3 : 2.8)));

        if (weight + w > 5.2 && hasRealInCurrent) {
            pages.push(current);
            current = [];
            weight = 0;
        }

        current.push(q);
        weight += w;
    });

    if (current.length) pages.push(current);
    return pages;
}

async function launchDigitalExamSession(exam, rawQuestions) {
    activeExam = exam;
    answersMap = {};
    tabSwitchCount = 0;

    if (!String(exam.title || '').includes('TUGASAN')) {
        try { if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen(); } catch (_) {}
    }

    // Kekalkan susunan seksyen & nombor asal kertas supaya blok ARAHAN duduk tepat di atas soalannya;
    // pilihan jawapan A/B/C/D dalam setiap MCQ tetap dirawak
    examQuestions = [...rawQuestions]
        .sort((a, b) => (a.question_no || 1) - (b.question_no || 1))
        .map((q) => ((q.question_type || 'MCQ') === 'MCQ' ? {
            ...q,
            shuffledOptions: shuffleArray([
                { orig: 'A', text: q.option_a },
                { orig: 'B', text: q.option_b },
                { orig: 'C', text: q.option_c },
                { orig: 'D', text: q.option_d }
            ])
        } : q));

    const durMs = (Number(exam.duration_minutes) || 30) * 60 * 1000;
    examEndTimeMs = Date.now() + durMs;
    try {
        const savedRaw = localStorage.getItem(getDraftStorageKey(exam.id, exam.next_attempt));
        if (savedRaw) {
            const parsed = JSON.parse(savedRaw);
            if (parsed?.answersMap) answersMap = parsed.answersMap;
            if (parsed?.examEndTimeMs && parsed.examEndTimeMs > Date.now()) examEndTimeMs = parsed.examEndTimeMs;
            if (parsed?.tabSwitchCount) tabSwitchCount = parsed.tabSwitchCount;
        }
    } catch (_) {}

    document.getElementById('active-exam-title').textContent =
        `${exam.paper_code ? `[${exam.paper_code}] ` : ''}${exam.title}`;

    updateWarnBadgeUI();
    renderDigitalQuestions();
    examRunning = true;
    saveLocalDraft();
    bindAntiCheatEvents();
    startCountdownTimer();
    showMainView(viewExam);
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderDigitalQuestions() {
    const TPL = window.SAS_PAPER_TEMPLATES;
    TPL.injectPaperStyles();

    const container = document.getElementById('digital-questions-container');
    container.innerHTML = '';
    const displayLetters = ['A', 'B', 'C', 'D'];

    const questionSheets = paginateQuestionsForStudentPaper(examQuestions);
    const totalPaperPages = 1 + questionSheets.length + 1; // Muka Depan + Helaian Soalan + Muka Belakang
    const paperCode = activeExam?.paper_code || '-';

    // -------------------------------------------------------------------------
    // 1. MUKA HADAPAN KERTAS SOALAN (PAGE 1 OF X) — IKUT PELAJAR LOG MASUK
    // -------------------------------------------------------------------------
    const frontSheet = document.createElement('div');
    frontSheet.className = 'ilkbs-a4-sheet';
    frontSheet.innerHTML = TPL.renderFrontCoverHtml({
        exam: activeExam,
        student: studentProfile,
        attemptNumber: Number(activeExam?.next_attempt) || 1,
        assessmentDate: new Date(),
        totalPages: totalPaperPages,
        showMarks: false
    });
    container.appendChild(frontSheet);

    // -------------------------------------------------------------------------
    // 2. HELAIAN-HELAIAN SOALAN INTERAKTIF (PAGE 2 .. X-1 OF X)
    // -------------------------------------------------------------------------
    let displayNo = 0;
    const postInitQueue = [];

    questionSheets.forEach((sheetItems, sIdx) => {
        const pageNo = sIdx + 2;
        const sheetEl = document.createElement('div');
        sheetEl.className = 'ilkbs-a4-sheet';
        sheetEl.innerHTML = TPL.renderRunningHeader(paperCode, pageNo, totalPaperPages, true);

        const itemsWrap = document.createElement('div');
        itemsWrap.style.cssText = 'display:flex;flex-direction:column;gap:16px;';

        sheetItems.forEach((q) => {
            const qType = q.question_type || 'MCQ';

            if (qType === 'ARAHAN') {
                const secDiv = document.createElement('div');
                secDiv.innerHTML = TPL.renderSectionHeaderHtml(q);
                itemsWrap.appendChild(secDiv);
                return;
            }

            displayNo++;
            const saved = answersMap[q.id] || {};
            const card = document.createElement('div');
            card.className = 'paper-q-block';
            card.id = `qcard_${q.id}`;

            const imgHtml = q.image_url
                ? `<div style="margin:8px 0 12px;text-align:center;"><img src="${escapeHtml(q.image_url)}" style="max-height:220px;max-width:100%;border:1px solid #cbd5e1;border-radius:4px;padding:4px;background:#fff;"></div>`
                : '';

            card.innerHTML = `
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:10px;">
                    <div style="font-size:13.5px;line-height:1.5;white-space:pre-line;color:#000;"><strong>${displayNo}.</strong> &nbsp;${escapeHtml(q.question_text)}</div>
                    <span style="font-size:11px;font-weight:700;color:#475569;border:1px solid #cbd5e1;padding:1px 8px;border-radius:999px;white-space:nowrap;">[${q.marks || 1} Markah]</span>
                </div>
                ${imgHtml}
                <div id="qerr_${q.id}" class="hidden" style="color:#cf222e;background:#ffebe9;border:1px solid #ff8182;padding:6px 10px;border-radius:6px;font-size:12px;font-weight:700;margin-bottom:10px;">
                    ⚠️ Sila lengkapkan jawapan anda bagi soalan ini sebelum menghantar kertas.
                </div>
            `;

            const bodyWrap = document.createElement('div');
            bodyWrap.style.paddingLeft = (qType === 'MATCHING' || qType === 'LUKISAN_KANVAS') ? '0' : '20px';

            if (qType === 'MCQ') {
                (q.shuffledOptions || []).forEach((opt, oIdx) => {
                    const isSelected = saved.selected_option === opt.orig;
                    const optRow = document.createElement('div');
                    optRow.className = 'st-paper-mcq-opt';
                    optRow.style.cssText = `display:flex;align-items:flex-start;gap:10px;padding:6px 10px;border:1.5px solid ${isSelected ? '#bfdbfe' : 'transparent'};background:${isSelected ? '#f0f8ff' : 'transparent'};border-radius:6px;margin-bottom:4px;cursor:pointer;font-size:13px;color:#000;`;
                    optRow.innerHTML = `
                        <span class="mcq-let-circle" style="display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:999px;font-weight:800;flex-shrink:0;${isSelected ? 'border:2px solid #1d4ed8;color:#1e3a8a;background:#dbeafe;' : ''}">${displayLetters[oIdx]}.</span>
                        <span style="padding-top:1px;">${escapeHtml(opt.text)}</span>
                    `;
                    optRow.addEventListener('click', () => {
                        answersMap[q.id] = { selected_option: opt.orig };
                        saveLocalDraft();
                        bodyWrap.querySelectorAll('.st-paper-mcq-opt').forEach((el) => {
                            el.style.background = 'transparent';
                            el.style.borderColor = 'transparent';
                            const c = el.querySelector('.mcq-let-circle');
                            c.style.border = 'none'; c.style.color = '#000'; c.style.background = 'transparent';
                        });
                        optRow.style.background = '#f0f8ff';
                        optRow.style.borderColor = '#bfdbfe';
                        const circle = optRow.querySelector('.mcq-let-circle');
                        circle.style.border = '2px solid #1d4ed8';
                        circle.style.color = '#1e3a8a';
                        circle.style.background = '#dbeafe';
                        clearQuestionError(q.id);
                    });
                    bodyWrap.appendChild(optRow);
                });

            } else if (qType === 'MATCHING') {
                const leftArr = Array.isArray(q.matching_left) ? q.matching_left : [];
                const rightArr = Array.isArray(q.matching_right) ? q.matching_right : [];
                bodyWrap.innerHTML = `
                    <div style="font-size:11.5px;color:#0969da;font-weight:700;margin-bottom:10px;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;">
                        <span>💡 Tarik garis (drag) dari kotak kiri ke kanan, ATAU ketik kotak kiri kemudian ketik kotak kanan.</span>
                        <button type="button" class="btn btn-sm btn-outline m-reset-btn">🗑️ Padam Semua Garis</button>
                    </div>
                    <div class="match-stage" id="match_stage_${q.id}" style="position:relative;display:grid;grid-template-columns:1fr 1.25fr;gap:42px;align-items:start;user-select:none;touch-action:none;">
                        <svg class="match-svg" id="match_svg_${q.id}" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2;overflow:visible;">
                            <defs>
                                <marker id="arr_${q.id}" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
                                    <path d="M0,0 L0,6 L7,3 z" fill="#1d4ed8"></path>
                                </marker>
                            </defs>
                        </svg>
                        <div class="match-col-left" style="display:flex;flex-direction:column;gap:12px;z-index:3;">
                            ${leftArr.map((txt, i) => `
                                <div class="match-box match-left" data-idx="${i}" data-val="${escapeHtml(txt)}"
                                    style="border:1.8px solid #000;border-radius:10px;padding:10px 12px;background:#fff;font-size:12.5px;font-weight:600;cursor:pointer;position:relative;display:flex;align-items:center;justify-content:space-between;gap:8px;">
                                    <span>${i + 1}. ${escapeHtml(txt)}</span>
                                    <span class="match-dot" style="width:11px;height:11px;border-radius:50%;background:#1d4ed8;flex-shrink:0;"></span>
                                </div>
                            `).join('')}
                        </div>
                        <div class="match-col-right" style="display:flex;flex-direction:column;gap:12px;z-index:3;">
                            ${rightArr.map((txt, i) => `
                                <div class="match-box match-right" data-idx="${i}" data-val="${escapeHtml(txt)}"
                                    style="border:1.8px solid #000;border-radius:4px;padding:10px 12px;background:#fff;font-size:12px;line-height:1.4;cursor:pointer;position:relative;display:flex;align-items:center;gap:8px;">
                                    <span class="match-dot" style="width:11px;height:11px;border-radius:50%;border:2px solid #1d4ed8;background:#fff;flex-shrink:0;"></span>
                                    <span style="white-space:pre-line;">${escapeHtml(txt)}</span>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                `;
                postInitQueue.push(() => initMatchingWidget(q, card));

            } else if (qType === 'STRUKTUR_TEKS') {
                // KOTAK TAIP JAWAPAN TERUS TERBUKA (SEBIJI KERTAS ISIAN TEMPAT KOSONG / STRUKTUR PENDEK)
                const hasSnap = Boolean(saved.fileDataUrl);
                bodyWrap.innerHTML = `
                    <input type="text" class="allow-input opt-text-ans" value="${escapeHtml(saved.answer_text || '')}" placeholder="Taip jawapan anda di sini..."
                        style="width:100%;max-width:480px;box-sizing:border-box;padding:8px 12px;border:none;border-bottom:2px solid #1d4ed8;background:#f8fafc;font-family:inherit;font-size:14px;font-weight:700;color:#1e3a8a;outline:none;">

                    <details style="margin-top:8px;font-size:11.5px;">
                        <summary style="cursor:pointer;color:#64748b;font-weight:600;">📷 Lampirkan gambar kiraan / lakaran tambahan (Pilihan)</summary>
                        <div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
                            <label class="btn btn-sm btn-outline" style="cursor:pointer;">
                                📷 Snap Kamera
                                <input type="file" class="inp-cam-snap hidden" accept="image/*" capture="environment">
                            </label>
                            <label class="btn btn-sm btn-outline" style="cursor:pointer;">
                                🖼️ Pilih Galeri / PDF
                                <input type="file" class="inp-gal-pick hidden" accept="image/*,application/pdf">
                            </label>
                        </div>
                        <div class="snap-preview-wrap ${hasSnap ? '' : 'hidden'}" id="snapprev_${q.id}">
                            ${hasSnap && saved.fileMime === 'application/pdf'
                                ? `<div style="font-weight:700;color:#1a7f37;font-size:12px;">📄 Fail PDF: ${escapeHtml(saved.fileName || 'Jawapan.pdf')}</div>`
                                : `<img src="${hasSnap ? saved.fileDataUrl : ''}" alt="Lampiran">`
                            }
                        </div>
                    </details>
                `;
                bindTextAndSnapInputs(q, bodyWrap);

            } else if (qType === 'LUKISAN_KANVAS') {
                bodyWrap.innerHTML = `
                    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:6px;background:var(--gh-bg-subtle);padding:8px;border-radius:8px;margin-bottom:8px;">
                        <div style="display:flex;gap:5px;">
                            <button type="button" class="btn btn-sm btn-accent c-pen-blue">🔵 Pen Biru</button>
                            <button type="button" class="btn btn-sm btn-outline c-pen-black">⚫ Hitam</button>
                            <button type="button" class="btn btn-sm btn-outline c-eraser">🧽 Pemadam</button>
                        </div>
                        <div style="display:flex;gap:5px;">
                            <button type="button" class="btn btn-sm btn-outline c-undo">↩️ Undur</button>
                            <button type="button" class="btn btn-sm btn-danger-outline c-clear">🗑️ Padam</button>
                        </div>
                    </div>
                    <canvas id="draw_canvas_${q.id}" width="700" height="400" style="width:100%;border:2px solid var(--gh-border);border-radius:8px;background:#fff;touch-action:none;cursor:crosshair;"></canvas>
                `;
                postInitQueue.push(() => initQuestionDrawingCanvas(q.id, card));

            } else {
                // TULISAN_GAMBAR (KAMERA / FAIL PDF TUGASAN)
                const hasSnap = Boolean(saved.fileDataUrl);
                bodyWrap.innerHTML = `
                    <div class="camera-capture-box">
                        <div style="font-size:12.5px;color:#0a3069;font-weight:600;margin-bottom:10px;">
                            Ambil gambar kertas jawapan bertulis atau muat naik fail PDF tugasan anda:
                        </div>
                        <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:8px;">
                            <label class="btn-snap-camera">
                                📷 Snap Gambar Kertas Jawapan
                                <input type="file" class="inp-cam-snap hidden" accept="image/*" capture="environment">
                            </label>
                            <label class="btn btn-outline" style="cursor:pointer;">
                                🖼️ Pilih Galeri / PDF
                                <input type="file" class="inp-gal-pick hidden" accept="image/*,application/pdf">
                            </label>
                        </div>
                        <div class="snap-preview-wrap ${hasSnap ? '' : 'hidden'}" id="snapprev_${q.id}">
                            ${hasSnap && saved.fileMime === 'application/pdf'
                                ? `<div style="font-weight:700;color:#1a7f37;font-size:12.5px;">📄 Fail PDF Dilampirkan: ${escapeHtml(saved.fileName || 'Jawapan.pdf')}</div>`
                                : `<img src="${hasSnap ? saved.fileDataUrl : ''}" alt="Pratonton Kertas Jawapan">`
                            }
                            <div style="font-size:12px;font-weight:700;color:#1a7f37;">
                                ${hasSnap ? `✓ Fail sedia (${saved.sizeKb || 140} KB)` : ''}
                            </div>
                        </div>
                    </div>
                    <details style="margin-top:10px;font-size:12px;">
                        <summary style="cursor:pointer;color:var(--gh-muted);font-weight:600;">⌨️ Catatan tambahan (Pilihan)</summary>
                        <textarea class="allow-input opt-text-ans" rows="2" placeholder="Taip catatan tambahan di sini..." style="width:100%;box-sizing:border-box;margin-top:6px;padding:8px 10px;border:1px solid var(--gh-border);border-radius:8px;font-family:inherit;font-size:13px;">${escapeHtml(saved.answer_text || '')}</textarea>
                    </details>
                `;
                bindTextAndSnapInputs(q, bodyWrap);
            }

            card.appendChild(bodyWrap);
            itemsWrap.appendChild(card);
        });

        sheetEl.appendChild(itemsWrap);
        sheetEl.insertAdjacentHTML('beforeend', TPL.renderFooter());
        container.appendChild(sheetEl);
    });

    // -------------------------------------------------------------------------
    // 3. MUKA BELAKANG KERTAS SOALAN: PENGESAHAN PS & PVS (PAGE X OF X)
    // -------------------------------------------------------------------------
    const backSheet = document.createElement('div');
    backSheet.className = 'ilkbs-a4-sheet';
    backSheet.innerHTML = TPL.renderBackCoverHtml({
        exam: activeExam,
        totalPages: totalPaperPages,
        pageNo: totalPaperPages,
        showMarks: false
    });
    container.appendChild(backSheet);

    postInitQueue.forEach((fn) => fn());
    updateAnswerProgress();
}

function bindTextAndSnapInputs(q, bodyWrap) {
    const camInp = bodyWrap.querySelector('.inp-cam-snap');
    const galInp = bodyWrap.querySelector('.inp-gal-pick');
    const txtInp = bodyWrap.querySelector('.opt-text-ans');

    camInp?.addEventListener('click', activateCameraGrace);
    galInp?.addEventListener('click', activateCameraGrace);

    const handleFileSelected = async (ev) => {
        const file = ev.target.files?.[0];
        if (!file) return;
        const prevBox = document.getElementById(`snapprev_${q.id}`);
        prevBox.classList.remove('hidden');
        prevBox.innerHTML = '<div style="font-size:12px;font-weight:700;color:#0969da;">⏳ Mengecilkan saiz gambar...</div>';

        try {
            const existingTxt = answersMap[q.id]?.answer_text || '';
            if (file.type === 'application/pdf') {
                if (file.size > 2000000) {
                    window.alert('Saiz fail PDF melebihi 2 MB.');
                    prevBox.classList.add('hidden');
                    return;
                }
                const pdfUrl = await new Promise((res, rej) => {
                    const r = new FileReader();
                    r.onload = () => res(r.result);
                    r.onerror = rej;
                    r.readAsDataURL(file);
                });
                const kb = Math.round(file.size / 1024);
                answersMap[q.id] = { fileDataUrl: pdfUrl, fileMime: 'application/pdf', fileName: file.name, sizeKb: kb, answer_text: existingTxt };
                prevBox.innerHTML = `<div style="font-weight:700;color:#1a7f37;font-size:12px;">✓ Fail PDF Dilampirkan: ${escapeHtml(file.name)} (${kb} KB)</div>`;
            } else {
                const { dataUrl, approxKb } = await compressImageToDataUrl(file, 1200, 0.74);
                answersMap[q.id] = { fileDataUrl: dataUrl, fileMime: 'image/jpeg', fileName: file.name, sizeKb: approxKb, answer_text: existingTxt };
                prevBox.innerHTML = `
                    <img src="${dataUrl}" alt="Kertas Jawapan">
                    <div style="font-size:11.5px;font-weight:700;color:#1a7f37;">✓ Gambar disimpan (${approxKb} KB)</div>
                `;
            }
            saveLocalDraft();
            clearQuestionError(q.id);
        } catch (err) {
            window.alert('Gagal memproses fail: ' + err.message);
        }
    };

    camInp?.addEventListener('change', handleFileSelected);
    galInp?.addEventListener('change', handleFileSelected);
    txtInp?.addEventListener('input', () => {
        const cur = answersMap[q.id] || {};
        cur.answer_text = txtInp.value;
        answersMap[q.id] = cur;
        saveLocalDraft();
        if (txtInp.value.trim().length > 0) clearQuestionError(q.id);
        else updateAnswerProgress();
    });
}

function initQuestionDrawingCanvas(qId, cardEl) {
    const c = document.getElementById(`draw_canvas_${qId}`);
    if (!c) return;
    const ctx = c.getContext('2d');
    canvasCtxMap[qId] = ctx;
    canvasToolMap[qId] = { color: '#1d4ed8', width: 2.8 };
    canvasHistoryMap[qId] = [];

    const drawLines = () => {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1;
        for (let y = 36; y < c.height; y += 32) {
            ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(c.width, y); ctx.stroke();
        }
    };

    if (answersMap[qId]?.fileDataUrl) {
        const img = new Image();
        img.onload = () => {
            ctx.drawImage(img, 0, 0, c.width, c.height);
            canvasHistoryMap[qId].push(c.toDataURL('image/jpeg', 0.76));
        };
        img.src = answersMap[qId].fileDataUrl;
    } else {
        drawLines();
        canvasHistoryMap[qId].push(c.toDataURL('image/jpeg', 0.76));
    }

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
        ctx.strokeStyle = canvasToolMap[qId].color;
        ctx.lineWidth = canvasToolMap[qId].width;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        const p = getPos(e);
        ctx.beginPath(); ctx.moveTo(p.x, p.y);
    };
    const move = (e) => {
        if (!drawing) return;
        e.preventDefault();
        const p = getPos(e);
        ctx.lineTo(p.x, p.y); ctx.stroke();
    };
    const end = () => {
        if (!drawing) return;
        drawing = false;
        const snap = c.toDataURL('image/jpeg', 0.76);
        canvasHistoryMap[qId].push(snap);
        if (canvasHistoryMap[qId].length > 10) canvasHistoryMap[qId].shift();
        answersMap[qId] = { fileDataUrl: snap, fileMime: 'image/jpeg', hasCanvas: true };
        saveLocalDraft();
        clearQuestionError(qId);
    };

    c.addEventListener('mousedown', start); c.addEventListener('mousemove', move); window.addEventListener('mouseup', end);
    c.addEventListener('touchstart', start, { passive: false }); c.addEventListener('touchmove', move, { passive: false }); window.addEventListener('touchend', end);

    cardEl.querySelector('.c-pen-blue').addEventListener('click', () => { canvasToolMap[qId] = { color: '#1d4ed8', width: 2.8 }; });
    cardEl.querySelector('.c-pen-black').addEventListener('click', () => { canvasToolMap[qId] = { color: '#0f172a', width: 2.8 }; });
    cardEl.querySelector('.c-eraser').addEventListener('click', () => { canvasToolMap[qId] = { color: '#ffffff', width: 18 }; });
    cardEl.querySelector('.c-undo').addEventListener('click', () => {
        const h = canvasHistoryMap[qId];
        if (h.length <= 1) return;
        h.pop();
        const img = new Image();
        img.onload = () => {
            ctx.clearRect(0, 0, c.width, c.height);
            ctx.drawImage(img, 0, 0, c.width, c.height);
            if (h.length > 1) answersMap[qId] = { fileDataUrl: h[h.length - 1], fileMime: 'image/jpeg', hasCanvas: true };
            else delete answersMap[qId];
            saveLocalDraft();
            updateAnswerProgress();
        };
        img.src = h[h.length - 1];
    });
    cardEl.querySelector('.c-clear').addEventListener('click', () => {
        if (!window.confirm('Kosongkan lakaran ini?')) return;
        drawLines();
        delete answersMap[qId];
        canvasHistoryMap[qId] = [c.toDataURL('image/jpeg', 0.76)];
        saveLocalDraft();
        updateAnswerProgress();
    });
}

function initMatchingWidget(q, cardEl) {
    const stage = cardEl.querySelector(`#match_stage_${q.id}`);
    const svg = cardEl.querySelector(`#match_svg_${q.id}`);
    if (!stage || !svg) return;

    const leftBoxes = Array.from(stage.querySelectorAll('.match-left'));
    const rightBoxes = Array.from(stage.querySelectorAll('.match-right'));

    let pairMap = {};
    try {
        if (answersMap[q.id]?.answer_text) {
            pairMap = JSON.parse(answersMap[q.id].answer_text) || {};
        }
    } catch (_) { pairMap = {}; }

    let selectedLeftBox = null;
    let draggingLeftBox = null;
    let tempLine = null;

    const getAnchor = (box, side) => {
        const sr = stage.getBoundingClientRect();
        const br = box.getBoundingClientRect();
        return {
            x: side === 'left' ? (br.right - sr.left) : (br.left - sr.left),
            y: (br.top + br.height / 2) - sr.top
        };
    };

    const savePairs = () => {
        const count = Object.keys(pairMap).length;
        answersMap[q.id] = {
            answer_text: JSON.stringify(pairMap),
            matchCount: count,
            matchTotal: leftBoxes.length
        };
        saveLocalDraft();
        if (count >= leftBoxes.length) clearQuestionError(q.id);
        else updateAnswerProgress();
    };

    const drawAllLines = () => {
        svg.querySelectorAll('line.perm-line').forEach((l) => l.remove());
        leftBoxes.forEach((lb) => {
            const lVal = lb.dataset.val;
            const rVal = pairMap[lVal];
            lb.style.borderColor = (selectedLeftBox === lb) ? '#0969da' : (rVal ? '#1d4ed8' : '#000');
            lb.style.background = (selectedLeftBox === lb) ? '#ddf4ff' : '#fff';

            if (rVal) {
                const rb = rightBoxes.find((b) => b.dataset.val === rVal);
                if (rb) {
                    const p1 = getAnchor(lb, 'left');
                    const p2 = getAnchor(rb, 'right');
                    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
                    line.setAttribute('class', 'perm-line');
                    line.setAttribute('x1', p1.x);
                    line.setAttribute('y1', p1.y);
                    line.setAttribute('x2', p2.x - 4);
                    line.setAttribute('y2', p2.y);
                    line.setAttribute('stroke', '#1d4ed8');
                    line.setAttribute('stroke-width', '2.8');
                    line.setAttribute('marker-end', `url(#arr_${q.id})`);
                    svg.appendChild(line);
                }
            }
        });

        const usedRights = new Set(Object.values(pairMap));
        rightBoxes.forEach((rb) => {
            const used = usedRights.has(rb.dataset.val);
            rb.style.borderColor = used ? '#1d4ed8' : '#000';
            rb.style.background = used ? '#f0f7ff' : '#fff';
        });
    };

    const connectPair = (lb, rb) => {
        const lVal = lb.dataset.val;
        const rVal = rb.dataset.val;
        Object.keys(pairMap).forEach((k) => { if (pairMap[k] === rVal) delete pairMap[k]; });
        pairMap[lVal] = rVal;
        selectedLeftBox = null;
        savePairs();
        drawAllLines();
    };

    leftBoxes.forEach((lb) => {
        lb.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            draggingLeftBox = lb;
            selectedLeftBox = lb;
            drawAllLines();

            const p1 = getAnchor(lb, 'left');
            tempLine = document.createElementNS('http://www.w3.org/2000/svg', 'line');
            tempLine.setAttribute('x1', p1.x);
            tempLine.setAttribute('y1', p1.y);
            tempLine.setAttribute('x2', p1.x);
            tempLine.setAttribute('y2', p1.y);
            tempLine.setAttribute('stroke', '#0969da');
            tempLine.setAttribute('stroke-width', '2.5');
            tempLine.setAttribute('stroke-dasharray', '5,4');
            svg.appendChild(tempLine);
        });
    });

    window.addEventListener('pointermove', (e) => {
        if (!draggingLeftBox || !tempLine) return;
        const sr = stage.getBoundingClientRect();
        tempLine.setAttribute('x2', e.clientX - sr.left);
        tempLine.setAttribute('y2', e.clientY - sr.top);
    });

    window.addEventListener('pointerup', (e) => {
        if (!draggingLeftBox) return;
        if (tempLine) { tempLine.remove(); tempLine = null; }

        const targetEl = document.elementFromPoint(e.clientX, e.clientY);
        const rb = targetEl?.closest?.('.match-right');
        if (rb && stage.contains(rb)) {
            connectPair(draggingLeftBox, rb);
        }
        draggingLeftBox = null;
    });

    rightBoxes.forEach((rb) => {
        rb.addEventListener('click', () => {
            if (selectedLeftBox) connectPair(selectedLeftBox, rb);
        });
    });

    cardEl.querySelector('.m-reset-btn').addEventListener('click', () => {
        pairMap = {};
        selectedLeftBox = null;
        savePairs();
        drawAllLines();
    });

    window.addEventListener('resize', drawAllLines);
    setTimeout(drawAllLines, 80);
}

function isQuestionAnswered(q) {
    const qType = q.question_type || 'MCQ';
    if (qType === 'ARAHAN') return true;
    const a = answersMap[q.id];
    if (!a) return false;
    if (qType === 'MCQ') return Boolean(a.selected_option);
    if (qType === 'MATCHING') return (a.matchCount || 0) >= (q.matching_left?.length || 1);
    if (qType === 'LUKISAN_KANVAS') return Boolean(a.hasCanvas && a.fileDataUrl);
    return Boolean(a.fileDataUrl || (a.answer_text && a.answer_text.trim().length > 0));
}

function clearQuestionError(qId) {
    document.getElementById(`qcard_${qId}`)?.classList.remove('unanswered-err');
    document.getElementById(`qerr_${qId}`)?.classList.add('hidden');
    updateAnswerProgress();
}

function updateAnswerProgress() {
    const realQs = examQuestions.filter((q) => (q.question_type || 'MCQ') !== 'ARAHAN');
    const count = realQs.filter(isQuestionAnswered).length;
    document.getElementById('answer-progress').textContent = `Dijawab: ${count} / ${realQs.length}`;
}

// Pemasa & Anti-Curang
function startCountdownTimer() {
    if (timerInterval) clearInterval(timerInterval);
    const el = document.getElementById('exam-timer');
    const tick = () => {
        const rem = Math.max(0, Math.floor((examEndTimeMs - Date.now()) / 1000));
        const m = Math.floor(rem / 60);
        const s = rem % 60;
        el.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
        el.classList.toggle('warning', rem <= 300);
        if (rem <= 0) {
            clearInterval(timerInterval);
            submitFinalExam('MASA_TAMAT');
        }
    };
    tick();
    timerInterval = setInterval(tick, 1000);
}

function updateWarnBadgeUI() {
    const b = document.getElementById('warn-badge-small');
    if (tabSwitchCount > 0) {
        b.textContent = `Amaran: ${tabSwitchCount}/3`;
        b.classList.remove('hidden');
    } else {
        b.classList.add('hidden');
    }
}

function bindAntiCheatEvents() {
    if (antiCheatBound) return;
    antiCheatBound = true;

    const recordViolation = () => {
        if (!examRunning || isSubmitting) return;
        if (String(activeExam?.title || '').includes('TUGASAN')) return;
        if (Date.now() < cameraGraceUntil) return;
        if (Date.now() - lastWarnTime < 1500) return;
        lastWarnTime = Date.now();

        tabSwitchCount++;
        saveLocalDraft();
        updateWarnBadgeUI();

        if (tabSwitchCount >= 3) {
            document.getElementById('anticheat-overlay').classList.add('hidden');
            submitFinalExam('AUTO_HANTAR_TUKAR_SKRIN_3X');
        } else {
            document.getElementById('anticheat-count-text').textContent = `${tabSwitchCount} / 3`;
            document.getElementById('anticheat-overlay').classList.remove('hidden');
        }
    };

    document.addEventListener('visibilitychange', () => { if (document.hidden) recordViolation(); });
    window.addEventListener('blur', recordViolation);
}

document.getElementById('btn-resume-exam').addEventListener('click', async () => {
    document.getElementById('anticheat-overlay').classList.add('hidden');
    try { if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen(); } catch (_) {}
});

document.getElementById('btn-submit-exam').addEventListener('click', async () => {
    if (!examRunning || isSubmitting) return;
    let firstMissing = null;
    examQuestions.forEach((q) => {
        if ((q.question_type || 'MCQ') === 'ARAHAN') return;
        const ok = isQuestionAnswered(q);
        document.getElementById(`qcard_${q.id}`)?.classList.toggle('unanswered-err', !ok);
        document.getElementById(`qerr_${q.id}`)?.classList.toggle('hidden', ok);
        if (!ok && !firstMissing) firstMissing = document.getElementById(`qcard_${q.id}`);
    });

    if (firstMissing) {
        firstMissing.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
    }

    if (!window.confirm('Hantar kertas jawapan anda sekarang? Anda tidak boleh mengubah jawapan selepas dihantar.')) return;
    await submitFinalExam('NORMAL');
});

async function submitFinalExam(reason = 'NORMAL') {
    if (!activeExam || isSubmitting) return;
    isSubmitting = true;
    examRunning = false;
    if (timerInterval) clearInterval(timerInterval);

    const btn = document.getElementById('btn-submit-exam');
    btn.disabled = true;
    btn.textContent = 'Menyimpan & menghantar kertas jawapan...';

    try {
        const itemsPayload = [];

        for (const q of examQuestions) {
            if ((q.question_type || 'MCQ') === 'ARAHAN') continue;

            const ans = answersMap[q.id] || {};
            let uploadedUrl = null;

            if (ans.fileDataUrl) {
                const blob = dataUrlToBlob(ans.fileDataUrl);
                const ext = ans.fileMime === 'application/pdf' ? 'pdf' : 'jpg';
                const filePath = `jawapan_pelajar/${studentProfile.ic_number}_${activeExam.id}_${q.id}_${Date.now()}.${ext}`;
                const { error: upErr } = await supabaseClient.storage
                    .from('evidens-sas')
                    .upload(filePath, blob, { contentType: ans.fileMime || 'image/jpeg', upsert: true });

                if (upErr) throw new Error('Gagal memuat naik lampiran jawapan: ' + upErr.message);
                uploadedUrl = supabaseClient.storage.from('evidens-sas').getPublicUrl(filePath).data.publicUrl;
            }

            itemsPayload.push({
                question_id: q.id,
                selected_option: ans.selected_option || '',
                answer_text: ans.answer_text || '',
                answer_file_url: uploadedUrl || ''
            });
        }

        const { data, error } = await supabaseClient.rpc('submit_digital_exam', {
            p_exam_id: activeExam.id,
            p_items: itemsPayload,
            p_tab_switches: tabSwitchCount,
            p_reason: reason
        });

        if (error || !data?.success) {
            throw new Error(data?.message || error?.message || 'Ralat menghantar jawapan.');
        }

        clearLocalDraft(activeExam);
        if (document.fullscreenElement && document.exitFullscreen) {
            try { await document.exitFullscreen(); } catch (_) {}
        }

        activeExam = null;
        examQuestions = [];
        answersMap = {};

        const tyMsg = document.getElementById('thankyou-msg');
        if (reason === 'AUTO_HANTAR_TUKAR_SKRIN_3X') {
            tyMsg.textContent = 'Penilaian ditamatkan secara automatik kerana melebihi had 3 kali amaran keluar skrin.';
        } else if (reason === 'MASA_TAMAT') {
            tyMsg.textContent = 'Masa menjawab telah tamat dan kertas jawapan anda telah dihantar secara automatik.';
        } else {
            tyMsg.textContent = 'Kertas jawapan anda telah berjaya direkodkan. Sebaik sahaja disemak oleh PS dan disahkan oleh PVS, kertas anda akan masuk ke dalam Rak 3 e-Portfolio anda.';
        }

        showMainView(viewThankyou);
    } catch (err) {
        examRunning = true;
        window.alert(err.message);
    } finally {
        isSubmitting = false;
        btn.disabled = false;
        btn.textContent = 'Hantar Kertas Jawapan Akhir ✓';
    }
}

// ============================================================================
// 4. RAK 3 e-PORTFOLIO PELAJAR (PASPORT, PETI DISAHKAN PVS & BUKU SELAK D1C(a))
// ============================================================================
function renderPassportSettingsUI() {
    if (!studentProfile) return;
    const img = document.getElementById('passport-preview-img');
    const txt = document.getElementById('passport-empty-txt');
    if (studentProfile.passport_photo_url) {
        img.src = studentProfile.passport_photo_url;
        img.classList.remove('hidden');
        txt.classList.add('hidden');
    }
    document.getElementById('select-religious-elective').value = studentProfile.religious_elective || 'ISLAM';
}

document.getElementById('btn-upload-passport').addEventListener('click', () => {
    document.getElementById('passport-file-input').click();
});

document.getElementById('passport-file-input').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file || !studentProfile) return;
    const btn = document.getElementById('btn-upload-passport');
    btn.disabled = true; btn.textContent = 'Memampatkan...';

    try {
        const { dataUrl } = await compressImageToDataUrl(file, 480, 0.82);
        const blob = dataUrlToBlob(dataUrl);
        const path = `pasport/${studentProfile.ic_number}_${Date.now()}.jpg`;
        const { error: upErr } = await supabaseClient.storage.from('evidens-sas').upload(path, blob, { contentType: 'image/jpeg', upsert: true });
        if (upErr) throw new Error(upErr.message);

        const publicUrl = supabaseClient.storage.from('evidens-sas').getPublicUrl(path).data.publicUrl;
        const { error: dbErr } = await supabaseClient
            .from('students_master')
            .update({ passport_photo_url: publicUrl })
            .eq('ic_number', studentProfile.ic_number);
        if (dbErr) throw new Error(dbErr.message);

        studentProfile.passport_photo_url = publicUrl;
        renderPassportSettingsUI();
        showAlert('Gambar berukuran pasport berjaya disimpan untuk kulit e-Portfolio!', 'success');
    } catch (err) {
        showAlert('Gagal memuat naik foto pasport: ' + err.message);
    } finally {
        btn.disabled = false; btn.textContent = '📷 Muat Naik Gambar Pasport';
        e.target.value = '';
    }
});

document.getElementById('select-religious-elective').addEventListener('change', async (e) => {
    if (!studentProfile) return;
    const val = e.target.value;
    await supabaseClient.from('students_master').update({ religious_elective: val }).eq('ic_number', studentProfile.ic_number);
    studentProfile.religious_elective = val;
});

function renderPortfolioSemButtons() {
    const box = document.getElementById('portfolio-sem-tabs');
    box.innerHTML = '';
    SEM_LIST.forEach((sem) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `btn btn-sm ${sem === activePortfolioSem ? 'btn-accent' : 'btn-outline'}`;
        b.textContent = sem;
        b.addEventListener('click', async () => {
            activePortfolioSem = sem;
            renderPortfolioSemButtons();
            await loadPortfolioShelfData();
        });
        box.appendChild(b);
    });
}

async function refreshPortfolioInboxBadge() {
    if (!studentProfile) return;
    const [{ data: subs }, { data: filed }] = await Promise.all([
        supabaseClient.from('submissions').select('id, verify_status').eq('student_ic', studentProfile.ic_number).eq('verify_status', 'DISAHKAN_PVS'),
        supabaseClient.from('portfolio_items').select('submission_id').eq('student_ic', studentProfile.ic_number)
    ]);
    const filedSet = new Set((filed || []).map((f) => f.submission_id));
    const unfiledCount = (subs || []).filter((s) => !filedSet.has(s.id)).length;
    const badge = document.getElementById('inbox-badge-count');
    badge.textContent = unfiledCount;
    badge.classList.toggle('hidden', unfiledCount === 0);
}

async function loadPortfolioShelfData() {
    if (!studentProfile) return;
    await refreshPortfolioInboxBadge();

    const [{ data: subs }, { data: filedItems }] = await Promise.all([
        supabaseClient.from('submissions').select('*, exams(title, paper_code, subject_code, subject_name, semester)').eq('student_ic', studentProfile.ic_number).order('submitted_at', { ascending: false }),
        supabaseClient.from('portfolio_items').select('*, submissions(percentage, result_label, exams(title, paper_code, subject_code, subject_name))').eq('student_ic', studentProfile.ic_number).eq('semester', activePortfolioSem)
    ]);

    const semSubs = (subs || []).filter((s) => (s.exams?.semester || 'Sem 1') === activePortfolioSem);
    const filedSet = new Set((filedItems || []).map((i) => i.submission_id));

    const readyToFile = semSubs.filter((s) => s.verify_status === 'DISAHKAN_PVS' && !filedSet.has(s.id));
    const stillPending = semSubs.filter((s) => s.verify_status !== 'DISAHKAN_PVS');

    const inboxEl = document.getElementById('portfolio-verified-inbox');
    if (!readyToFile.length) {
        inboxEl.innerHTML = `<div style="font-size:12px;color:#8c6d1f;font-style:italic;margin-top:8px;">Tiada kertas baharu yang menunggu untuk difailkan pada ${escapeHtml(activePortfolioSem)}.</div>`;
    } else {
        inboxEl.innerHTML = '';
        readyToFile.forEach((r) => {
            const ex = r.exams || {};
            const code = ex.subject_code || '';
            const pType = code.includes('Z-009') ? 'CORE_JPK' : 'UMUM_KBS';
            const div = document.createElement('div');
            div.className = 'inbox-item';
            div.innerHTML = `
                <div>
                    <strong style="font-size:13px;">${escapeHtml(code)} — ${escapeHtml(ex.title || 'Penilaian')} (${escapeHtml(ex.paper_code || '-')})</strong>
                    <div style="font-size:12px;color:var(--gh-muted);">Markah: <strong>${r.percentage || 0}% (${escapeHtml(r.result_label || 'LULUS')})</strong> • ✓ Disahkan PS &amp; PVS</div>
                </div>
                <button type="button" class="btn btn-sm btn-primary">📁 Masukkan ke Portfolio</button>
            `;
            div.querySelector('button').addEventListener('click', async () => {
                const { error } = await supabaseClient.from('portfolio_items').insert({
                    student_ic: studentProfile.ic_number,
                    submission_id: r.id,
                    portfolio_type: pType,
                    semester: activePortfolioSem,
                    subject_code: code
                });
                if (error) { showAlert(error.message); return; }
                await loadPortfolioShelfData();
            });
            inboxEl.appendChild(div);
        });
    }

    const pendingStrip = document.getElementById('portfolio-pending-strip');
    if (!stillPending.length) {
        pendingStrip.innerHTML = 'Semua kertas penilaian semester ini telah disahkan.';
    } else {
        pendingStrip.innerHTML = `<strong>⏳ Dalam Proses Pengesahan (${stillPending.length} kertas):</strong> ` +
            stillPending.map((p) => {
                const st = p.verify_status === 'DISAHKAN_PS' ? 'Menunggu PVS' : 'Menunggu PS';
                return `<span style="display:inline-block;background:#fff;border:1px solid #e5c76b;padding:1px 8px;border-radius:999px;margin:2px;">🔒 ${escapeHtml(p.exams?.subject_code || '')} ${escapeHtml(p.exams?.title || '')} (${st})</span>`;
            }).join(' ');
    }

    const umumCount = (filedItems || []).filter((i) => i.portfolio_type === 'UMUM_KBS').length;
    const coreCount = (filedItems || []).filter((i) => i.portfolio_type === 'CORE_JPK').length;
    const tekCount = (filedItems || []).filter((i) => i.portfolio_type === 'TEKNIKAL_JPK').length;

    const semEnc = encodeURIComponent(activePortfolioSem);
    document.getElementById('portfolio-books-shelf').innerHTML = `
        <div class="book-card">
            <div>
                <div class="book-head-umum">
                    <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:800;color:#82071e;">
                        <span>SET 1 • SUBJEK UMUM</span><span>LAMPIRAN "D1C(a)"</span>
                    </div>
                    <h3 style="margin:6px 0 2px;font-size:15px;">📘 Fail Kulit Keras Subjek Umum</h3>
                    <div style="font-size:12px;color:var(--gh-muted);">Pengesahan PS &amp; PVS • ${escapeHtml(activePortfolioSem)}</div>
                </div>
                <div class="panel-body">
                    <div style="font-weight:700;font-size:13px;margin-bottom:6px;">${umumCount} Kertas Penilaian Difailkan</div>
                    <div style="font-size:12px;color:var(--gh-muted);">Klik di bawah untuk menyelak buku kulit keras e-Portfolio anda atau mencetak keseluruhan fail.</div>
                </div>
            </div>
            <div style="padding:0 16px 16px;">
                <a href="eportfolio.html?sem=${semEnc}&type=UMUM_KBS" target="_blank" class="btn btn-accent" style="width:100%;box-sizing:border-box;">
                    📖 Buka &amp; Selak Buku e-Portfolio
                </a>
            </div>
        </div>

        <div class="book-card">
            <div>
                <div class="book-head-core">
                    <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:700;opacity:0.9;">
                        <span>SET 2 • CORE ABILITIES</span><span>Z-009 JPK</span>
                    </div>
                    <h3 style="margin:6px 0 2px;font-size:15px;color:#fff;">📗 Portfolio Core Abilities</h3>
                    <div style="font-size:12px;opacity:0.85;">${escapeHtml(activePortfolioSem)}</div>
                </div>
                <div class="panel-body">
                    <div style="font-weight:700;font-size:13px;margin-bottom:6px;">${coreCount} Evidens Difailkan</div>
                    <div style="font-size:12px;color:var(--gh-muted);">Rak simpanan rasmi Core Abilities sepanjang tempoh latihan.</div>
                </div>
            </div>
            <div style="padding:0 16px 16px;">
                <a href="eportfolio.html?sem=${semEnc}&type=CORE_JPK" target="_blank" class="btn btn-outline" style="width:100%;box-sizing:border-box;">
                    📖 Buka Buku Core Abilities
                </a>
            </div>
        </div>

        <div class="book-card">
            <div>
                <div class="book-head-tek">
                    <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:700;opacity:0.9;">
                        <span>SET 3 • TEKNIKAL NOSS</span><span>${escapeHtml(studentProfile.course_code || 'NOSS')}</span>
                    </div>
                    <h3 style="margin:6px 0 2px;font-size:15px;color:#fff;">📙 Portfolio Pembangunan Kemahiran</h3>
                    <div style="font-size:12px;opacity:0.85;">${escapeHtml(activePortfolioSem)}</div>
                </div>
                <div class="panel-body">
                    <div style="font-weight:700;font-size:13px;margin-bottom:6px;">${tekCount} Evidens Difailkan</div>
                    <div style="font-size:12px;color:var(--gh-muted);">Slot fail penilaian pengetahuan program ${escapeHtml(studentProfile.course_code || '-')}.</div>
                </div>
            </div>
            <div style="padding:0 16px 16px;">
                <a href="eportfolio.html?sem=${semEnc}&type=TEKNIKAL_JPK" target="_blank" class="btn btn-outline" style="width:100%;box-sizing:border-box;">
                    📖 Buka Buku Teknikal
                </a>
            </div>
        </div>
    `;
}

document.getElementById('btn-ty-home').addEventListener('click', async () => {
    showMainView(viewList);
    await loadAvailableExams();
    await refreshPortfolioInboxBadge();
});

async function handleLogout() {
    if (timerInterval) clearInterval(timerInterval);
    await supabaseClient.auth.signOut();
    window.location.replace('index.html');
}

document.getElementById('btn-logout').addEventListener('click', handleLogout);
document.getElementById('btn-ty-logout').addEventListener('click', handleLogout);

document.addEventListener('DOMContentLoaded', initStudent);
