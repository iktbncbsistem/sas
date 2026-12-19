// js/student.js (v27 - Cache-Buster ePortfolio v46 +  Drag & Drop + Pautan Google Drive + Sokongan Penuh .docx/.xlsx/.pptx Sehingga 25MB Tanpa Gangguan Anti-Curang +  e-Portfolio Interaktif: Susun Isi Kandungan Drag & Drop + Upload Dokumen Tambahan + Auto-Discovery Gemini 3)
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

let activeExam = null;
let examQuestions = [];
let answersMap = {};
let examEndTimeMs = 0;
let timerInterval = null;
let examRunning = false;
let isSubmitting = false;
let tabSwitchCount = 0;
let lastWarnTime = 0;
let cameraGraceUntil = 0;
let antiCheatBound = false;

// Pemboleh ubah Auto-Save 2 Lapisan & Baris Gilir Luar Talian (v13)
let localSaveDebounceTimer = null;
let cloudSyncInterval = null;
let offlineRetryInterval = null;
let cloudDraftDirty = false;
let cloudDraftSyncing = false;
let cloudDraftTableAvailable = true;
let pendingSubmissionState = null; // { reason, sealedAt } jika menunggu internet pulih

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

function richFmt(str) {
    if (window.SAS_PAPER_TEMPLATES?.renderRichTextHtml) {
        return window.SAS_PAPER_TEMPLATES.renderRichTextHtml(str);
    }
    return escapeHtml(str);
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

function activateCameraGrace(durationMs = 180000) {
    cameraGraceUntil = Math.max(cameraGraceUntil, Date.now() + durationMs);
}

window.addEventListener('focus', () => {
    if (cameraGraceUntil > Date.now()) {
        // Beri masa 3.5 saat selepas tetingkap memilih fail ditutup supaya tiada amaran palsu tercetus
        cameraGraceUntil = Math.min(cameraGraceUntil, Date.now() + 3500);
    }
});

// =========================================================================
// ENJIN AUTO-SAVE 2 LAPISAN (INDEXEDDB + LOCALSTORAGE + SUPABASE CLOUD SYNC)
// =========================================================================
const IDB_NAME = 'sas_exam_autosave_v13';
const IDB_STORE = 'exam_drafts_store';
let idbPromise = null;

function openOfflineDraftDB() {
    if (idbPromise) return idbPromise;
    idbPromise = new Promise((resolve) => {
        if (!window.indexedDB) { resolve(null); return; }
        try {
            const req = indexedDB.open(IDB_NAME, 1);
            req.onupgradeneeded = (e) => {
                const db = e.target.result;
                if (!db.objectStoreNames.contains(IDB_STORE)) {
                    db.createObjectStore(IDB_STORE, { keyPath: 'draftKey' });
                }
            };
            req.onsuccess = (e) => resolve(e.target.result);
            req.onerror = () => resolve(null);
        } catch (_) {
            resolve(null);
        }
    });
    return idbPromise;
}

async function idbPutDraft(record) {
    const db = await openOfflineDraftDB();
    if (!db) return false;
    return new Promise((resolve) => {
        try {
            const tx = db.transaction(IDB_STORE, 'readwrite');
            tx.objectStore(IDB_STORE).put(record);
            tx.oncomplete = () => resolve(true);
            tx.onerror = () => resolve(false);
        } catch (_) {
            resolve(false);
        }
    });
}

async function idbGetDraft(draftKey) {
    const db = await openOfflineDraftDB();
    if (!db) return null;
    return new Promise((resolve) => {
        try {
            const tx = db.transaction(IDB_STORE, 'readonly');
            const req = tx.objectStore(IDB_STORE).get(draftKey);
            req.onsuccess = () => resolve(req.result || null);
            req.onerror = () => resolve(null);
        } catch (_) {
            resolve(null);
        }
    });
}

async function idbDeleteDraft(draftKey) {
    const db = await openOfflineDraftDB();
    if (!db) return;
    return new Promise((resolve) => {
        try {
            const tx = db.transaction(IDB_STORE, 'readwrite');
            tx.objectStore(IDB_STORE).delete(draftKey);
            tx.oncomplete = () => resolve();
            tx.onerror = () => resolve();
        } catch (_) {
            resolve();
        }
    });
}

function getStudentKeyPart() {
    return studentProfile?.ic_number || 'anon';
}

function getDraftStorageKey(examId, attempt) {
    return `sas_v13_draft_${getStudentKeyPart()}_${examId}_${attempt || 1}`;
}

function getLegacyV12Key(examId, attempt) {
    return `sas_v12_draft_${examId}_${attempt || 1}`;
}

function getActiveSessionPointerKey(icNumber) {
    return `sas_v13_active_session_${icNumber || getStudentKeyPart()}`;
}

function buildLiteAnswersMap(srcMap) {
    const lite = {};
    Object.keys(srcMap || {}).forEach((qId) => {
        const a = srcMap[qId];
        if (!a) return;
        const copy = { ...a };
        // Elakkan QuotaExceededError pada localStorage & Cloud Draft bagi gambar/PDF besar (IndexedDB simpan penuh)
        if (copy.fileDataUrl && copy.fileDataUrl.length > 45000) {
            delete copy.fileDataUrl;
            copy.hasLocalAttachment = true;
        }
        lite[qId] = copy;
    });
    return lite;
}

function buildShuffledOrderMap(questions) {
    const map = {};
    (questions || []).forEach((q) => {
        if ((q.question_type || 'MCQ') === 'MCQ' && Array.isArray(q.shuffledOptions)) {
            map[q.id] = q.shuffledOptions.map((o) => o.orig);
        }
    });
    return map;
}

function ensureAutoSaveStatusNode() {
    let node = document.getElementById('autosave-status-lbl');
    if (node) return node;
    const prog = document.getElementById('answer-progress');
    if (prog && prog.parentElement) {
        const spans = prog.parentElement.querySelectorAll('span');
        if (spans.length >= 2) {
            node = spans[1];
            node.id = 'autosave-status-lbl';
            return node;
        }
    }
    return null;
}

function formatTimeShort(ts = Date.now()) {
    try {
        return new Date(ts).toLocaleTimeString('ms-MY', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    } catch (_) {
        return '';
    }
}

function updateAutoSaveIndicator(state, extraText = '') {
    const el = ensureAutoSaveStatusNode();
    if (!el) return;
    if (!navigator.onLine || state === 'offline') {
        el.style.color = '#ffd33d';
        el.textContent = `🟠 Tiada Internet — Tersimpan di Peranti (${formatTimeShort()})`;
    } else if (state === 'saving') {
        el.style.color = '#79c0ff';
        el.textContent = '🟡 Menyimpan jawapan...';
    } else if (state === 'syncing') {
        el.style.color = '#79c0ff';
        el.textContent = '🔄 Menyegerak ke Pelayan...';
    } else if (state === 'queued') {
        el.style.color = '#ffd33d';
        el.textContent = '📡 Jawapan Dikunci — Menunggu Internet Pulih...';
    } else {
        el.style.color = '#56d364';
        el.textContent = `🟢 Auto-Simpan (${extraText || formatTimeShort()})`;
    }
}

function isNetworkError(err) {
    if (!navigator.onLine) return true;
    const msg = String(err?.message || err || '').toLowerCase();
    return (
        msg.includes('failed to fetch') ||
        msg.includes('networkerror') ||
        msg.includes('network request failed') ||
        msg.includes('load failed') ||
        msg.includes('internet') ||
        msg.includes('timeout') ||
        msg.includes('502') ||
        msg.includes('503') ||
        msg.includes('504')
    );
}

// Lapisan 1: Simpan serta-merta ke LocalStorage (sinkron <1ms) + IndexedDB (penuh bersama gambar/lukisan/PDF)
function saveLocalDraft(opts = {}) {
    if (!activeExam) return;
    const immediate = Boolean(opts.immediate);
    const attemptNo = Number(activeExam.next_attempt) || 1;
    const draftKey = getDraftStorageKey(activeExam.id, attemptNo);
    const now = Date.now();
    const status = pendingSubmissionState ? 'PENDING_FINAL_SUBMIT' : 'IN_PROGRESS';

    updateAutoSaveIndicator('saving');
    cloudDraftDirty = true;

    // 1A. Tulis salinan ringan secara sinkron ke localStorage supaya tutup tab / elektrik terputus tak hilang teks & MCQ
    try {
        const litePayload = {
            draftKey,
            studentIc: studentProfile?.ic_number || '',
            examId: activeExam.id,
            attempt: attemptNo,
            exam: activeExam,
            shuffledMap: buildShuffledOrderMap(examQuestions),
            answersLite: buildLiteAnswersMap(answersMap),
            examEndTimeMs,
            tabSwitchCount,
            status,
            pendingReason: pendingSubmissionState?.reason || null,
            sealedAt: pendingSubmissionState?.sealedAt || null,
            updatedAt: now
        };
        localStorage.setItem(draftKey, JSON.stringify(litePayload));
        localStorage.setItem(getActiveSessionPointerKey(), JSON.stringify({
            draftKey,
            examId: activeExam.id,
            attempt: attemptNo,
            status,
            updatedAt: now
        }));
    } catch (_) {}

    // 1B. Tulis rekod penuh (termasuk gambar kamera, PDF, kanvas lukisan & senarai soalan penuh) ke IndexedDB
    const writeFullToIdb = async () => {
        const fullRecord = {
            draftKey,
            studentIc: studentProfile?.ic_number || '',
            examId: activeExam.id,
            attempt: attemptNo,
            exam: activeExam,
            examQuestions,
            answersMap,
            examEndTimeMs,
            tabSwitchCount,
            status,
            pendingReason: pendingSubmissionState?.reason || null,
            sealedAt: pendingSubmissionState?.sealedAt || null,
            updatedAt: Date.now()
        };
        await idbPutDraft(fullRecord);
        if (pendingSubmissionState) {
            updateAutoSaveIndicator('queued');
        } else {
            updateAutoSaveIndicator(navigator.onLine ? 'saved' : 'offline');
        }
    };

    if (localSaveDebounceTimer) clearTimeout(localSaveDebounceTimer);
    if (immediate) {
        writeFullToIdb();
    } else {
        localSaveDebounceTimer = setTimeout(writeFullToIdb, 220);
    }
}

async function loadCombinedLocalDraft(examId, attempt) {
    const attemptNo = Number(attempt) || 1;
    const draftKey = getDraftStorageKey(examId, attemptNo);
    const idbRec = await idbGetDraft(draftKey);

    let lsRec = null;
    try {
        const raw = localStorage.getItem(draftKey) || localStorage.getItem(getLegacyV12Key(examId, attemptNo));
        if (raw) lsRec = JSON.parse(raw);
    } catch (_) {}

    if (!idbRec && !lsRec) return null;

    // Gabungkan jawapan penuh IndexedDB (ada gambar/kanvas) dengan jawapan teks terkini dari localStorage
    const mergedAnswers = { ...(idbRec?.answersMap || {}) };
    const lsAns = lsRec?.answersLite || lsRec?.answersMap || {};
    if (!idbRec || (lsRec?.updatedAt || 0) >= (idbRec?.updatedAt || 0)) {
        Object.keys(lsAns).forEach((qId) => {
            const prevFull = mergedAnswers[qId] || {};
            const newerLite = lsAns[qId] || {};
            mergedAnswers[qId] = {
                ...prevFull,
                ...newerLite,
                fileDataUrl: newerLite.fileDataUrl || prevFull.fileDataUrl,
                fileMime: newerLite.fileMime || prevFull.fileMime,
                fileName: newerLite.fileName || prevFull.fileName,
                sizeKb: newerLite.sizeKb || prevFull.sizeKb,
                hasCanvas: newerLite.hasCanvas || prevFull.hasCanvas
            };
        });
    }

    return {
        draftKey,
        exam: idbRec?.exam || lsRec?.exam || null,
        examQuestions: idbRec?.examQuestions || null,
        shuffledMap: lsRec?.shuffledMap || buildShuffledOrderMap(idbRec?.examQuestions),
        answersMap: mergedAnswers,
        examEndTimeMs: lsRec?.examEndTimeMs || idbRec?.examEndTimeMs || 0,
        tabSwitchCount: Math.max(Number(lsRec?.tabSwitchCount) || 0, Number(idbRec?.tabSwitchCount) || 0),
        status: lsRec?.status || idbRec?.status || 'IN_PROGRESS',
        pendingReason: lsRec?.pendingReason || idbRec?.pendingReason || null,
        sealedAt: lsRec?.sealedAt || idbRec?.sealedAt || null,
        updatedAt: Math.max(Number(lsRec?.updatedAt) || 0, Number(idbRec?.updatedAt) || 0)
    };
}

async function clearLocalDraft(exam) {
    if (!exam) return;
    const attemptNo = Number(exam.next_attempt) || 1;
    const draftKey = getDraftStorageKey(exam.id, attemptNo);
    try {
        localStorage.removeItem(draftKey);
        localStorage.removeItem(getLegacyV12Key(exam.id, attemptNo));
        localStorage.removeItem(getActiveSessionPointerKey());
    } catch (_) {}
    await idbDeleteDraft(draftKey);

    // Bersihkan draf awan jika jadual exam_drafts aktif
    if (cloudDraftTableAvailable && navigator.onLine && studentProfile?.ic_number) {
        try {
            await supabaseClient
                .from('exam_drafts')
                .delete()
                .eq('student_ic', studentProfile.ic_number)
                .eq('exam_id', exam.id)
                .eq('attempt_no', attemptNo);
        } catch (_) {}
    }
}

// Lapisan 2: Segerak Draf Awan Berkala ke Supabase (Pemulihan Silang-Peranti jika PC Makmal Rosak)
async function syncDraftToCloud(force = false) {
    if (!activeExam || !studentProfile?.ic_number) return;
    if (!cloudDraftTableAvailable || !navigator.onLine) return;
    if (!force && !cloudDraftDirty) return;
    if (cloudDraftSyncing) return;

    cloudDraftSyncing = true;
    const attemptNo = Number(activeExam.next_attempt) || 1;
    const realQs = examQuestions.filter((q) => (q.question_type || 'MCQ') !== 'ARAHAN');
    const answeredCount = realQs.filter(isQuestionAnswered).length;

    try {
        updateAutoSaveIndicator('syncing');
        const payload = {
            student_ic: studentProfile.ic_number,
            exam_id: activeExam.id,
            attempt_no: attemptNo,
            answers_data: {
                answersLite: buildLiteAnswersMap(answersMap),
                shuffledMap: buildShuffledOrderMap(examQuestions)
            },
            answered_count: answeredCount,
            tab_switches: tabSwitchCount,
            exam_end_time_ms: examEndTimeMs,
            updated_at: new Date().toISOString()
        };

        const { error } = await supabaseClient
            .from('exam_drafts')
            .upsert(payload, { onConflict: 'student_ic,exam_id,attempt_no' });

        if (error) {
            const em = String(error.message || '').toLowerCase();
            if (error.code === '42P01' || error.code === 'PGRST205' || em.includes('exam_drafts') || em.includes('does not exist')) {
                // Jadual pilihan exam_drafts belum dicipta; kekalkan Lapisan 1 tanpa ralat
                cloudDraftTableAvailable = false;
            }
        } else {
            cloudDraftDirty = false;
        }
    } catch (_) {
        // Abaikan ralat rangkaian sementara; akan dicuba semula secara automatik
    } finally {
        cloudDraftSyncing = false;
        if (pendingSubmissionState) updateAutoSaveIndicator('queued');
        else updateAutoSaveIndicator(navigator.onLine ? 'saved' : 'offline');
    }
}

async function fetchCloudDraftIfAny(examId, attempt) {
    if (!cloudDraftTableAvailable || !navigator.onLine || !studentProfile?.ic_number) return null;
    try {
        const { data, error } = await supabaseClient
            .from('exam_drafts')
            .select('*')
            .eq('student_ic', studentProfile.ic_number)
            .eq('exam_id', examId)
            .eq('attempt_no', Number(attempt) || 1)
            .maybeSingle();

        if (error) {
            const em = String(error.message || '').toLowerCase();
            if (error.code === '42P01' || error.code === 'PGRST205' || em.includes('exam_drafts')) {
                cloudDraftTableAvailable = false;
            }
            return null;
        }
        return data || null;
    } catch (_) {
        return null;
    }
}

function startCloudDraftSyncLoop() {
    if (cloudSyncInterval) clearInterval(cloudSyncInterval);
    cloudSyncInterval = setInterval(() => {
        if (examRunning && cloudDraftDirty && navigator.onLine) {
            syncDraftToCloud(false);
        }
    }, 15000);
}

function stopCloudDraftSyncLoop() {
    if (cloudSyncInterval) {
        clearInterval(cloudSyncInterval);
        cloudSyncInterval = null;
    }
}

// Pastikan draf disimpan serta-merta jika pelayar ditutup / refresh / komputer tidur
window.addEventListener('pagehide', () => {
    if (activeExam && (examRunning || pendingSubmissionState)) {
        saveLocalDraft({ immediate: true });
    }
});
window.addEventListener('beforeunload', () => {
    if (activeExam && (examRunning || pendingSubmissionState)) {
        saveLocalDraft({ immediate: true });
    }
});

// Pengesan status sambungan internet masa-nyata
window.addEventListener('offline', () => {
    if (activeExam) {
        saveLocalDraft({ immediate: true });
        updateAutoSaveIndicator('offline');
    }
});

window.addEventListener('online', async () => {
    if (pendingSubmissionState && activeExam && !isSubmitting) {
        updateAutoSaveIndicator('syncing');
        await submitFinalExam(pendingSubmissionState.reason || 'NORMAL');
    } else if (examRunning && activeExam) {
        updateAutoSaveIndicator('syncing');
        await syncDraftToCloud(true);
    }
});

// =========================================================================
// PAPARAN BARIS GILIR HANTAR LUAR TALIAN (JIKA INTERNET MATI SEMASA HANTAR)
// =========================================================================
function renderOfflineSubmitBanner(errMsg = '') {
    let box = document.getElementById('offline-submit-banner');
    if (!box) {
        box = document.createElement('div');
        box.id = 'offline-submit-banner';
        box.style.cssText = 'max-width:820px;margin:18px auto 0;padding:0 14px;';
        const submitBtnWrap = document.getElementById('btn-submit-exam')?.parentElement;
        if (submitBtnWrap && submitBtnWrap.parentElement) {
            submitBtnWrap.parentElement.insertBefore(box, submitBtnWrap);
        } else {
            viewExam.appendChild(box);
        }
    }

    const realQs = examQuestions.filter((q) => (q.question_type || 'MCQ') !== 'ARAHAN');
    const ansCount = realQs.filter(isQuestionAnswered).length;

    box.classList.remove('hidden');
    box.innerHTML = `
        <div style="background:#fffbdd;border:2px solid #d4a72c;border-radius:10px;padding:16px 18px;box-shadow:0 4px 14px rgba(0,0,0,0.2);">
            <div style="display:flex;align-items:center;gap:10px;margin-bottom:6px;">
                <span style="font-size:24px;">📡</span>
                <div>
                    <div style="font-weight:800;font-size:14.5px;color:#735c0f;">
                        Sambungan Internet Terputus — Jawapan Akhir Anda Telah Disimpan &amp; Dikunci Selamat!
                    </div>
                    <div style="font-size:12.5px;color:#735c0f;">
                        <strong>${ansCount} / ${realQs.length}</strong> jawapan telah disimpan di dalam memori peranti ini pada <strong>${formatTimeShort(pendingSubmissionState?.sealedAt || Date.now())}</strong>.
                    </div>
                </div>
            </div>
            <p style="font-size:12.5px;color:#5c4808;margin:8px 0 12px;">
                <strong>Jangan risau:</strong> Sistem sedang memantau talian dan akan <strong>menghantar kertas anda secara automatik</strong> sebaik sahaja Wi-Fi / internet kembali pulih. Anda juga boleh memuat turun fail sandaran jawapan di bawah sebagai bukti kecemasan kepada Pengajar.
                ${errMsg ? `<br><span style="font-size:11.5px;color:#9a6700;">Status teknikal: ${escapeHtml(errMsg)}</span>` : ''}
            </p>
            <div style="display:flex;flex-wrap:wrap;gap:8px;">
                <button type="button" id="btn-retry-offline-submit" class="btn btn-primary">🔄 Cuba Hantar Sekarang</button>
                <button type="button" id="btn-download-backup-json" class="btn btn-outline">💾 Muat Turun Fail Sandaran Jawapan (.json)</button>
            </div>
        </div>
    `;

    box.querySelector('#btn-retry-offline-submit')?.addEventListener('click', async () => {
        if (!isSubmitting && activeExam) {
            await submitFinalExam(pendingSubmissionState?.reason || 'NORMAL');
        }
    });

    box.querySelector('#btn-download-backup-json')?.addEventListener('click', () => {
        activateCameraGrace();
        const backupObj = {
            exported_at: new Date().toISOString(),
            student_name: studentProfile?.full_name || '',
            student_ic: studentProfile?.ic_number || '',
            exam_id: activeExam?.id || '',
            paper_code: activeExam?.paper_code || '',
            exam_title: activeExam?.title || '',
            attempt: activeExam?.next_attempt || 1,
            reason: pendingSubmissionState?.reason || 'NORMAL',
            tab_switches: tabSwitchCount,
            answers: answersMap
        };
        const blob = new Blob([JSON.stringify(backupObj, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Sandaran_Jawapan_${(studentProfile?.ic_number || 'Pelajar')}_${(activeExam?.paper_code || 'Kertas').replace(/[^a-zA-Z0-9]/g, '_')}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 3000);
    });
}

function hideOfflineSubmitBanner() {
    document.getElementById('offline-submit-banner')?.classList.add('hidden');
}

function setExamInputsLocked(locked) {
    const container = document.getElementById('digital-questions-container');
    if (!container) return;
    container.style.pointerEvents = locked ? 'none' : '';
    container.style.opacity = locked ? '0.88' : '1';
}

function startOfflineSubmitAutoRetry() {
    if (offlineRetryInterval) clearInterval(offlineRetryInterval);
    offlineRetryInterval = setInterval(async () => {
        if (!pendingSubmissionState || !activeExam || isSubmitting) return;
        if (navigator.onLine) {
            await submitFinalExam(pendingSubmissionState.reason || 'NORMAL');
        }
    }, 6000);
}

function stopOfflineSubmitAutoRetry() {
    if (offlineRetryInterval) {
        clearInterval(offlineRetryInterval);
        offlineRetryInterval = null;
    }
}

// Semak & pulihkan sesi penilaian aktif atau penghantaran tertangguh selepas refresh / gangguan elektrik / offline
async function tryAutoResumeActiveSessionIfAny() {
    if (!studentProfile?.ic_number) return false;
    let ptr = null;
    try {
        const rawPtr = localStorage.getItem(getActiveSessionPointerKey(studentProfile.ic_number));
        if (rawPtr) ptr = JSON.parse(rawPtr);
    } catch (_) {}
    if (!ptr?.examId) return false;

    // Jika dalam talian, semak dahulu sama ada kertas ini sebenarnya sudah berjaya dihantar
    if (navigator.onLine) {
        try {
            const { data: subCheck } = await supabaseClient
                .from('submissions')
                .select('id, attempt_number, allow_repeat')
                .eq('exam_id', ptr.examId)
                .eq('student_ic', studentProfile.ic_number)
                .order('attempt_number', { ascending: false })
                .limit(1)
                .maybeSingle();
            if (subCheck && !subCheck.allow_repeat && Number(subCheck.attempt_number || 1) >= Number(ptr.attempt || 1)) {
                await clearLocalDraft({ id: ptr.examId, next_attempt: ptr.attempt });
                return false;
            }
        } catch (_) {}
    }

    const saved = await loadCombinedLocalDraft(ptr.examId, ptr.attempt);
    if (!saved || !saved.exam) return false;

    // Jika examQuestions penuh tiada dalam IndexedDB (cth pelayar padam IDB tetapi localStorage masih ada) & online, cuba muat semula
    let questionsToUse = saved.examQuestions;
    if ((!Array.isArray(questionsToUse) || !questionsToUse.length) && navigator.onLine) {
        try {
            const { data: qRows } = await supabaseClient
                .from('exam_questions')
                .select('*')
                .eq('exam_id', ptr.examId)
                .order('question_no', { ascending: true });
            if (Array.isArray(qRows) && qRows.length) {
                questionsToUse = applyShuffledOrderMap(qRows, saved.shuffledMap);
            }
        } catch (_) {}
    }
    if (!Array.isArray(questionsToUse) || !questionsToUse.length) return false;

    activeExam = saved.exam;
    if (navigator.onLine && activeExam?.id) {
        try {
            let latestRes = await supabaseClient
                .from('exams')
                .select('sub_modules, paper_meta, cover_template, assessment_type')
                .eq('id', activeExam.id)
                .maybeSingle();
            if (latestRes.error) {
                latestRes = await supabaseClient
                    .from('exams')
                    .select('sub_modules, cover_template')
                    .eq('id', activeExam.id)
                    .maybeSingle();
            }
            if (latestRes.data) activeExam = { ...activeExam, ...latestRes.data };
        } catch (_) {}
    }
    viewExam?.classList.toggle('anti-copy', isExamAntiCheatActive(activeExam));
    examQuestions = questionsToUse;
    answersMap = saved.answersMap || {};
    tabSwitchCount = Number(saved.tabSwitchCount) || 0;
    examEndTimeMs = saved.examEndTimeMs || (Date.now() + ((Number(activeExam.duration_minutes) || 30) * 60 * 1000));
    lastWarnTime = Date.now();

    document.getElementById('active-exam-title').textContent =
        `${activeExam.paper_code ? `[${activeExam.paper_code}] ` : ''}${activeExam.title}`;

    updateWarnBadgeUI();
    renderDigitalQuestions();
    showMainView(viewExam);

    if (saved.status === 'PENDING_FINAL_SUBMIT') {
        pendingSubmissionState = {
            reason: saved.pendingReason || 'NORMAL',
            sealedAt: saved.sealedAt || saved.updatedAt || Date.now()
        };
        examRunning = false;
        setExamInputsLocked(true);
        updateAutoSaveIndicator('queued');
        renderOfflineSubmitBanner();
        startOfflineSubmitAutoRetry();
        if (navigator.onLine) {
            setTimeout(() => submitFinalExam(pendingSubmissionState.reason), 600);
        }
        return true;
    }

    pendingSubmissionState = null;
    setExamInputsLocked(false);
    hideOfflineSubmitBanner();
    examRunning = true;
    updateAutoSaveIndicator(navigator.onLine ? 'saved' : 'offline');
    bindAntiCheatEvents();
    startCountdownTimer();
    startCloudDraftSyncLoop();
    return true;
}

function applyShuffledOrderMap(rawQuestions, shuffledMap, keepOriginalOrder = false) {
    return [...rawQuestions]
        .sort((a, b) => (a.question_no || 1) - (b.question_no || 1))
        .map((q) => {
            if ((q.question_type || 'MCQ') !== 'MCQ') return q;
            const baseOpts = [
                { orig: 'A', text: q.option_a },
                { orig: 'B', text: q.option_b },
                { orig: 'C', text: q.option_c },
                { orig: 'D', text: q.option_d }
            ];
            if (keepOriginalOrder) return { ...q, shuffledOptions: baseOpts };
            const savedOrder = shuffledMap?.[q.id];
            if (Array.isArray(savedOrder) && savedOrder.length === 4) {
                const ordered = savedOrder
                    .map((origLet) => baseOpts.find((o) => o.orig === origLet))
                    .filter(Boolean);
                if (ordered.length === 4) return { ...q, shuffledOptions: ordered };
            }
            return { ...q, shuffledOptions: shuffleArray(baseOpts) };
        });
}

// =========================================================================
// INIT & PORTAL PELAJAR
// =========================================================================
async function initStudent() {
    const { data: { session } } = await supabaseClient.auth.getSession();
    if (!session) { window.location.replace('index.html'); return; }

    const cachedProfileKey = `sas_v13_student_profile_${session.user.id}`;
    let student = null;

    if (navigator.onLine) {
        try {
            const { data: profile } = await supabaseClient
                .from('profiles').select('role, roles, assigned_subjects').eq('id', session.user.id).maybeSingle();
            const stAuth = window.SAS_PAPER_TEMPLATES?.unpackProfileRoles ? window.SAS_PAPER_TEMPLATES.unpackProfileRoles(profile || {}) : null;
            if (profile && (stAuth ? stAuth.isStaff : ['lecturer', 'pvs', 'admin'].includes(profile.role))) {
                window.location.replace('lecturer.html');
                return;
            }

            const { data: stRow, error } = await supabaseClient
                .from('students_master')
                .select('*')
                .eq('user_id', session.user.id)
                .maybeSingle();

            if (!error && stRow) {
                student = stRow;
                try { localStorage.setItem(cachedProfileKey, JSON.stringify(stRow)); } catch (_) {}
            }
        } catch (_) {}
    }

    // Sandaran luar talian: jika pelajar ter-refresh halaman ketika Wi-Fi terputus, guna profil cache supaya sesi tak terkeluar!
    if (!student) {
        try {
            const cachedRaw = localStorage.getItem(cachedProfileKey);
            if (cachedRaw) student = JSON.parse(cachedRaw);
        } catch (_) {}
    }

    if (!student) {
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

    // Semak dahulu jika ada kertas penilaian yang sedang berjalan / tertangguh hantar akibat gangguan internet/refresh
    const resumed = await tryAutoResumeActiveSessionIfAny();

    if ((student.status || 'Aktif') !== 'Aktif') {
        document.getElementById('exam-list-container').innerHTML =
            `<div class="exam-row" style="color:#cf222e;">Akses penilaian ditutup kerana status latihan anda ialah "${escapeHtml(student.status)}".</div>`;
    } else if (navigator.onLine) {
        await loadAvailableExams();
    } else if (!resumed) {
        document.getElementById('exam-list-container').innerHTML =
            '<div class="exam-row" style="color:#9a6700;">🟠 Tiada sambungan internet buat masa ini. Sila sambung semula ke rangkaian untuk memuatkan senarai penilaian baharu.</div>';
    }

    if (navigator.onLine) {
        await refreshPortfolioInboxBadge();
    }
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

function isJpkKerjaExam(examObj = activeExam) {
    return window.SAS_PAPER_TEMPLATES?.getJpkPaperType?.(examObj) === 'KERJA';
}

function isExamAntiCheatActive(examObj = activeExam) {
    return Boolean(window.SAS_PAPER_TEMPLATES?.isAntiCheatEnabled?.(examObj));
}

function isGdriveRequiredForKerja(examObj = activeExam) {
    if (!isJpkKerjaExam(examObj)) return false;
    const pm = window.SAS_PAPER_TEMPLATES?.extractJpkMeta?.(examObj) || {};
    if (String(pm.gdrive_mode || '').toUpperCase() === 'REQUIRED') return true;
    if (String(pm.gdrive_mode || '').toUpperCase() === 'OPTIONAL') return false;
    const qTxt = String(pm.work_question || '').trim().toUpperCase();
    return Boolean(qTxt && qTxt !== 'TIADA' && qTxt !== '-');
}

function getKerjaPrimaryQuestion() {
    return examQuestions.find((q) => (q.question_type || 'MCQ') !== 'ARAHAN') || examQuestions[0] || null;
}

function getSavedKerjaState() {
    const TPL = window.SAS_PAPER_TEMPLATES;
    const extracted = TPL?.extractKerjaReportFromAnswers ? TPL.extractKerjaReportFromAnswers(answersMap) : null;
    const pq = getKerjaPrimaryQuestion();
    const raw = (pq && answersMap[pq.id]) ? answersMap[pq.id] : {};
    const gdriveUrl = String(raw.gdriveUrl ?? extracted?.gdriveUrl ?? '').trim();
    const studentNote = String(raw.studentNote ?? extracted?.studentNote ?? '').trim();
    const traineeAck = Boolean(raw.traineeAck ?? extracted?.traineeAck);
    const parsedDrive = TPL?.parseGoogleDriveUrl ? TPL.parseGoogleDriveUrl(gdriveUrl) : { isValidUrl: Boolean(gdriveUrl) };
    return { gdriveUrl, studentNote, traineeAck, parsedDrive };
}

function saveKerjaStateToAnswers({ gdriveUrl, studentNote, traineeAck }, immediate = false) {
    const pq = getKerjaPrimaryQuestion();
    if (!pq) return;
    const TPL = window.SAS_PAPER_TEMPLATES;
    const parsed = TPL?.parseGoogleDriveUrl ? TPL.parseGoogleDriveUrl(gdriveUrl) : { openUrl: gdriveUrl, isValidUrl: Boolean(gdriveUrl) };
    const cleanUrl = parsed.isValidUrl ? parsed.openUrl : String(gdriveUrl || '').trim();
    const payloadJson = JSON.stringify({
        _kerja_report: true,
        gdrive_url: cleanUrl,
        student_note: String(studentNote || '').trim(),
        trainee_ack: Boolean(traineeAck),
        ack_at: new Date().toISOString()
    });
    answersMap[pq.id] = {
        gdriveUrl: String(gdriveUrl || '').trim(),
        studentNote: String(studentNote || '').trim(),
        traineeAck: Boolean(traineeAck),
        uploadedUrl: cleanUrl,
        answer_text: payloadJson
    };
    saveLocalDraft({ immediate });
    updateAnswerProgress();
}

function checkKerjaReadyToSubmit() {
    const st = getSavedKerjaState();
    const reqLink = isGdriveRequiredForKerja(activeExam);
    if (reqLink && !st.parsedDrive.isValidUrl) {
        return { ok: false, reason: 'Sila tampal pautan (link) Laporan Google Drive yang sah sebelum menghantar.' };
    }
    if (!reqLink && st.gdriveUrl.length > 0 && !st.parsedDrive.isValidUrl) {
        return { ok: false, reason: 'Format pautan Google Drive tidak sah. Sila tampal URL penuh (bermula dengan https://...) atau kosongkan ruangan pautan jika tiada laporan.' };
    }
    if (!st.traineeAck) {
        return { ok: false, reason: 'Sila tandakan kotak Pengakuan & Pengesahan Pelatih sebelum menghantar kepada Pegawai Penilai (PP).' };
    }
    return { ok: true, reason: '' };
}

async function loadAvailableExams() {
    const container = document.getElementById('exam-list-container');
    const { data: viewExams, error } = await supabaseClient
        .from('student_exams_view')
        .select('*')
        .order('created_at', { ascending: false });

    if (error) {
        container.innerHTML = '<div class="exam-row">Gagal memuatkan senarai penilaian.</div>';
        return;
    }

    const exams = Array.isArray(viewExams) ? [...viewExams] : [];

    // Pelengkap Automatik Kertas Gabungan Program (Subjek Umum / Core Abilities):
    // Memastikan pelajar dari semua program yang ditandakan dalam target_group_ids dapat melihat kertas gabungan yang dibuka
    if (studentProfile?.group_id) {
        try {
            const TPL = window.SAS_PAPER_TEMPLATES;
            const seenIds = new Set(exams.map((x) => x.id));
            const { data: activeCombined } = await supabaseClient
                .from('exams')
                .select('*')
                .eq('is_active', true)
                .ilike('sub_modules', `%${studentProfile.group_id}%`)
                .order('created_at', { ascending: false });

            const extraExams = (activeCombined || []).filter((ex) =>
                !seenIds.has(ex.id) &&
                (TPL?.isExamTargetedAtGroup ? TPL.isExamTargetedAtGroup(ex, studentProfile.group_id) : true)
            );

            if (extraExams.length > 0) {
                const { data: mySubs } = await supabaseClient
                    .from('submissions')
                    .select('exam_id, attempt_number, allow_repeat')
                    .eq('student_ic', studentProfile.ic_number)
                    .in('exam_id', extraExams.map((e) => e.id))
                    .order('attempt_number', { ascending: false });

                extraExams.forEach((ex) => {
                    const latestSub = (mySubs || []).find((s) => s.exam_id === ex.id);
                    const alreadySubmitted = latestSub ? !latestSub.allow_repeat : false;
                    const nextAttempt = latestSub ? (latestSub.allow_repeat ? (Number(latestSub.attempt_number) || 1) + 1 : (Number(latestSub.attempt_number) || 1)) : 1;
                    exams.push({
                        ...ex,
                        requires_pin: Boolean(ex.session_pin && String(ex.session_pin).trim().length > 0),
                        already_submitted: alreadySubmitted,
                        next_attempt: nextAttempt
                    });
                });
            }
        } catch (_) {}
    }

    container.innerHTML = '';
    if (!exams || !exams.length) {
        container.innerHTML = '<div class="exam-row" style="color:var(--gh-muted);">Tiada kertas penilaian dibuka buat masa ini bagi kumpulan dan semester anda.</div>';
        return;
    }

    for (const ex of exams) {
        const row = document.createElement('div');
        row.className = 'exam-row';

        const nextAtt = Number(ex.next_attempt) || 1;
        const repBadgeHtml = (!ex.already_submitted && nextAtt > 1)
            ? `<span class="repeat-badge">Ulangan ${nextAtt - 1}</span>`
            : '';

        let savedDraft = null;
        if (!ex.already_submitted) {
            savedDraft = await loadCombinedLocalDraft(ex.id, nextAtt);
        }
        const savedAnsCount = savedDraft?.answersMap ? Object.keys(savedDraft.answersMap).length : 0;
        const draftBadgeHtml = (!ex.already_submitted && savedAnsCount > 0)
            ? `<span class="status-done" style="background:#ddf4ff;color:#0969da;border-color:#80ccff;">💾 Draf Tersimpan (${savedAnsCount} jawapan)</span>`
            : '';

        const left = document.createElement('div');
        const subj = ex.subject_code ? `${ex.subject_code} ${ex.subject_name || ''}`.trim() : ex.course_name;
        left.innerHTML = `
            <div class="exam-title">
                <span>${ex.paper_code ? `[${escapeHtml(ex.paper_code)}] ` : ''}${escapeHtml(ex.title)}</span>
                ${repBadgeHtml}
                ${draftBadgeHtml}
            </div>
            <div class="exam-meta">
                ${escapeHtml(ex.semester || 'Sem 1')} • ${escapeHtml(subj)} • ${isJpkKerjaExam(ex) ? `${ex.total_questions || 0} Penunjuk Semakan PP (Amali & Laporan)` : `${ex.total_questions || 0} Soalan (${ex.total_marks || ex.total_questions || 0} Markah) • Tempoh: ${escapeHtml(window.SAS_PAPER_TEMPLATES?.formatExamDurationLabel ? window.SAS_PAPER_TEMPLATES.formatExamDurationLabel(ex, { defaultMinutes: 30, uppercase: false }) : ((ex.duration_minutes || 30) + ' Minit'))}`}
            </div>
        `;

        const right = document.createElement('div');
        if (ex.already_submitted) {
            right.innerHTML = '<span class="status-done">✓ Telah Dihantar</span>';
        } else {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'btn btn-primary';
            if (savedDraft && Array.isArray(savedDraft.examQuestions) && savedDraft.examQuestions.length) {
                btn.textContent = '🔄 Sambung Menjawab';
                btn.addEventListener('click', async () => {
                    localStorage.setItem(getActiveSessionPointerKey(), JSON.stringify({
                        draftKey: savedDraft.draftKey,
                        examId: ex.id,
                        attempt: nextAtt,
                        status: savedDraft.status || 'IN_PROGRESS',
                        updatedAt: Date.now()
                    }));
                    await tryAutoResumeActiveSessionIfAny();
                });
            } else {
                btn.textContent = isJpkKerjaExam(ex) ? (nextAtt > 1 ? `Hantar Semula Amali ${nextAtt - 1}` : '📋 Buka Kertas Kerja & Hantar Laporan') : (nextAtt > 1 ? `Jawab Ulangan ${nextAtt - 1}` : 'Masuk Dewan & Jawab');
                btn.addEventListener('click', () => promptPinAndStart(ex));
            }
            right.appendChild(btn);
        }

        row.append(left, right);
        container.appendChild(row);
    }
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

    let fullExamMeta = { ...pendingPinExam };
    try {
        let metaRes = await supabaseClient
            .from('exams')
            .select('paper_code, title, level, subject_code, subject_name, module_title, sub_modules, duration_minutes, semester, cover_template, template_id, assessment_type, paper_meta, total_marks')
            .eq('id', pendingPinExam.id)
            .maybeSingle();
        if (metaRes.error) {
            metaRes = await supabaseClient
                .from('exams')
                .select('paper_code, title, level, subject_code, subject_name, module_title, sub_modules, duration_minutes, semester, cover_template, total_marks')
                .eq('id', pendingPinExam.id)
                .maybeSingle();
        }
        if (metaRes.data) fullExamMeta = { ...fullExamMeta, ...metaRes.data };
    } catch (_) {}

    pendingPinExam = null;
    document.getElementById('pin-modal').classList.add('hidden');
    await launchDigitalExamSession(fullExamMeta, data.questions || []);
});

// Pagination Padat: Muatkan 5 soalan Isian Tempat Kosong bersama kotak SECTION C dalam 1 muka surat tanpa gap besar
function paginateQuestionsForStudentPaper(questions, examObj = null) {
    const TPL = window.SAS_PAPER_TEMPLATES;
    const isJpk = Boolean(TPL?.isJpkCoreAbilities?.(examObj));
    const filtered = (questions || []).filter((q) => !(TPL?.shouldSkipJpkAutoSection?.(q, examObj)));

    const pages = [];
    let current = [];
    // Muka surat 2 JPK mempunyai blok ARAHAN + SOALAN di bahagian atas
    let weight = isJpk ? 1.05 : 0;

    filtered.forEach((q) => {
        const qType = q.question_type || 'MCQ';
        const hasRealInCurrent = current.some((x) => (x.question_type || 'MCQ') !== 'ARAHAN');

        if (qType === 'ARAHAN' && hasRealInCurrent && !isJpk) {
            pages.push(current);
            current = [];
            weight = 0;
        }

        const inlineImgBonus = ((String(q.question_text || '').match(/\[IMG/gi) || []).length * 0.18) + (/\[KOTAK\]/i.test(q.question_text || '') ? 0.35 : 0);
        const extraLines = Math.max(0, String(q.question_text || '').split(/\r?\n/).length - 2) * 0.14 + inlineImgBonus;
        const w = (qType === 'ARAHAN' ? 0.85
            : (qType === 'MATCHING' ? 4.4
            : (qType === 'MCQ' ? (q.image_url ? 1.85 : 1.05)
            : (qType === 'STRUKTUR_TEKS' ? (q.image_url ? 1.65 : 0.95) : 2.8)))) + extraLines;

        const maxW = isJpk ? 5.45 : 5.6;
        if (weight + w > maxW && hasRealInCurrent) {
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
    pendingSubmissionState = null;
    stopOfflineSubmitAutoRetry();
    hideOfflineSubmitBanner();
    setExamInputsLocked(false);

    viewExam?.classList.toggle('anti-copy', isExamAntiCheatActive(exam));
    if (isExamAntiCheatActive(exam)) {
        try { if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen(); } catch (_) {}
    }

    const durMs = (Number(exam.duration_minutes) || 30) * 60 * 1000;
    examEndTimeMs = Date.now() + durMs;

    // 1. Cuba pulihkan draf daripada peranti tempatan (IndexedDB + LocalStorage)
    let savedLocal = await loadCombinedLocalDraft(exam.id, exam.next_attempt);
    let savedShuffledMap = savedLocal?.shuffledMap || null;

    if (savedLocal) {
        if (savedLocal.answersMap) answersMap = savedLocal.answersMap;
        if (savedLocal.examEndTimeMs && savedLocal.examEndTimeMs > Date.now()) examEndTimeMs = savedLocal.examEndTimeMs;
        if (savedLocal.tabSwitchCount) tabSwitchCount = savedLocal.tabSwitchCount;
    } else {
        // 2. Jika tiada draf pada peranti ini (cth: pelajar tukar PC kerana PC asal rosak), semak draf awan Supabase
        const cloudDraft = await fetchCloudDraftIfAny(exam.id, exam.next_attempt);
        if (cloudDraft) {
            if (cloudDraft.answers_data?.answersLite) answersMap = cloudDraft.answers_data.answersLite;
            if (cloudDraft.answers_data?.shuffledMap) savedShuffledMap = cloudDraft.answers_data.shuffledMap;
            if (cloudDraft.exam_end_time_ms && Number(cloudDraft.exam_end_time_ms) > Date.now()) {
                examEndTimeMs = Number(cloudDraft.exam_end_time_ms);
            }
            if (cloudDraft.tab_switches) tabSwitchCount = Number(cloudDraft.tab_switches) || 0;
        }
    }

    if (Array.isArray(savedLocal?.examQuestions) && savedLocal.examQuestions.length === rawQuestions.length) {
        examQuestions = savedLocal.examQuestions;
    } else {
        const isJpkStd = Boolean(window.SAS_PAPER_TEMPLATES?.isJpkCoreAbilities?.(exam));
        examQuestions = applyShuffledOrderMap(rawQuestions, savedShuffledMap, isJpkStd);
    }

    document.getElementById('active-exam-title').textContent =
        `${exam.paper_code ? `[${exam.paper_code}] ` : ''}${exam.title}`;

    lastWarnTime = Date.now();
    updateWarnBadgeUI();
    renderDigitalQuestions();
    examRunning = true;
    saveLocalDraft({ immediate: true });
    startCloudDraftSyncLoop();
    bindAntiCheatEvents();
    startCountdownTimer();
    showMainView(viewExam);
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderKerjaStudentSheets(container, TPL) {
    const checklistPages = TPL.paginateKerjaIndicators(examQuestions, activeExam);
    const totalPaperPages = 2 + checklistPages.length; // Muka 1 (Kulit) + Muka 2 (Arahan/TEM/Langkah) + Muka 3+ (Senarai Semak PP)
    const reqLink = isGdriveRequiredForKerja(activeExam);
    const savedSt = getSavedKerjaState();

    // 1. MUKA SURAT 1: MUKA DEPAN KERTAS KERJA JPK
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

    // 2. MUKA SURAT 2: ARAHAN, TEM, LANGKAH KERJA, SOALAN + KOTAK MUAT NAIK PAUTAN GOOGLE DRIVE PELAJAR
    const uploadSlotHtml = `
        <div id="kerja-student-action-card" class="no-print" style="margin-top:22px;background:#f0f8ff;border:2px solid #0969da;border-radius:10px;padding:16px;color:#1f2328;">
            <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
                <strong style="font-size:14px;color:#0a3069;">📤 Muat Naik Laporan Amali (Google Drive) &amp; Pengakuan Pelatih</strong>
                <span style="font-size:11.5px;font-weight:700;padding:2px 9px;border-radius:999px;background:${reqLink ? '#fff8c5;color:#9a6700;border:1px solid #d4a72c;' : '#dafbe1;color:#1a7f37;border:1px solid #82e596;'}">
                    ${reqLink ? '⚡ Pautan Laporan: WAJIB' : '✓ Pautan Laporan: Pilihan (Jika Berkaitan)'}
                </span>
            </div>
            <div style="font-size:12px;color:#475569;margin-bottom:12px;line-height:1.45;">
                Sekiranya amali/soalan di atas memerlukan laporan, muat naik fail laporan anda ke <strong>Google Drive</strong>, tetapkan akses kongsi (<em>Share</em>) kepada <strong>"Anyone with the link" (Sesiapa sahaja yang mempunyai pautan)</strong>, dan tampal pautannya di bawah supaya terus terbuka pada skrin Pegawai Penilai (PP).
            </div>

            <div style="margin-bottom:10px;">
                <label for="inp-kerja-gdrive" style="display:block;font-size:12.5px;font-weight:700;margin-bottom:4px;color:#0f172a;">
                    🔗 Pautan Laporan Google Drive ${reqLink ? '<span style="color:#cf222e;">*</span>' : '(Pilihan)'}
                </label>
                <div style="display:flex;flex-wrap:wrap;gap:8px;">
                    <input type="url" id="inp-kerja-gdrive" class="allow-input" value="${escapeHtml(savedSt.gdriveUrl)}"
                        placeholder="https://drive.google.com/file/d/.../view?usp=sharing"
                        style="flex:1;min-width:240px;padding:8px 12px;border:1.5px solid #93c5fd;border-radius:6px;font-size:13px;background:#fff;color:#0f172a;">
                    <button type="button" id="btn-test-kerja-gdrive" class="btn btn-sm btn-outline" style="background:#fff;">👁️ Uji Pratonton Laporan</button>
                </div>
                <div id="kerja-gdrive-status" style="font-size:11.5px;font-weight:600;margin-top:5px;"></div>
            </div>

            <div id="kerja-gdrive-preview-wrap" class="hidden" style="margin-bottom:12px;border:1px solid #93c5fd;border-radius:8px;overflow:hidden;background:#fff;">
                <div style="background:#dbeafe;padding:6px 12px;display:flex;justify-content:space-between;align-items:center;font-size:12px;font-weight:700;color:#1e3a8a;">
                    <span>📄 Pratonton Langsung Laporan (Paparan yang akan dilihat oleh PP)</span>
                    <div style="display:flex;gap:8px;align-items:center;">
                        <a id="kerja-gdrive-ext-link" href="#" target="_blank" rel="noopener" style="color:#0969da;text-decoration:underline;">Buka Tab Baharu ↗</a>
                        <button type="button" id="btn-close-kerja-preview" style="background:none;border:none;font-weight:800;cursor:pointer;color:#1e3a8a;">✕</button>
                    </div>
                </div>
                <iframe id="kerja-gdrive-iframe" src="about:blank" style="width:100%;height:360px;border:none;display:block;background:#f8fafc;" allow="autoplay"></iframe>
            </div>

            <div style="margin-bottom:12px;">
                <label for="inp-kerja-note" style="display:block;font-size:12px;font-weight:700;margin-bottom:4px;color:#0f172a;">
                    📝 Catatan Ringkas / Tajuk Amali NOSS Yang Dijalankan (Pilihan)
                </label>
                <input type="text" id="inp-kerja-note" class="allow-input" value="${escapeHtml(savedSt.studentNote)}"
                    placeholder="Contoh: Amali Bengkel M01 / Laporan Tugasan Komunikasi..."
                    style="width:100%;box-sizing:border-box;padding:7px 11px;border:1px solid #cbd5e1;border-radius:6px;font-size:12.5px;background:#fff;">
            </div>

            <label style="display:flex;align-items:flex-start;gap:9px;padding:10px 12px;background:#fff;border:1.5px solid #86efac;border-radius:8px;cursor:pointer;font-size:12.5px;font-weight:600;color:#14532d;">
                <input type="checkbox" id="cb-kerja-ack" ${savedSt.traineeAck ? 'checked' : ''} style="margin-top:3px;transform:scale(1.2);cursor:pointer;">
                <span>Saya mengesahkan telah menjalani amali yang berkaitan dan menyerahkan Kertas Kerja ini ${reqLink ? 'bersama pautan laporan Google Drive ' : ''}untuk penilaian &amp; pengesahan Pegawai Penilai (PP).</span>
            </label>

            <div id="kerja-err-msg" class="hidden" style="margin-top:10px;padding:8px 12px;background:#ffebe9;border:1px solid #ff8182;border-radius:6px;color:#cf222e;font-size:12px;font-weight:700;"></div>
        </div>
    `;

    const page2Sheet = document.createElement('div');
    page2Sheet.className = 'ilkbs-a4-sheet';
    page2Sheet.innerHTML = TPL.renderJpkKerjaPage2Html({
        exam: activeExam,
        pageNo: 2,
        totalPages: totalPaperPages,
        extraSlotHtml: uploadSlotHtml
    });
    container.appendChild(page2Sheet);

    // 3. MUKA SURAT 3+: SENARAI SEMAK PENUNJUK KEBOLEHAN TERAS (UNTUK DITANDA OLEH PP)
    const checklistSheetEls = [];
    let runningGroup = '';
    checklistPages.forEach((entries, cIdx) => {
        const pageNo = 3 + cIdx;
        const isLast = (cIdx === checklistPages.length - 1);
        const cSheet = document.createElement('div');
        cSheet.className = 'ilkbs-a4-sheet';
        cSheet.innerHTML = TPL.renderJpkKerjaChecklistSheetHtml({
            exam: activeExam,
            student: studentProfile,
            entries,
            prevGroupLabel: runningGroup,
            pageNo,
            totalPages: totalPaperPages,
            isLastPage: isLast,
            interactivePs: false,
            studentReadOnlyHint: cIdx === 0,
            traineeSigned: savedSt.traineeAck
        });
        if (entries.length) runningGroup = entries[entries.length - 1].groupLabel || runningGroup;
        container.appendChild(cSheet);
        checklistSheetEls.push({ el: cSheet, entries, pageNo, isLast });
    });

    // Bind events untuk input Google Drive, Pratonton & Pengakuan Pelatih
    const urlInp = page2Sheet.querySelector('#inp-kerja-gdrive');
    const noteInp = page2Sheet.querySelector('#inp-kerja-note');
    const ackCb = page2Sheet.querySelector('#cb-kerja-ack');
    const statusDiv = page2Sheet.querySelector('#kerja-gdrive-status');
    const errDiv = page2Sheet.querySelector('#kerja-err-msg');
    const prevWrap = page2Sheet.querySelector('#kerja-gdrive-preview-wrap');
    const prevIframe = page2Sheet.querySelector('#kerja-gdrive-iframe');
    const extLink = page2Sheet.querySelector('#kerja-gdrive-ext-link');
    const actionCard = page2Sheet.querySelector('#kerja-student-action-card');

    const refreshUrlBadge = () => {
        const raw = urlInp.value.trim();
        if (!raw) {
            statusDiv.textContent = '';
            return;
        }
        const parsed = TPL.parseGoogleDriveUrl(raw);
        if (!parsed.isValidUrl) {
            statusDiv.style.color = '#cf222e';
            statusDiv.textContent = '⚠️ Sila tampal URL penuh yang bermula dengan https://drive.google.com/... atau https://docs.google.com/...';
        } else if (parsed.isGoogleDrive) {
            statusDiv.style.color = '#1a7f37';
            statusDiv.textContent = `✓ Pautan sah dikesan: ${parsed.label} — Sedia untuk dibuka terus pada skrin PP.`;
        } else {
            statusDiv.style.color = '#0969da';
            statusDiv.textContent = `✓ Pautan luar sah dikesan — Sedia untuk dibuka pada skrin PP.`;
        }
    };

    const syncAll = (immediate = false) => {
        errDiv.classList.add('hidden');
        actionCard.style.borderColor = '#0969da';
        refreshUrlBadge();
        saveKerjaStateToAnswers({
            gdriveUrl: urlInp.value,
            studentNote: noteInp.value,
            traineeAck: ackCb.checked
        }, immediate);

        // Kemas kini pratonton tandatangan pelatih pada Muka Surat 3 secara langsung
        const lastChk = checklistSheetEls[checklistSheetEls.length - 1];
        if (lastChk) {
            let prevG = '';
            if (checklistSheetEls.length > 1) {
                const prevEntries = checklistSheetEls[checklistSheetEls.length - 2].entries;
                if (prevEntries.length) prevG = prevEntries[prevEntries.length - 1].groupLabel || '';
            }
            lastChk.el.innerHTML = TPL.renderJpkKerjaChecklistSheetHtml({
                exam: activeExam,
                student: studentProfile,
                entries: lastChk.entries,
                prevGroupLabel: prevG,
                pageNo: lastChk.pageNo,
                totalPages: totalPaperPages,
                isLastPage: true,
                interactivePs: false,
                studentReadOnlyHint: checklistSheetEls.length === 1,
                traineeSigned: ackCb.checked
            });
        }
    };

    refreshUrlBadge();
    urlInp.addEventListener('input', () => syncAll(false));
    urlInp.addEventListener('blur', () => syncAll(true));
    noteInp.addEventListener('input', () => syncAll(false));
    ackCb.addEventListener('change', () => syncAll(true));

    page2Sheet.querySelector('#btn-test-kerja-gdrive').addEventListener('click', () => {
        const parsed = TPL.parseGoogleDriveUrl(urlInp.value);
        if (!parsed.isValidUrl) {
            window.alert('Sila tampal pautan Google Drive yang sah terlebih dahulu.');
            urlInp.focus();
            return;
        }
        extLink.href = parsed.openUrl;
        prevIframe.src = parsed.embedUrl;
        prevWrap.classList.remove('hidden');
    });

    page2Sheet.querySelector('#btn-close-kerja-preview').addEventListener('click', () => {
        prevIframe.src = 'about:blank';
        prevWrap.classList.add('hidden');
    });
}

function renderDigitalQuestions() {
    const TPL = window.SAS_PAPER_TEMPLATES;
    TPL.injectPaperStyles();

    const container = document.getElementById('digital-questions-container');
    container.innerHTML = '';
    const displayLetters = ['A', 'B', 'C', 'D'];

    const submitBtnEl = document.getElementById('btn-submit-exam');
    const timerBadgeEl = document.getElementById('exam-timer');
    if (isJpkKerjaExam(activeExam)) {
        if (submitBtnEl) submitBtnEl.textContent = '📤 Hantar Pengakuan Amali & Laporan kepada PP ✓';
        if (timerBadgeEl) timerBadgeEl.classList.add('hidden');
        renderKerjaStudentSheets(container, TPL);
        updateAnswerProgress();
        return;
    } else {
        if (submitBtnEl) submitBtnEl.textContent = 'Hantar Kertas Jawapan Akhir ✓';
        if (timerBadgeEl) timerBadgeEl.classList.remove('hidden');
    }

    const isJpkPaper = Boolean(TPL.isJpkCoreAbilities?.(activeExam));
    const questionSheets = paginateQuestionsForStudentPaper(examQuestions, activeExam);
    const hasBack = typeof TPL.hasBackCover === 'function' ? TPL.hasBackCover(activeExam) : true;
    const totalPaperPages = 1 + questionSheets.length + (hasBack ? 1 : 0);
    const paperCode = activeExam?.paper_code || '-';

    // 1. MUKA HADAPAN KERTAS SOALAN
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

    // 2. HELAIAN SOALAN
    let displayNo = 0;
    const postInitQueue = [];

    questionSheets.forEach((sheetItems, sIdx) => {
        const pageNo = sIdx + 2;
        const sheetEl = document.createElement('div');
        sheetEl.className = 'ilkbs-a4-sheet';
        const isLastSheet = (sIdx === questionSheets.length - 1);
        sheetEl.innerHTML = TPL.renderRunningHeader(paperCode, pageNo, totalPaperPages, true, activeExam) +
            (isJpkPaper && sIdx === 0 && typeof TPL.renderJpkPage2IntroHtml === 'function' ? TPL.renderJpkPage2IntroHtml(activeExam) : '');

        const itemsWrap = document.createElement('div');
        itemsWrap.style.cssText = `display:flex;flex-direction:column;gap:${isJpkPaper ? '16px' : '14px'};`;

        sheetItems.forEach((q) => {
            const qType = q.question_type || 'MCQ';

            if (qType === 'ARAHAN') {
                const secHtml = TPL.renderSectionHeaderHtml(q, activeExam);
                if (secHtml) {
                    const secDiv = document.createElement('div');
                    secDiv.innerHTML = secHtml;
                    itemsWrap.appendChild(secDiv);
                }
                return;
            }

            displayNo++;
            const saved = answersMap[q.id] || {};
            const isInlineBlank = Boolean(TPL.hasInlineBlanks?.(q));
            const numBlanks = isInlineBlank ? TPL.countInlineBlanks(q.question_text) : 0;
            const savedBlanks = isInlineBlank ? TPL.parseSavedBlanks(saved, numBlanks) : [];

            const card = document.createElement('div');
            card.className = 'paper-q-block';
            if (isJpkPaper) {
                card.style.borderBottom = 'none';
                card.style.padding = '4px 10px 10px';
            }
            card.id = `qcard_${q.id}`;

            const imgHtml = q.image_url
                ? `<div style="margin:8px 0 12px;text-align:center;"><img src="${escapeHtml(q.image_url)}" style="max-height:220px;max-width:100%;border:1px solid #cbd5e1;border-radius:4px;padding:4px;background:#fff;"></div>`
                : '';

            const stemContentHtml = isInlineBlank
                ? TPL.renderInlineBlanksHtml(q.question_text, savedBlanks, { mode: 'interactive' })
                : richFmt(q.question_text);

            card.innerHTML = `
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:${isInlineBlank ? '4px' : '8px'};">
                    <div style="display:flex;gap:8px;align-items:baseline;font-size:13.5px;line-height:${isInlineBlank ? '2.05' : '1.52'};color:#000;flex:1;">
                        <span style="min-width:20px;font-weight:${isJpkPaper ? '400' : '700'};flex-shrink:0;">${displayNo}.</span>
                        <div style="flex:1;white-space:pre-line;">${stemContentHtml}</div>
                    </div>
                    ${!isJpkPaper ? `<span style="font-size:11px;font-weight:700;color:#475569;border:1px solid #cbd5e1;padding:1px 8px;border-radius:999px;white-space:nowrap;">[${q.marks || 1} Markah]</span>` : ''}
                </div>
                ${imgHtml}
                <div id="qerr_${q.id}" class="hidden" style="color:#cf222e;background:#ffebe9;border:1px solid #ff8182;padding:6px 10px;border-radius:6px;font-size:12px;font-weight:700;margin-bottom:10px;">
                    ⚠️ ${isInlineBlank ? 'Sila lengkapkan semua ruang jawapan kosong pada soalan ini sebelum menghantar kertas.' : 'Sila lengkapkan jawapan anda bagi soalan ini sebelum menghantar kertas.'}
                </div>
            `;

            const bodyWrap = document.createElement('div');
            bodyWrap.style.paddingLeft = (qType === 'MATCHING' || qType === 'LUKISAN_KANVAS') ? '0' : '20px';

            if (qType === 'MCQ') {
                (q.shuffledOptions || []).forEach((opt, oIdx) => {
                    const isSelected = saved.selected_option === opt.orig;
                    const optRow = document.createElement('div');
                    optRow.className = 'st-paper-mcq-opt';
                    optRow.style.cssText = `display:flex;align-items:flex-start;gap:10px;padding:5px 10px;border:1.5px solid ${isSelected ? '#bfdbfe' : 'transparent'};background:${isSelected ? '#f0f8ff' : 'transparent'};border-radius:6px;margin-bottom:3px;cursor:pointer;font-size:13px;color:#000;`;
                    optRow.innerHTML = `
                        <span class="mcq-let-circle" style="display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:999px;font-weight:800;flex-shrink:0;${isSelected ? 'border:2px solid #1d4ed8;color:#1e3a8a;background:#dbeafe;' : ''}">${displayLetters[oIdx]}.</span>
                        <span style="padding-top:1px;">${richFmt(opt.text)}</span>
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
                let rightArr = Array.isArray(q.matching_right) ? q.matching_right : [];
                try {
                    if (saved.answer_text) {
                        const parsedSaved = JSON.parse(saved.answer_text);
                        if (Array.isArray(parsedSaved?._right_order) && parsedSaved._right_order.length === rightArr.length) {
                            rightArr = parsedSaved._right_order;
                        }
                    }
                } catch (_) {}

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
                                    <span>${i + 1}. ${richFmt(txt)}</span>
                                    <span class="match-dot" style="width:11px;height:11px;border-radius:50%;background:#1d4ed8;flex-shrink:0;"></span>
                                </div>
                            `).join('')}
                        </div>
                        <div class="match-col-right" style="display:flex;flex-direction:column;gap:12px;z-index:3;">
                            ${rightArr.map((txt, i) => `
                                <div class="match-box match-right" data-idx="${i}" data-val="${escapeHtml(txt)}"
                                    style="border:1.8px solid #000;border-radius:4px;padding:10px 12px;background:#fff;font-size:12px;line-height:1.4;cursor:pointer;position:relative;display:flex;align-items:center;gap:8px;">
                                    <span class="match-dot" style="width:11px;height:11px;border-radius:50%;border:2px solid #1d4ed8;background:#fff;flex-shrink:0;"></span>
                                    <span style="white-space:pre-line;">${richFmt(txt)}</span>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                `;
                postInitQueue.push(() => initMatchingWidget(q, card, rightArr));

            } else if (qType === 'STRUKTUR_TEKS') {
                if (isInlineBlank) {
                    // Pelajar menaip jawapan terus di atas garisan kosong dalam ayat soalan (tiada kotak senarai berasingan di bawah)
                    bindInlineBlankInputs(q, card, numBlanks);
                } else {
                    const hasSnap = Boolean(saved.fileDataUrl);
                    bodyWrap.innerHTML = `
                        <input type="text" class="allow-input opt-text-ans" value="${escapeHtml(saved.answer_text || '')}" placeholder="Taip jawapan anda di sini..."
                            style="width:100%;max-width:480px;box-sizing:border-box;padding:7px 12px;border:none;border-bottom:2px solid #1d4ed8;background:#f8fafc;font-family:inherit;font-size:14px;font-weight:700;color:#1e3a8a;outline:none;">

                        <details style="margin-top:6px;font-size:11.5px;">
                            <summary style="cursor:pointer;color:#64748b;font-weight:600;">📷 Lampirkan gambar kiraan / lakaran tambahan (Pilihan)</summary>
                            <div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
                                <label class="btn btn-sm btn-outline" style="cursor:pointer;">
                                    📷 Snap Kamera
                                    <input type="file" class="inp-cam-snap hidden" accept="image/*" capture="environment">
                                </label>
                                <label class="btn btn-sm btn-outline" style="cursor:pointer;">
                                    🖼️ Pilih Galeri / PDF
                                    <input type="file" class="inp-gal-pick hidden" accept="image/*,application/pdf,.pdf,.doc,.docx,.xls,.xlsx,.csv,.ppt,.pptx,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation">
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
                }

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

            } else if (qType === 'RUBRIK_SKALA') {
                bodyWrap.style.paddingLeft = '0';
                const hasSnap = Boolean(saved.fileDataUrl || saved.uploadedUrl);
                const isExternalLink = Boolean(saved.externalLinkUrl || (saved.uploadedUrl && !saved.fileDataUrl && /^https?:\/\//i.test(saved.uploadedUrl)));
                const isDocOrSheet = saved.fileMime && !saved.fileMime.startsWith('image/') && saved.fileMime !== 'application/pdf';
                const rubParsed = TPL.parseRubricScaleScores ? TPL.parseRubricScaleScores(saved, (TPL.extractRubricScaleItems?.(q) || []).length) : { studentPlainNote: '' };
                const savedLinkVal = saved.externalLinkUrl || (isExternalLink ? saved.uploadedUrl : '') || '';

                bodyWrap.innerHTML = `
                    <div class="camera-capture-box drop-attach-zone" style="margin-bottom:14px;">
                        <div style="font-size:12.5px;color:#0a3069;font-weight:700;margin-bottom:4px;">
                            Muat Naik Fail Tugasan / Laporan Anda (Word .doc/.docx, Excel .xls/.xlsx, PDF, atau Gambar):
                        </div>
                        <div style="font-size:11.5px;color:#475569;margin-bottom:10px;">
                            💡 Anda boleh klik <strong>Pilih Fail</strong>, <strong>seret &amp; lepaskan (drag &amp; drop)</strong> fail terus ke dalam kotak biru ini (sehingga 25 MB), atau tampal <strong>Pautan Google Drive / Google Docs</strong> di bawah.
                        </div>
                        <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:8px;">
                            <label class="btn-snap-camera btn-file-trigger">
                                📷 Snap / Gambar
                                <input type="file" class="inp-cam-snap hidden" accept="image/*" capture="environment">
                            </label>
                            <label class="btn btn-outline btn-file-trigger" style="cursor:pointer;background:#fff;border-color:#0969da;color:#0969da;font-weight:700;">
                                📎 Pilih Fail (Word / Excel / PDF / Imej)
                                <input type="file" class="inp-gal-pick hidden" accept="image/*,application/pdf,.pdf,.doc,.docx,.xls,.xlsx,.csv,.ppt,.pptx,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation">
                            </label>
                            <label class="btn btn-outline btn-file-trigger" style="cursor:pointer;background:#fff;" title="Buka semua jenis fail tanpa tapisan">
                                📂 Semua Fail (*.*)
                                <input type="file" class="inp-any-pick hidden">
                            </label>
                        </div>

                        <div class="snap-preview-wrap ${hasSnap ? '' : 'hidden'}" id="snapprev_${q.id}">
                            ${hasSnap ? (isExternalLink
                                ? `<div style="font-weight:700;color:#1a7f37;font-size:12.5px;">🔗 Pautan Laporan Dilampirkan: <a href="${escapeHtml(savedLinkVal)}" target="_blank" rel="noopener" style="color:#0969da;text-decoration:underline;">Buka Pautan ↗</a></div>`
                                : (saved.fileMime === 'application/pdf'
                                    ? `<div style="font-weight:700;color:#1a7f37;font-size:12.5px;">📄 Fail PDF Dilampirkan: ${escapeHtml(saved.fileName || 'Jawapan.pdf')}</div>`
                                    : (isDocOrSheet
                                        ? `<div style="font-weight:700;color:#1a7f37;font-size:12.5px;">📘 Fail Dokumen Dilampirkan: ${escapeHtml(saved.fileName || 'Laporan.docx')}</div>`
                                        : (saved.fileDataUrl ? `<img src="${saved.fileDataUrl}" alt="Lampiran Tugasan">` : `<div style="font-weight:700;color:#1a7f37;font-size:12.5px;">✓ Fail telah dimuat naik ke awan</div>`)))) : ''}
                            <div style="font-size:12px;font-weight:700;color:#1a7f37;">
                                ${hasSnap && !isExternalLink ? `✓ Fail sedia dihantar (${saved.sizeKb || 140} KB)` : ''}
                            </div>
                        </div>

                        <div style="margin-top:10px;text-align:left;background:#ffffff;border:1px solid #bfdbfe;border-radius:8px;padding:8px 10px;">
                            <label style="display:block;font-size:11.5px;font-weight:700;color:#1e3a8a;margin-bottom:4px;">
                                🔗 Alternatif: Tampal Pautan Google Drive / Google Docs / OneDrive (Jika fail terlalu besar atau gagal dimuat naik):
                            </label>
                            <input type="url" class="allow-input inp-ext-file-link" value="${escapeHtml(savedLinkVal)}"
                                placeholder="https://docs.google.com/document/d/... atau https://drive.google.com/file/d/..."
                                style="width:100%;box-sizing:border-box;padding:6px 10px;border:1px solid #cbd5e1;border-radius:6px;font-size:12.5px;background:#f8fafc;">
                        </div>

                        <div style="margin-top:8px;text-align:left;">
                            <textarea class="allow-input opt-text-ans" rows="2" placeholder="Catatan / ringkasan jawapan pelajar (Pilihan — atau tampal isi laporan secara terus di sini)..." style="width:100%;box-sizing:border-box;padding:7px 10px;border:1px solid #93c5fd;border-radius:6px;font-family:inherit;font-size:12.5px;background:#fff;">${escapeHtml(rubParsed.studentPlainNote || '')}</textarea>
                        </div>
                    </div>
                    <div style="font-size:12px;font-weight:700;color:#1e293b;margin-bottom:4px;">📋 Jadual Skema Pemarkahan Penilaian (${(TPL.getRubricScaleMode && TPL.getRubricScaleMode(q) === 'ILKBS_05') ? 'Skala 0 – 5' : 'Skala 0 – 3 × Nisbah Pemberat 1–3'} — Ditanda Semasa Semakan):</div>
                    ${TPL.renderOaRubricMatrixHtml ? TPL.renderOaRubricMatrixHtml({ question: q, answer: saved, interactivePs: false, showMarks: false }) : ''}
                `;
                bindTextAndSnapInputs(q, bodyWrap);
            } else {
                const hasSnap = Boolean(saved.fileDataUrl || saved.uploadedUrl);
                const isExternalLink = Boolean(saved.externalLinkUrl || (saved.uploadedUrl && !saved.fileDataUrl && /^https?:\/\//i.test(saved.uploadedUrl)));
                const isDocOrSheet = saved.fileMime && !saved.fileMime.startsWith('image/') && saved.fileMime !== 'application/pdf';
                const savedLinkVal = saved.externalLinkUrl || (isExternalLink ? saved.uploadedUrl : '') || '';

                bodyWrap.innerHTML = `
                    <div class="camera-capture-box drop-attach-zone">
                        <div style="font-size:12.5px;color:#0a3069;font-weight:700;margin-bottom:4px;">
                            Muat naik fail Word (.doc/.docx), Excel (.xls/.xlsx), PDF, atau Gambar Jawapan:
                        </div>
                        <div style="font-size:11.5px;color:#475569;margin-bottom:10px;">
                            💡 Klik butang di bawah, <strong>seret &amp; lepaskan (drag &amp; drop)</strong> fail ke kotak ini, atau tampal pautan Google Drive.
                        </div>
                        <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:8px;">
                            <label class="btn-snap-camera btn-file-trigger">
                                📷 Snap Gambar Kertas Jawapan
                                <input type="file" class="inp-cam-snap hidden" accept="image/*" capture="environment">
                            </label>
                            <label class="btn btn-outline btn-file-trigger" style="cursor:pointer;background:#fff;border-color:#0969da;color:#0969da;font-weight:700;">
                                📎 Pilih Fail (Word / Excel / PDF / Imej)
                                <input type="file" class="inp-gal-pick hidden" accept="image/*,application/pdf,.pdf,.doc,.docx,.xls,.xlsx,.csv,.ppt,.pptx,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation">
                            </label>
                            <label class="btn btn-outline btn-file-trigger" style="cursor:pointer;background:#fff;">
                                📂 Semua Fail (*.*)
                                <input type="file" class="inp-any-pick hidden">
                            </label>
                        </div>
                        <div class="snap-preview-wrap ${hasSnap ? '' : 'hidden'}" id="snapprev_${q.id}">
                            ${hasSnap ? (isExternalLink
                                ? `<div style="font-weight:700;color:#1a7f37;font-size:12.5px;">🔗 Pautan Dilampirkan: <a href="${escapeHtml(savedLinkVal)}" target="_blank" rel="noopener" style="color:#0969da;text-decoration:underline;">Buka Pautan ↗</a></div>`
                                : (saved.fileMime === 'application/pdf'
                                    ? `<div style="font-weight:700;color:#1a7f37;font-size:12.5px;">📄 Fail PDF Dilampirkan: ${escapeHtml(saved.fileName || 'Jawapan.pdf')}</div>`
                                    : (isDocOrSheet
                                        ? `<div style="font-weight:700;color:#1a7f37;font-size:12.5px;">📘 Fail Dilampirkan: ${escapeHtml(saved.fileName || 'Dokumen')}</div>`
                                        : (saved.fileDataUrl ? `<img src="${saved.fileDataUrl}" alt="Pratonton Kertas Jawapan">` : `<div style="font-weight:700;color:#1a7f37;font-size:12.5px;">✓ Fail sedia</div>`)))) : ''}
                            <div style="font-size:12px;font-weight:700;color:#1a7f37;">
                                ${hasSnap && !isExternalLink ? `✓ Fail sedia (${saved.sizeKb || 140} KB)` : ''}
                            </div>
                        </div>
                        <div style="margin-top:10px;text-align:left;background:#ffffff;border:1px solid #bfdbfe;border-radius:8px;padding:8px 10px;">
                            <label style="display:block;font-size:11.5px;font-weight:700;color:#1e3a8a;margin-bottom:4px;">
                                🔗 Alternatif: Tampal Pautan Google Drive / Google Docs / OneDrive:
                            </label>
                            <input type="url" class="allow-input inp-ext-file-link" value="${escapeHtml(savedLinkVal)}"
                                placeholder="https://drive.google.com/file/d/... (Pastikan akses Share: Anyone with the link)"
                                style="width:100%;box-sizing:border-box;padding:6px 10px;border:1px solid #cbd5e1;border-radius:6px;font-size:12.5px;background:#f8fafc;">
                        </div>
                    </div>
                    <details style="margin-top:10px;font-size:12px;">
                        <summary style="cursor:pointer;color:var(--gh-muted);font-weight:600;">⌨️ Catatan tambahan (Pilihan)</summary>
                        <textarea class="allow-input opt-text-ans" rows="2" placeholder="Taip catatan tambahan di sini..." style="width:100%;box-sizing:border-box;margin-top:6px;padding:8px 10px;border:1px solid var(--gh-border);border-radius:8px;font-family:inherit;font-size:13px;">${escapeHtml(saved.answer_text || '')}</textarea>
                    </details>
                `;
                bindTextAndSnapInputs(q, bodyWrap);
            }

            if (bodyWrap.childNodes.length > 0 || bodyWrap.innerHTML.trim() !== '') {
                card.appendChild(bodyWrap);
            }
            if (isJpkPaper) {
                const mDiv = document.createElement('div');
                mDiv.style.cssText = 'text-align:right;font-size:13px;color:#000;margin-top:4px;';
                mDiv.textContent = `(${q.marks || 1} markah)`;
                card.appendChild(mDiv);
            }
            itemsWrap.appendChild(card);
        });

        sheetEl.appendChild(itemsWrap);
        if (!hasBack && isLastSheet && typeof TPL.renderEndOfPaperMarker === 'function') {
            sheetEl.insertAdjacentHTML('beforeend', TPL.renderEndOfPaperMarker());
        }
        sheetEl.insertAdjacentHTML('beforeend', TPL.renderFooter('Version 3.1 (2022)', activeExam));
        container.appendChild(sheetEl);
    });

    // 3. MUKA BELAKANG KERTAS SOALAN (HANYA UNTUK ILKBS v3.1 — TIADA BAGI JPK CORE ABILITIES TUGASAN)
    if (hasBack) {
        const backSheet = document.createElement('div');
        backSheet.className = 'ilkbs-a4-sheet';
        backSheet.innerHTML = TPL.renderBackCoverHtml({
            exam: activeExam,
            totalPages: totalPaperPages,
            pageNo: totalPaperPages,
            showMarks: false
        });
        container.appendChild(backSheet);
    }

    postInitQueue.forEach((fn) => fn());
    updateAnswerProgress();
}

function bindInlineBlankInputs(q, cardEl, numBlanks) {
    const inputs = Array.from(cardEl.querySelectorAll('.sas-inline-blank-inp'));
    if (!inputs.length) return;

    const syncBlanksToDraft = (immediate = false) => {
        const vals = inputs.map((inp) => inp.value);
        const trimmed = vals.map((v) => v.trim());
        const filledCount = trimmed.filter((v) => v.length > 0).length;
        const cur = answersMap[q.id] || {};
        cur.blanks = vals;
        cur.blankCount = numBlanks;
        cur.filledBlankCount = filledCount;
        cur.answer_text = filledCount > 0
            ? trimmed.map((v) => v || '-').join(', ')
            : '';
        answersMap[q.id] = cur;
        saveLocalDraft({ immediate });

        inputs.forEach((inp) => {
            if (inp.value.trim().length > 0) inp.classList.remove('blank-missing');
        });

        if (filledCount >= numBlanks) clearQuestionError(q.id);
        else updateAnswerProgress();
    };

    inputs.forEach((inp, idx) => {
        const autoResize = () => {
            const minCh = Number(inp.dataset.minCh) || 12;
            inp.style.width = `${Math.max(minCh, inp.value.length + 3)}ch`;
        };
        autoResize();

        inp.addEventListener('input', () => {
            autoResize();
            syncBlanksToDraft(false);
        });
        inp.addEventListener('blur', () => {
            syncBlanksToDraft(true);
        });
        inp.addEventListener('keydown', (ev) => {
            if (ev.key === 'Enter') {
                ev.preventDefault();
                if (idx + 1 < inputs.length) inputs[idx + 1].focus();
                else inp.blur();
            }
        });
    });
}

function bindTextAndSnapInputs(q, bodyWrap) {
    const camInp = bodyWrap.querySelector('.inp-cam-snap');
    const galInp = bodyWrap.querySelector('.inp-gal-pick');
    const anyInp = bodyWrap.querySelector('.inp-any-pick');
    const linkInp = bodyWrap.querySelector('.inp-ext-file-link');
    const txtInp = bodyWrap.querySelector('.opt-text-ans');
    const dropZone = bodyWrap.querySelector('.drop-attach-zone') || bodyWrap.querySelector('.camera-capture-box');

    // Aktifkan tempoh kebal Anti-Curang SEBELUM dialog Windows/Android dibuka (mousedown & pointerdown berlaku sebelum window blur!)
    const armFilePickerGrace = () => activateCameraGrace(180000);
    bodyWrap.querySelectorAll('.btn-file-trigger, label').forEach((el) => {
        el.addEventListener('pointerdown', armFilePickerGrace);
        el.addEventListener('mousedown', armFilePickerGrace);
        el.addEventListener('click', armFilePickerGrace);
    });
    [camInp, galInp, anyInp].forEach((inp) => {
        inp?.addEventListener('pointerdown', armFilePickerGrace);
        inp?.addEventListener('click', armFilePickerGrace);
    });

    const processChosenFile = async (file) => {
        if (!file) return;
        const prevBox = document.getElementById(`snapprev_${q.id}`);
        if (prevBox) {
            prevBox.classList.remove('hidden');
            prevBox.innerHTML = `<div style="font-size:12px;font-weight:700;color:#0969da;">⏳ Memproses &amp; melampirkan fail "${escapeHtml(file.name)}"...</div>`;
        }

        try {
            const existingTxt = answersMap[q.id]?.answer_text || '';
            const fName = String(file.name || 'Dokumen').trim();
            const fNameLower = fName.toLowerCase();
            const fMime = String(file.type || '').toLowerCase();
            const kb = Math.max(1, Math.round(file.size / 1024));

            const isPdf = fMime === 'application/pdf' || fNameLower.endsWith('.pdf');
            const isImage = (fMime.startsWith('image/') || /\.(jpe?g|png|webp|gif|bmp)$/i.test(fNameLower)) && !isPdf;
            const isOfficeOrDoc = !isPdf && !isImage; // Semua .docx, .doc, .xlsx, .xls, .pptx, .csv, .txt, .zip, dll.

            // Had maksimum dinaikkan kepada 25 MB supaya laporan Word bergambar penuh tidak ditolak!
            const MAX_BYTES = 25 * 1024 * 1024;
            if (file.size > MAX_BYTES) {
                const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
                window.alert(`Saiz fail ini ialah ${sizeMb} MB (melebihi had muat naik terus 25 MB). Sila muat naik ke Google Drive dan tampal pautannya di kotak Pautan Google Drive di bawah.`);
                if (prevBox) prevBox.classList.add('hidden');
                return;
            }

            if (isImage) {
                const { dataUrl, approxKb } = await compressImageToDataUrl(file, 1300, 0.78);
                answersMap[q.id] = {
                    fileDataUrl: dataUrl,
                    fileMime: 'image/jpeg',
                    fileName: fName,
                    sizeKb: approxKb,
                    answer_text: existingTxt
                };
                if (prevBox) {
                    prevBox.innerHTML = `
                        <img src="${dataUrl}" alt="Kertas Jawapan">
                        <div style="font-size:12px;font-weight:700;color:#1a7f37;">✓ Gambar dilampirkan: ${escapeHtml(fName)} (${approxKb} KB)</div>
                    `;
                }
            } else {
                // Ekstrak teks daripada .docx / .xlsx / .csv / .txt untuk membantu Auto-Marking AI (jika boleh)
                let extractedDocText = '';
                try {
                    if (fNameLower.endsWith('.docx') && window.mammoth) {
                        const mRes = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
                        extractedDocText = (mRes.value || '').trim();
                    } else if (/\.(xlsx|xls|csv)$/i.test(fNameLower) && window.XLSX) {
                        const wb = XLSX.read(new Uint8Array(await file.arrayBuffer()), { type: 'array' });
                        extractedDocText = wb.SheetNames.map((shName) => `[Sheet: ${shName}]\n` + XLSX.utils.sheet_to_csv(wb.Sheets[shName])).join('\n\n').trim();
                    } else if (/\.(txt|md)$/i.test(fNameLower)) {
                        extractedDocText = (await file.text()).trim();
                    } else if (fNameLower.endsWith('.doc')) {
                        const bytes = new Uint8Array(await file.arrayBuffer());
                        let acc = '';
                        for (let i = 0; i < Math.min(bytes.length, 600000); i++) {
                            const b = bytes[i];
                            acc += ((b >= 32 && b <= 126) || b === 10 || b === 13 || b === 9) ? String.fromCharCode(b) : ' ';
                        }
                        extractedDocText = acc.replace(/\s{3,}/g, ' ').trim().slice(0, 12000);
                    }
                } catch (_) {}

                const resolvedMime = file.type || (
                    isPdf ? 'application/pdf'
                    : fNameLower.endsWith('.docx') ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
                    : fNameLower.endsWith('.doc') ? 'application/msword'
                    : fNameLower.endsWith('.xlsx') ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
                    : fNameLower.endsWith('.xls') ? 'application/vnd.ms-excel'
                    : fNameLower.endsWith('.pptx') ? 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
                    : 'application/octet-stream'
                );

                // Jika fail agak besar (> 2.5 MB) dan peranti sedang online, muat naik terus sebagai Binary File ke Supabase Storage supaya pantas & tidak membebankan memori pelayar!
                let directCloudUrl = '';
                let fileDataUrl = '';
                if (file.size > 2.5 * 1024 * 1024 && navigator.onLine && studentProfile?.ic_number && activeExam?.id) {
                    if (prevBox) {
                        prevBox.innerHTML = `<div style="font-size:12px;font-weight:700;color:#0969da;">☁️ Memuat naik fail (${(file.size / (1024 * 1024)).toFixed(1)} MB) terus ke pelayan...</div>`;
                    }
                    const extMatch = fNameLower.match(/\.([a-z0-9]{2,5})$/);
                    const ext = extMatch ? extMatch[1] : (isPdf ? 'pdf' : 'docx');
                    const cloudPath = `jawapan_pelajar/${studentProfile.ic_number}_${activeExam.id}_${q.id}_${Date.now()}.${ext}`;
                    const { error: upErr } = await supabaseClient.storage
                        .from('evidens-sas')
                        .upload(cloudPath, file, { contentType: resolvedMime, upsert: true });
                    if (!upErr) {
                        directCloudUrl = supabaseClient.storage.from('evidens-sas').getPublicUrl(cloudPath).data.publicUrl;
                    }
                }

                if (!directCloudUrl) {
                    fileDataUrl = await new Promise((res, rej) => {
                        const r = new FileReader();
                        r.onload = () => res(r.result);
                        r.onerror = rej;
                        r.readAsDataURL(file);
                    });
                }

                answersMap[q.id] = {
                    fileDataUrl: fileDataUrl || '',
                    uploadedUrl: directCloudUrl || '',
                    fileMime: resolvedMime,
                    fileName: fName,
                    extractedText: extractedDocText.slice(0, 14000),
                    sizeKb: kb,
                    answer_text: existingTxt
                };

                if (linkInp) linkInp.value = '';
                if (prevBox) {
                    const icon = isPdf ? '📄' : '📘';
                    prevBox.innerHTML = `
                        <div style="font-weight:800;color:#1a7f37;font-size:12.5px;">
                            ${icon} ✓ Fail Berjaya Dilampirkan: ${escapeHtml(fName)} (${kb >= 1024 ? (kb / 1024).toFixed(1) + ' MB' : kb + ' KB'})
                        </div>
                        <div style="font-size:11.5px;color:#15803d;margin-top:2px;">
                            ${directCloudUrl ? '☁️ Telah disimpan selamat di awan • ' : ''}${extractedDocText ? '🤖 Kandungan teks dikesan & sedia disemak' : 'Sedia untuk dihantar'}
                        </div>
                    `;
                }
            }

            saveLocalDraft({ immediate: true });
            clearQuestionError(q.id);
        } catch (err) {
            window.alert('Gagal melampirkan fail: ' + (err?.message || err));
        }
    };

    const handleFileInputEvent = async (ev) => {
        const f = ev.target.files?.[0];
        if (f) await processChosenFile(f);
        ev.target.value = ''; // Benarkan pilih semula fail yang sama jika dikemas kini
    };

    camInp?.addEventListener('change', handleFileInputEvent);
    galInp?.addEventListener('change', handleFileInputEvent);
    anyInp?.addEventListener('change', handleFileInputEvent);

    // Sokongan Drag & Drop terus dari Windows Explorer / Desktop ke dalam kotak biru (tanpa perlu buka tetingkap Open File!)
    if (dropZone) {
        ['dragenter', 'dragover'].forEach((evtName) => {
            dropZone.addEventListener(evtName, (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                dropZone.classList.add('drag-over-active');
            });
        });
        ['dragleave', 'drop'].forEach((evtName) => {
            dropZone.addEventListener(evtName, (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                dropZone.classList.remove('drag-over-active');
            });
        });
        dropZone.addEventListener('drop', async (ev) => {
            const droppedFile = ev.dataTransfer?.files?.[0];
            if (droppedFile) {
                activateCameraGrace(15000);
                await processChosenFile(droppedFile);
            }
        });
    }

    // Sokongan Pautan Google Drive / Google Docs / OneDrive secara terus
    if (linkInp) {
        const syncExtLink = (immediate = false) => {
            const rawUrl = linkInp.value.trim();
            const cur = answersMap[q.id] || {};
            const prevBox = document.getElementById(`snapprev_${q.id}`);
            if (rawUrl) {
                const normalized = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
                cur.externalLinkUrl = normalized;
                cur.uploadedUrl = normalized;
                answersMap[q.id] = cur;
                if (prevBox) {
                    prevBox.classList.remove('hidden');
                    prevBox.innerHTML = `<div style="font-weight:700;color:#1a7f37;font-size:12.5px;">🔗 ✓ Pautan Laporan Disimpan: <a href="${escapeHtml(normalized)}" target="_blank" rel="noopener" style="color:#0969da;text-decoration:underline;">Uji Buka Pautan ↗</a></div>`;
                }
                clearQuestionError(q.id);
            } else if (cur.externalLinkUrl) {
                delete cur.externalLinkUrl;
                if (!cur.fileDataUrl) delete cur.uploadedUrl;
                answersMap[q.id] = cur;
                if (prevBox && !cur.fileDataUrl && !cur.uploadedUrl) prevBox.classList.add('hidden');
                updateAnswerProgress();
            }
            saveLocalDraft({ immediate });
        };
        linkInp.addEventListener('input', () => syncExtLink(false));
        linkInp.addEventListener('blur', () => syncExtLink(true));
    }

    txtInp?.addEventListener('input', () => {
        const cur = answersMap[q.id] || {};
        cur.answer_text = txtInp.value;
        answersMap[q.id] = cur;
        saveLocalDraft();
        if (txtInp.value.trim().length > 0) clearQuestionError(q.id);
        else updateAnswerProgress();
    });
    txtInp?.addEventListener('blur', () => {
        saveLocalDraft({ immediate: true });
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

function initMatchingWidget(q, cardEl, rightOrderShown) {
    const stage = cardEl.querySelector(`#match_stage_${q.id}`);
    const svg = cardEl.querySelector(`#match_svg_${q.id}`);
    if (!stage || !svg) return;

    const leftBoxes = Array.from(stage.querySelectorAll('.match-left'));
    const rightBoxes = Array.from(stage.querySelectorAll('.match-right'));

    let pairMap = {};
    try {
        if (answersMap[q.id]?.answer_text) {
            const rawObj = JSON.parse(answersMap[q.id].answer_text) || {};
            Object.keys(rawObj).forEach((k) => {
                if (k !== '_right_order') pairMap[k] = rawObj[k];
            });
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

    // Simpan sekali _right_order supaya PS, PVS & Cetakan nampak posisi kotak kanan 100% sama seperti yang pelajar lihat!
    const savePairs = () => {
        const count = Object.keys(pairMap).length;
        const payloadToSave = { ...pairMap, _right_order: rightOrderShown };
        answersMap[q.id] = {
            answer_text: JSON.stringify(payloadToSave),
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
    if (qType === 'LUKISAN_KANVAS') return Boolean(a.hasCanvas && (a.fileDataUrl || a.uploadedUrl));
    if (window.SAS_PAPER_TEMPLATES?.hasInlineBlanks?.(q)) {
        if (a.fileDataUrl || a.uploadedUrl) return true;
        const reqBlanks = window.SAS_PAPER_TEMPLATES.countInlineBlanks(q.question_text);
        const parsed = window.SAS_PAPER_TEMPLATES.parseSavedBlanks(a, reqBlanks);
        return parsed.length >= reqBlanks && parsed.every((v) => String(v || '').trim().length > 0);
    }
    return Boolean(a.fileDataUrl || a.uploadedUrl || (a.answer_text && a.answer_text.trim().length > 0));
}

function clearQuestionError(qId) {
    const card = document.getElementById(`qcard_${qId}`);
    card?.classList.remove('unanswered-err');
    card?.querySelectorAll('.sas-inline-blank-inp').forEach((inp) => inp.classList.remove('blank-missing'));
    document.getElementById(`qerr_${qId}`)?.classList.add('hidden');
    updateAnswerProgress();
}

function updateAnswerProgress() {
    const progEl = document.getElementById('answer-progress');
    if (!progEl) return;
    if (isJpkKerjaExam(activeExam)) {
        const chk = checkKerjaReadyToSubmit();
        const st = getSavedKerjaState();
        progEl.textContent = chk.ok
            ? `Status: Sedia Dihantar kepada PP ✓${st.parsedDrive.isValidUrl ? ' (Laporan Google Drive Dilampirkan)' : ''}`
            : 'Status: Lengkapkan Pengakuan / Pautan Laporan';
        return;
    }
    const realQs = examQuestions.filter((q) => (q.question_type || 'MCQ') !== 'ARAHAN');
    const count = realQs.filter(isQuestionAnswered).length;
    progEl.textContent = `Dijawab: ${count} / ${realQs.length}`;
}

function startCountdownTimer() {
    if (timerInterval) clearInterval(timerInterval);
    if (isJpkKerjaExam(activeExam)) return;
    const el = document.getElementById('exam-timer');
    const tick = () => {
        const rem = Math.max(0, Math.floor((examEndTimeMs - Date.now()) / 1000));
        if (rem >= 86400) {
            const d = Math.floor(rem / 86400);
            const h = Math.floor((rem % 86400) / 3600);
            const m = Math.floor((rem % 3600) / 60);
            el.textContent = `${d} Hari ${String(h).padStart(2, '0')}j ${String(m).padStart(2, '0')}m`;
        } else if (rem >= 3600) {
            const h = Math.floor(rem / 3600);
            const m = Math.floor((rem % 3600) / 60);
            const s = rem % 60;
            el.textContent = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
        } else {
            const m = Math.floor(rem / 60);
            const s = rem % 60;
            el.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
        }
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
    if (!b) return;
    if (!isExamAntiCheatActive(activeExam)) {
        b.classList.add('hidden');
        return;
    }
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
        if (!examRunning || isSubmitting || pendingSubmissionState) return;
        // Hanya aktifkan amaran Anti-Curang jika kotak Anti-Curang ditanda (tick) oleh PP/PS
        if (!isExamAntiCheatActive(activeExam)) return;
        if (Date.now() < cameraGraceUntil) return;
        if (Date.now() - lastWarnTime < 1500) return;
        lastWarnTime = Date.now();

        tabSwitchCount++;
        saveLocalDraft({ immediate: true });
        if (navigator.onLine) syncDraftToCloud(true);
        updateWarnBadgeUI();

        if (tabSwitchCount >= 3) {
            document.getElementById('anticheat-overlay').classList.add('hidden');
            submitFinalExam('AUTO_HANTAR_TUKAR_SKRIN_3X');
        } else {
            document.getElementById('anticheat-count-text').textContent = `${tabSwitchCount} / 3`;
            document.getElementById('anticheat-overlay').classList.remove('hidden');
        }
    };

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            if (activeExam && examRunning) saveLocalDraft({ immediate: true });
            recordViolation();
        }
    });
    window.addEventListener('blur', recordViolation);
}

document.getElementById('btn-resume-exam').addEventListener('click', async () => {
    document.getElementById('anticheat-overlay').classList.add('hidden');
    if (isExamAntiCheatActive(activeExam)) {
        try { if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen(); } catch (_) {}
    }
});

document.getElementById('btn-submit-exam').addEventListener('click', async () => {
    if ((!examRunning && !pendingSubmissionState) || isSubmitting) return;

    if (pendingSubmissionState) {
        await submitFinalExam(pendingSubmissionState.reason || 'NORMAL');
        return;
    }

    if (isJpkKerjaExam(activeExam)) {
        const chk = checkKerjaReadyToSubmit();
        const errDiv = document.getElementById('kerja-err-msg');
        const actionCard = document.getElementById('kerja-student-action-card');
        if (!chk.ok) {
            if (errDiv) {
                errDiv.textContent = '⚠️ ' + chk.reason;
                errDiv.classList.remove('hidden');
            }
            if (actionCard) {
                actionCard.style.borderColor = '#cf222e';
                actionCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
            return;
        }
        const st = getSavedKerjaState();
        saveKerjaStateToAnswers(st, true);
        if (!window.confirm('Hantar Kertas Kerja & pautan laporan amali anda kepada Pegawai Penilai (PP) sekarang?')) return;
        await submitFinalExam('NORMAL');
        return;
    }

    let firstMissing = null;
    examQuestions.forEach((q) => {
        if ((q.question_type || 'MCQ') === 'ARAHAN') return;
        const ok = isQuestionAnswered(q);
        const cardEl = document.getElementById(`qcard_${q.id}`);
        cardEl?.classList.toggle('unanswered-err', !ok);
        document.getElementById(`qerr_${q.id}`)?.classList.toggle('hidden', ok);
        if (cardEl && window.SAS_PAPER_TEMPLATES?.hasInlineBlanks?.(q)) {
            cardEl.querySelectorAll('.sas-inline-blank-inp').forEach((inp) => {
                inp.classList.toggle('blank-missing', !ok && inp.value.trim().length === 0);
            });
        }
        if (!ok && !firstMissing) firstMissing = cardEl;
    });

    if (firstMissing) {
        firstMissing.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
    }

    if (!window.confirm('Hantar kertas jawapan anda sekarang? Anda tidak boleh mengubah jawapan selepas dihantar.')) return;
    await submitFinalExam('NORMAL');
});

async function parseGeminiRobustJson(rawText) {
    let txt = String(rawText ?? '').trim();
    if (!txt) throw new Error('Tiada respons teks diterima daripada model AI.');
    txt = txt.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
    try {
        return JSON.parse(txt);
    } catch (_) {
        const a0 = txt.indexOf('['), a1 = txt.lastIndexOf(']');
        const o0 = txt.indexOf('{'), o1 = txt.lastIndexOf('}');
        const candidates = [];
        if (a0 !== -1 && a1 > a0) candidates.push(txt.slice(a0, a1 + 1));
        if (o0 !== -1 && o1 > o0) candidates.push(txt.slice(o0, o1 + 1));
        candidates.sort((x, y) => y.length - x.length);
        for (const sub of candidates) {
            try { return JSON.parse(sub); } catch (_) {}
            try { return JSON.parse(sub.replace(/,\s*([}\]])/g, '$1')); } catch (_) {}
        }
        throw new Error('Respons AI tidak lengkap atau terpotong. Sila cuba sekali lagi.');
    }
}

async function resolveActiveGeminiModels(apiKey) {
    // Utamakan model generasi terkini (gemini-3-flash / gemini-flash-latest / gemini-2.5-flash) tanpa model lama yang telah ditamatkan
    const preferred = [
        'gemini-3-flash',
        'gemini-3.0-flash',
        'gemini-3-flash-preview',
        'gemini-flash-latest',
        'gemini-2.5-flash',
        'gemini-2.5-flash-lite'
    ];
    try {
        const cached = sessionStorage.getItem('sas_discovered_gemini_models_v1');
        if (cached) {
            const parsed = JSON.parse(cached);
            if (Array.isArray(parsed) && parsed.length) return parsed;
        }
        const mRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?pageSize=100&key=${encodeURIComponent(apiKey)}`);
        if (mRes.ok) {
            const mData = await mRes.json();
            const avail = (mData.models || [])
                .filter((x) => Array.isArray(x.supportedGenerationMethods) && x.supportedGenerationMethods.includes('generateContent'))
                .map((x) => String(x.name || '').replace(/^models\//, ''))
                .filter((name) => name && /gemini/i.test(name) && !/2\.0|1\.5|1\.0|vision|embedding|imagen|veo|tts|audio|live|aqa/i.test(name));

            if (avail.length) {
                const ranked = [];
                const pushUnique = (n) => { if (n && !ranked.includes(n)) ranked.push(n); };
                avail.filter((n) => /^gemini-3(?:\.\d+)?-flash(?:-preview)?$/i.test(n)).sort().reverse().forEach(pushUnique);
                ['gemini-flash-latest', 'gemini-2.5-flash', 'gemini-2.5-flash-lite'].forEach((p) => {
                    if (avail.includes(p)) pushUnique(p);
                });
                avail.filter((n) => /flash/i.test(n)).forEach(pushUnique);
                avail.filter((n) => /pro/i.test(n)).forEach(pushUnique);
                if (ranked.length) {
                    try { sessionStorage.setItem('sas_discovered_gemini_models_v1', JSON.stringify(ranked.slice(0, 5))); } catch (_) {}
                    return ranked.slice(0, 5);
                }
            }
        }
    } catch (_) {}
    return preferred;
}

async function callGeminiJson(apiKey, parts, tempVal = 0.15) {
    const models = await resolveActiveGeminiModels(apiKey);
    const errors = [];
    for (const m of models) {
        try {
            const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${encodeURIComponent(apiKey)}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{ parts }],
                    generationConfig: { responseMimeType: 'application/json', temperature: tempVal, maxOutputTokens: 8192 }
                })
            });
            const d = await res.json().catch(() => ({}));
            if (res.ok) {
                const allParts = d.candidates?.[0]?.content?.parts || [];
                const textChunk = allParts.filter((p) => typeof p.text === 'string' && !p.thought).map((p) => p.text).join('\n').trim()
                    || allParts.map((p) => p.text || '').join('\n').trim();
                if (textChunk) {
                    return await parseGeminiRobustJson(textChunk);
                }
                const blockReason = d.promptFeedback?.blockReason || d.candidates?.[0]?.finishReason || 'TIADA_TEKS';
                errors.push(`${m}: Respons kosong (${blockReason})`);
                continue;
            }
            const errMsg = d.error?.message || `HTTP ${res.status}`;
            if (res.status !== 404 && !/not found|no longer available|not supported/i.test(errMsg)) {
                errors.push(`${m}: ${errMsg}`);
            } else {
                errors.push(`${m}: tidak tersedia`);
            }
        } catch (netErr) {
            errors.push(`${m}: ${netErr.message || netErr}`);
        }
    }
    const realErr = errors.find((e) => !e.endsWith('tidak tersedia')) || errors[0] || 'Tiada model Gemini aktif ditemui.';
    throw new Error(realErr);
}

async function runStudentAutoAiGrading(examObj, qList, sentItems) {
    const { data: keyRow } = await supabaseClient.from('ai_settings').select('value').eq('key', 'gemini_api_key').maybeSingle();
    const apiKey = keyRow?.value?.trim() || '';
    if (!apiKey) return;

    const { data: subRow } = await supabaseClient
        .from('submissions')
        .select('id, attempt_number')
        .eq('exam_id', examObj.id)
        .eq('student_ic', studentProfile.ic_number)
        .order('attempt_number', { ascending: false })
        .limit(1)
        .maybeSingle();
    if (!subRow?.id) return;

    const { data: dbAnsRows } = await supabaseClient
        .from('submission_answers')
        .select('id, question_id, answer_text, answer_file_url')
        .eq('submission_id', subRow.id);
    if (!dbAnsRows || !dbAnsRows.length) return;

    const TPL = window.SAS_PAPER_TEMPLATES;
    const gradable = dbAnsRows.map((a) => {
        const q = qList.find((x) => String(x.id) === String(a.question_id)) || {};
        const qType = q.question_type || 'MCQ';
        if (qType === 'ARAHAN' || qType === 'MCQ' || qType === 'MATCHING') return null;

        const sent = sentItems.find((si) => String(si.question_id) === String(a.question_id)) || {};
        const localAns = answersMap[a.question_id] || {};
        const rubricItems = qType === 'RUBRIK_SKALA' && TPL?.extractRubricScaleItems ? TPL.extractRubricScaleItems(q) : [];

        let plainStudentNote = a.answer_text || '';
        let docExtract = localAns.extractedText || '';
        if (String(plainStudentNote).includes('_oa_rubric_submission')) {
            try {
                const parsed = JSON.parse(plainStudentNote);
                plainStudentNote = parsed.student_note || '';
                docExtract = parsed.extracted_text || docExtract;
            } catch (_) {}
        }

        const rubMode = qType === 'RUBRIK_SKALA' && TPL?.getRubricScaleMode ? TPL.getRubricScaleMode(q) : 'WIM_03_RATIO';
        const maxScaleVal = rubMode === 'ILKBS_05' ? 5 : 3;
        return {
            ans_id: a.id,
            q_obj: q,
            qType,
            rubric_mode: rubMode,
            max_scale: maxScaleVal,
            question_text: q.question_text || '',
            rubric_hint: q.rubric || '',
            max_marks: Number(q.marks) || (qType === 'RUBRIK_SKALA' ? 100 : 5),
            rubric_items: rubricItems,
            student_text: plainStudentNote,
            extracted_doc_text: docExtract,
            file_url: a.answer_file_url || sent.answer_file_url || '',
            fileDataUrl: localAns.fileDataUrl || '',
            fileMime: localAns.fileMime || ''
        };
    }).filter(Boolean);

    if (!gradable.length) return;

    const parts = [];
    const metaPayload = [];
    for (const item of gradable) {
        if (item.fileDataUrl && String(item.fileDataUrl).startsWith('data:image/')) {
            const b64 = item.fileDataUrl.split(',')[1];
            if (b64) parts.push({ inlineData: { mimeType: 'image/jpeg', data: b64 } });
        } else if (item.fileDataUrl && item.fileMime === 'application/pdf') {
            let renderedPages = false;
            try {
                if (!window.pdfjsLib) {
                    await new Promise((resolve, reject) => {
                        const s = document.createElement('script');
                        s.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
                        s.onload = resolve;
                        s.onerror = reject;
                        document.head.appendChild(s);
                    });
                    window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
                }
                const pdfBlob = dataUrlToBlob(item.fileDataUrl);
                const pdfDoc = await window.pdfjsLib.getDocument({ data: await pdfBlob.arrayBuffer() }).promise;
                const maxP = Math.min(pdfDoc.numPages, 8);
                for (let p = 1; p <= maxP; p++) {
                    const pg = await pdfDoc.getPage(p);
                    const vp = pg.getViewport({ scale: 1.6 });
                    const c = document.createElement('canvas');
                    c.width = vp.width;
                    c.height = vp.height;
                    const ctx = c.getContext('2d');
                    ctx.fillStyle = '#ffffff';
                    ctx.fillRect(0, 0, c.width, c.height);
                    await pg.render({ canvasContext: ctx, viewport: vp }).promise;
                    const pB64 = c.toDataURL('image/jpeg', 0.82).split(',')[1];
                    if (pB64) parts.push({ inlineData: { mimeType: 'image/jpeg', data: pB64 } });
                }
                renderedPages = true;
            } catch (_) {}
            if (!renderedPages) {
                const b64 = item.fileDataUrl.split(',')[1];
                if (b64) parts.push({ inlineData: { mimeType: 'application/pdf', data: b64 } });
            }
        }
        metaPayload.push({
            ans_id: item.ans_id,
            qType: item.qType,
            rubric_mode: item.rubric_mode,
            max_scale_per_item: item.max_scale,
            question_text: item.question_text,
            rubric_hint: item.rubric_hint,
            max_marks: item.max_marks,
            rubric_items: item.rubric_items.map((r, i) => ({ no: i + 1, item: r.item, ratio: r.ratio || 1, max_score: item.max_scale })),
            student_text: item.student_text,
            extracted_doc_text: item.extracted_doc_text,
            has_attachment: Boolean(item.file_url || item.fileDataUrl)
        });
    }

    parts.push({
        text: `Anda ialah Pegawai Penilai (PP) Automatik TVET ILKBS / JPK. Semak laporan/dokumen/gambar/jadual Excel/Word yang dilampirkan oleh pelajar.
Bagi item bertipe "RUBRIK_SKALA":
- Jika "max_scale_per_item" ialah 3 (Format Rasmi WIM): beri skor integer 0, 1, 2, atau 3 bagi SETIAP "rubric_items" dalam array "scores" (3=tiada ralat/kelemahan, 2=sedikit kesilapan, 1=banyak kesilapan, 0=tidak memenuhi kriteria).
- Jika "max_scale_per_item" ialah 5: beri skor integer 0 hingga 5 bagi SETIAP "rubric_items" dalam array "scores".
Panjang array "scores" MESTI sama tepat dengan bilangan "rubric_items".
Bagi item jenis lain: beri "markah" antara 0 hingga "max_marks".
Pulangkan JSON Array sahaja:
[{"ans_id":"...","scores":[3,2,3,...],"markah":nombor,"ulasan":"ulasan ringkas BM/BI"}]
Data: ${JSON.stringify(metaPayload)}`
    });

    let aiArr = null;
    try {
        const parsed = await callGeminiJson(apiKey, parts, 0.15);
        aiArr = Array.isArray(parsed) ? parsed : (parsed?.results || parsed?.items || []);
    } catch (_) {}
    if (!Array.isArray(aiArr) || !aiArr.length) return;

    let totalEarned = 0;
    let totalMax = 0;
    for (const gItem of gradable) {
        const match = aiArr.find((x) => String(x.ans_id) === String(gItem.ans_id));
        if (!match) {
            totalMax += gItem.max_marks;
            continue;
        }
        let mVal = 0;
        let remarkVal = match.ulasan || 'Disemak oleh AI';
        if (gItem.qType === 'RUBRIK_SKALA' && gItem.rubric_items.length > 0 && TPL?.encodeRubricScaleRemark) {
            const rawScores = Array.isArray(match.scores) ? match.scores : [];
            const maxSc = gItem.max_scale || 3;
            const defMid = maxSc === 3 ? 2 : 3;
            const normScores = gItem.rubric_items.map((_, idx) => {
                const v = Number(rawScores[idx]);
                return Number.isNaN(v) ? defMid : Math.min(maxSc, Math.max(0, Math.round(v)));
            });
            if (TPL.computeRubricScaleSummary) {
                const sumObj = TPL.computeRubricScaleSummary(gItem.q_obj, normScores);
                mVal = sumObj.scaledEarned;
            } else {
                mVal = normScores.reduce((s, n) => s + n, 0);
            }
            remarkVal = TPL.encodeRubricScaleRemark(match.ulasan || `Auto-Marking AI (Skala 0-${maxSc})`, normScores);
        } else {
            mVal = Math.min(gItem.max_marks, Math.max(0, parseFloat(match.markah) || 0));
        }
        totalEarned += mVal;
        totalMax += gItem.max_marks;

        await supabaseClient
            .from('submission_answers')
            .update({
                ai_suggested_marks: mVal,
                ai_feedback: remarkVal,
                marks_awarded: mVal,
                is_correct: mVal >= gItem.max_marks * 0.5
            })
            .eq('id', gItem.ans_id);
    }

    if (totalMax > 0) {
        const pct = Number(((totalEarned / totalMax) * 100).toFixed(1));
        const reqPass = Number(examObj.pass_mark) || 60;
        await supabaseClient
            .from('submissions')
            .update({
                raw_score: totalEarned,
                max_marks: totalMax,
                raw_percentage: pct,
                percentage: pct,
                is_passed: pct >= reqPass,
                needs_manual_grading: true,
                result_label: 'MENUNGGU SEMAKAN'
            })
            .eq('id', subRow.id);
    }
}

async function submitFinalExam(reason = 'NORMAL') {
    if (!activeExam || isSubmitting) return;
    isSubmitting = true;
    examRunning = false;
    if (timerInterval) clearInterval(timerInterval);
    stopCloudDraftSyncLoop();

    // Kunci draf akhir terlebih dahulu di dalam peranti sebelum cuba menghantar ke pelayan
    if (!pendingSubmissionState) {
        pendingSubmissionState = { reason, sealedAt: Date.now() };
    }
    saveLocalDraft({ immediate: true });

    const btn = document.getElementById('btn-submit-exam');
    btn.disabled = true;
    btn.textContent = 'Menyimpan & menghantar kertas jawapan...';

    // Jika jelas tiada internet, terus aktifkan Baris Gilir Luar Talian tanpa menghilangkan jawapan
    if (!navigator.onLine) {
        setExamInputsLocked(true);
        updateAutoSaveIndicator('queued');
        renderOfflineSubmitBanner('Peranti sedang luar talian (Offline).');
        startOfflineSubmitAutoRetry();
        isSubmitting = false;
        btn.disabled = false;
        btn.textContent = '🔄 Cuba Hantar Semula Kertas Jawapan';
        return;
    }

    try {
        const itemsPayload = [];

        const TPL_REF = window.SAS_PAPER_TEMPLATES;
        const resolveUploadExt = (ansObj) => {
            const fn = String(ansObj?.fileName || '').toLowerCase();
            const m = fn.match(/\.(pdf|docx|doc|xlsx|xls|csv|pptx|ppt|txt|zip|png|jpg|jpeg|webp)$/);
            if (m) return m[1];
            if (ansObj?.fileMime === 'application/pdf') return 'pdf';
            if (String(ansObj?.fileMime || '').includes('spreadsheetml')) return 'xlsx';
            if (String(ansObj?.fileMime || '').includes('wordprocessingml')) return 'docx';
            return 'jpg';
        };

        for (const q of examQuestions) {
            if ((q.question_type || 'MCQ') === 'ARAHAN') continue;

            const ans = answersMap[q.id] || {};
            let uploadedUrl = ans.uploadedUrl || null;

            if (!uploadedUrl && ans.fileDataUrl) {
                const blob = dataUrlToBlob(ans.fileDataUrl);
                const ext = resolveUploadExt(ans);
                const filePath = `jawapan_pelajar/${studentProfile.ic_number}_${activeExam.id}_${q.id}_${Date.now()}.${ext}`;
                const { error: upErr } = await supabaseClient.storage
                    .from('evidens-sas')
                    .upload(filePath, blob, { contentType: ans.fileMime || 'application/octet-stream', upsert: true });

                if (upErr) throw new Error('Gagal memuat naik lampiran jawapan: ' + upErr.message);
                uploadedUrl = supabaseClient.storage.from('evidens-sas').getPublicUrl(filePath).data.publicUrl;
                ans.uploadedUrl = uploadedUrl;
                answersMap[q.id] = ans;
                saveLocalDraft({ immediate: true });
            }

            let outText = ans.answer_text || '';
            if ((q.question_type || 'MCQ') === 'RUBRIK_SKALA') {
                outText = JSON.stringify({
                    _oa_rubric_submission: true,
                    student_note: String(ans.answer_text || '').trim(),
                    extracted_text: String(ans.extractedText || '').slice(0, 12000),
                    file_name: ans.fileName || '',
                    file_mime: ans.fileMime || ''
                });
            } else if (ans.extractedText && !outText.includes('[KANDUNGAN_FAIL]:')) {
                outText = (outText ? outText + '\n\n' : '') + '[KANDUNGAN_FAIL]: ' + String(ans.extractedText).slice(0, 8000);
            }

            itemsPayload.push({
                question_id: q.id,
                selected_option: ans.selected_option || '',
                answer_text: outText,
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
            const srvMsg = String(data?.message || error?.message || 'Ralat menghantar jawapan.');
            // Jika pelayan mengesahkan kertas sebenarnya telah pun diterima sebelum terputus tadi, anggap berjaya
            if (!srvMsg.toLowerCase().includes('telah dihantar') && !srvMsg.toLowerCase().includes('already submitted')) {
                throw new Error(srvMsg);
            }
        }

        // Auto-Marking AI sebaik sahaja pelajar hantar (jika kotak Auto-AI aktif pada kertas)
        const autoAiActive = TPL_REF?.isAutoAiMarkingEnabled ? TPL_REF.isAutoAiMarkingEnabled(activeExam) : true;
        if (autoAiActive) {
            btn.textContent = '🤖 Auto-Marking AI sedang menyemak jawapan...';
            try {
                await runStudentAutoAiGrading(activeExam, examQuestions, itemsPayload);
            } catch (_) {}
        }

        stopOfflineSubmitAutoRetry();
        hideOfflineSubmitBanner();
        setExamInputsLocked(false);
        const finishedExam = activeExam;
        pendingSubmissionState = null;
        await clearLocalDraft(finishedExam);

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
        if (isNetworkError(err)) {
            setExamInputsLocked(true);
            updateAutoSaveIndicator('queued');
            renderOfflineSubmitBanner(err.message);
            startOfflineSubmitAutoRetry();
            btn.textContent = '🔄 Cuba Hantar Semula Kertas Jawapan';
        } else {
            // Ralat bukan rangkaian: benarkan pelajar semak semula jika masih ada masa
            if (reason === 'NORMAL' && examEndTimeMs > Date.now()) {
                pendingSubmissionState = null;
                setExamInputsLocked(false);
                examRunning = true;
                startCountdownTimer();
                startCloudDraftSyncLoop();
            } else {
                setExamInputsLocked(true);
                renderOfflineSubmitBanner(err.message);
                startOfflineSubmitAutoRetry();
            }
            window.alert(err.message);
            btn.textContent = 'Hantar Kertas Jawapan Akhir ✓';
        }
    } finally {
        isSubmitting = false;
        btn.disabled = false;
    }
}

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

// ============================================================================
// ENJIN RAK 3 e-PORTFOLIO v25:
// 1. Auto-Kesan Set 1 (Umum), Set 2 (Core Abilities) & Set 3 (Teknikal NOSS) + Pilihan Tukar Rak
// 2. Papar Kertas Disahkan Merentas Semester Supaya Tiada Kertas Tersorok Di Semester Lain
// 3. Senarai Isi Kandungan Interaktif (Drag & Drop + Anak Panah ▲/▼) -> Auto-Segerak Dengan Buku Fail
// 4. Butang "+" Muat Naik Maklumat Pendaftaran, RPK, CPC, Jadual & Lain-lain (Kalis-Skema)
// ============================================================================

function getLocalCustomDocsKey(ic, sem, pType) {
    return `sas_port_cdocs_${ic}_${sem}_${pType}`;
}

function loadLocalCustomDocs(ic, sem, pType) {
    try {
        const raw = localStorage.getItem(getLocalCustomDocsKey(ic, sem, pType));
        const arr = raw ? JSON.parse(raw) : [];
        return Array.isArray(arr) ? arr : [];
    } catch (_) { return []; }
}

function saveLocalCustomDocs(ic, sem, pType, arr) {
    try {
        localStorage.setItem(getLocalCustomDocsKey(ic, sem, pType), JSON.stringify(arr || []));
        localStorage.setItem('sas_eportfolio_sync_ts', String(Date.now()));
    } catch (_) {}
}

function detectPortfolioTypeForExam(ex = {}) {
    const TPL = window.SAS_PAPER_TEMPLATES;
    const sCode = String(ex.subject_code || '').trim().toUpperCase();
    const pCode = String(ex.paper_code || '').trim().toUpperCase();
    const sName = String(ex.subject_name || '').trim().toUpperCase();

    if (
        (TPL?.isJpkCoreAbilities && TPL.isJpkCoreAbilities(ex)) ||
        sCode.startsWith('NCS') || sCode.includes('Z-009') || pCode.startsWith('Z-009') ||
        /CORE\s*ABILITIES|KEBOLEHAN\s*TERAS/i.test(sName)
    ) {
        return 'CORE_JPK';
    }
    if (sCode.startsWith('U') || pCode.startsWith('U')) {
        return 'UMUM_KBS';
    }
    return 'TEKNIKAL_JPK';
}

function getPortfolioItemDisplayInfo(item) {
    let meta = {};
    const rawSubj = String(item.subject_code || '');
    if (rawSubj.startsWith('__CDOC__:')) {
        try { meta = JSON.parse(rawSubj.slice(9)) || {}; } catch (_) {}
    }
    const isCustom = item._local_custom === true || item.item_kind === 'CUSTOM_DOC' || Boolean(item.custom_title || item.custom_file_url || meta.title || !item.submission_id);

    if (isCustom) {
        const cat = item.custom_category || meta.cat || 'DOKUMEN PORTFOLIO';
        const title = item.custom_title || meta.title || cat;
        const fileUrl = item.custom_file_url || meta.url || '';
        const note = item.custom_note || meta.note || '';
        return {
            isCustom: true,
            badge: cat,
            title,
            subtitle: note ? `${cat} • ${note}` : cat,
            fileUrl
        };
    }

    const sub = item.submissions || {};
    const ex = sub.exams || {};
    const code = ex.subject_code || rawSubj || '-';
    const exTitle = ex.title || 'Kertas Penilaian';
    const pCode = ex.paper_code ? ` (${ex.paper_code})` : '';
    return {
        isCustom: false,
        badge: code,
        title: `${code} — ${exTitle}`,
        subtitle: `${sub.percentage ?? 0}% (${sub.result_label || 'DISAHKAN'})${pCode}`,
        fileUrl: ''
    };
}

function getLocalPortfolioOrder(pType, sem) {
    try {
        const raw = localStorage.getItem(`sas_port_order_${studentProfile?.ic_number}_${sem}_${pType}`);
        return raw ? JSON.parse(raw) : [];
    } catch (_) { return []; }
}

function saveLocalPortfolioOrder(pType, sem, orderedIds) {
    try {
        localStorage.setItem(`sas_port_order_${studentProfile?.ic_number}_${sem}_${pType}`, JSON.stringify(orderedIds));
        localStorage.setItem('sas_eportfolio_sync_ts', String(Date.now()));
    } catch (_) {}
}

function sortPortfolioItemsForBook(items, pType, sem) {
    const localOrd = getLocalPortfolioOrder(pType, sem);
    const rankMap = new Map(localOrd.map((id, idx) => [String(id), idx]));

    return [...items].sort((a, b) => {
        const ar = rankMap.has(String(a.id)) ? rankMap.get(String(a.id)) : null;
        const br = rankMap.has(String(b.id)) ? rankMap.get(String(b.id)) : null;
        if (ar !== null && br !== null && ar !== br) return ar - br;
        const ao = (typeof a.sort_order === 'number' && a.sort_order > 0) ? a.sort_order : null;
        const bo = (typeof b.sort_order === 'number' && b.sort_order > 0) ? b.sort_order : null;
        if (ao !== null && bo !== null && ao !== bo) return ao - bo;
        if (ar !== null) return -1;
        if (br !== null) return 1;
        return new Date(a.filed_at || a.created_at || 0) - new Date(b.filed_at || b.created_at || 0);
    });
}

async function persistNewPortfolioOrder(pType, sem, orderedItems) {
    const ids = orderedItems.map((x) => String(x.id));
    saveLocalPortfolioOrder(pType, sem, ids);

    // Kemas kini juga susunan dokumen tempatan jika ada
    const localDocs = loadLocalCustomDocs(studentProfile.ic_number, sem, pType);
    if (localDocs.length) {
        const rank = new Map(ids.map((id, i) => [id, i + 1]));
        localDocs.forEach((d) => { if (rank.has(String(d.id))) d.sort_order = rank.get(String(d.id)); });
        saveLocalCustomDocs(studentProfile.ic_number, sem, pType, localDocs);
    }

    // Cuba kemas kini sort_order di pangkalan data Supabase
    for (let i = 0; i < orderedItems.length; i++) {
        const it = orderedItems[i];
        it.sort_order = i + 1;
        if (it._local_custom || String(it.id).startsWith('local_cdoc_')) continue;
        const { error } = await supabaseClient
            .from('portfolio_items')
            .update({ sort_order: i + 1 })
            .eq('id', it.id);
        if (error && /sort_order|column/i.test(error.message || '')) break;
    }
}

async function refreshPortfolioInboxBadge() {
    if (!studentProfile) return;
    const [{ data: subs }, { data: filed }] = await Promise.all([
        supabaseClient.from('submissions').select('id, verify_status').eq('student_ic', studentProfile.ic_number).in('verify_status', ['DISAHKAN_PVS', 'DISAHKAN_PPL']),
        supabaseClient.from('portfolio_items').select('submission_id').eq('student_ic', studentProfile.ic_number)
    ]);
    const filedSet = new Set((filed || []).map((f) => f.submission_id).filter(Boolean));
    const unfiledCount = (subs || []).filter((s) => !filedSet.has(s.id)).length;
    const badge = document.getElementById('inbox-badge-count');
    if (badge) {
        badge.textContent = unfiledCount;
        badge.classList.toggle('hidden', unfiledCount === 0);
    }
}

async function loadPortfolioShelfData() {
    if (!studentProfile) return;
    await refreshPortfolioInboxBadge();

    const [{ data: subs }, { data: allFiledItems }] = await Promise.all([
        supabaseClient
            .from('submissions')
            .select('*, exams(title, paper_code, subject_code, subject_name, semester, cover_template, assessment_type, sub_modules)')
            .eq('student_ic', studentProfile.ic_number)
            .order('submitted_at', { ascending: false }),
        supabaseClient
            .from('portfolio_items')
            .select('*, submissions(percentage, result_label, exams(title, paper_code, subject_code, subject_name))')
            .eq('student_ic', studentProfile.ic_number)
    ]);

    const filedSubmissionIds = new Set((allFiledItems || []).map((i) => i.submission_id).filter(Boolean));
    const dbSemFiledItems = (allFiledItems || []).filter((i) => (i.semester || 'Sem 1') === activePortfolioSem);

    // Gabungkan dokumen tambahan tempatan (jika jadual DB belum benarkan submission_id NULL) tanpa duplikasi
    const dbUrls = new Set(dbSemFiledItems.map((i) => getPortfolioItemDisplayInfo(i).fileUrl).filter(Boolean));
    const mergedSemItemsByType = {};
    ['UMUM_KBS', 'CORE_JPK', 'TEKNIKAL_JPK'].forEach((pt) => {
        const fromDb = dbSemFiledItems.filter((i) => i.portfolio_type === pt);
        const fromLocal = loadLocalCustomDocs(studentProfile.ic_number, activePortfolioSem, pt)
            .filter((ld) => !ld.custom_file_url || !dbUrls.has(ld.custom_file_url));
        mergedSemItemsByType[pt] = [...fromDb, ...fromLocal];
    });

    // Kertas yang telah lengkap disahkan PVS/PPD/PPL tetapi belum difailkan (termasuk jika semester kertas berbeza supaya tak terlepas pandang!)
    const allUnfiledVerified = (subs || []).filter((s) =>
        (s.verify_status === 'DISAHKAN_PVS' || s.verify_status === 'DISAHKAN_PPL') && !filedSubmissionIds.has(s.id)
    );
    const readyThisSem = allUnfiledVerified.filter((s) => (s.exams?.semester || activePortfolioSem) === activePortfolioSem);
    const readyOtherSem = allUnfiledVerified.filter((s) => (s.exams?.semester || activePortfolioSem) !== activePortfolioSem);
    const readyToFile = [...readyThisSem, ...readyOtherSem];

    const stillPending = (subs || []).filter((s) =>
        (s.exams?.semester || 'Sem 1') === activePortfolioSem &&
        s.verify_status !== 'DISAHKAN_PVS' && s.verify_status !== 'DISAHKAN_PPL'
    );

    const inboxEl = document.getElementById('portfolio-verified-inbox');
    if (!readyToFile.length) {
        inboxEl.innerHTML = `<div style="font-size:12px;color:#8c6d1f;font-style:italic;margin-top:8px;">Tiada kertas baharu yang menunggu untuk difailkan pada ${escapeHtml(activePortfolioSem)}.</div>`;
    } else {
        inboxEl.innerHTML = '';
        readyToFile.forEach((r) => {
            const ex = r.exams || {};
            const code = ex.subject_code || '';
            const exSem = ex.semester || activePortfolioSem;
            const autoType = detectPortfolioTypeForExam(ex);
            const isOtherSem = exSem !== activePortfolioSem;

            const div = document.createElement('div');
            div.className = 'inbox-item';
            div.innerHTML = `
                <div style="flex:1;min-width:210px;">
                    <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;">
                        <strong style="font-size:13px;">${escapeHtml(code)} — ${escapeHtml(ex.title || 'Penilaian')} (${escapeHtml(ex.paper_code || '-')})</strong>
                        ${isOtherSem ? `<span style="font-size:11px;font-weight:800;background:#dbeafe;color:#1e40af;padding:1px 8px;border-radius:999px;">Kertas ${escapeHtml(exSem)}</span>` : ''}
                    </div>
                    <div style="font-size:12px;color:var(--gh-muted);margin-top:2px;">
                        Markah: <strong>${r.percentage ?? 0}% (${escapeHtml(r.result_label || 'LULUS')})</strong> • ✓ Lengkap Disahkan
                    </div>
                </div>
                <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;">
                    <select class="sel-target-book" style="padding:5px 8px;font-size:12px;font-weight:700;border:1px solid #cbd5e1;border-radius:6px;background:#fff;">
                        <option value="UMUM_KBS" ${autoType === 'UMUM_KBS' ? 'selected' : ''}>📘 Set 1: Subjek Umum</option>
                        <option value="CORE_JPK" ${autoType === 'CORE_JPK' ? 'selected' : ''}>📗 Set 2: Core Abilities</option>
                        <option value="TEKNIKAL_JPK" ${autoType === 'TEKNIKAL_JPK' ? 'selected' : ''}>📙 Set 3: Teknikal (${escapeHtml(studentProfile.course_code || 'NOSS')})</option>
                    </select>
                    <button type="button" class="btn btn-sm btn-primary btn-file-now">📁 Masukkan ke Fail (${escapeHtml(activePortfolioSem)})</button>
                </div>
            `;

            div.querySelector('.btn-file-now').addEventListener('click', async (ev) => {
                const btn = ev.currentTarget;
                const chosenType = div.querySelector('.sel-target-book').value;
                const currentList = mergedSemItemsByType[chosenType] || [];
                btn.disabled = true;
                btn.textContent = '⏳ Memfailkan...';

                let payload = {
                    student_ic: studentProfile.ic_number,
                    submission_id: r.id,
                    portfolio_type: chosenType,
                    semester: activePortfolioSem,
                    subject_code: code,
                    item_kind: 'ASSESSMENT',
                    sort_order: currentList.length + 1
                };

                let insRes = null;
                for (let att = 0; att < 5; att++) {
                    insRes = await supabaseClient.from('portfolio_items').insert(payload).select().maybeSingle();
                    if (!insRes.error) break;
                    const mCol = String(insRes.error.message || '').match(/Could not find the '([^']+)' column/i)
                              || String(insRes.error.message || '').match(/column "([^"]+)" of relation "portfolio_items" does not exist/i);
                    if (mCol && mCol[1] in payload) { delete payload[mCol[1]]; continue; }
                    break;
                }
                if (insRes?.error) {
                    btn.disabled = false;
                    btn.textContent = `📁 Masukkan ke Fail (${activePortfolioSem})`;
                    showAlert('Gagal memfailkan kertas: ' + insRes.error.message);
                    return;
                }
                if (insRes?.data?.id) {
                    const ord = getLocalPortfolioOrder(chosenType, activePortfolioSem);
                    if (!ord.includes(String(insRes.data.id))) {
                        ord.push(String(insRes.data.id));
                        saveLocalPortfolioOrder(chosenType, activePortfolioSem, ord);
                    }
                } else {
                    try { localStorage.setItem('sas_eportfolio_sync_ts', String(Date.now())); } catch (_) {}
                }
                showAlert(`✓ Kertas ${code} telah dimasukkan ke dalam Isi Kandungan Fail (${activePortfolioSem})!`, 'success');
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
                const st = p.verify_status === 'DISAHKAN_PS' ? 'Menunggu PVS/PPD' : 'Menunggu PS/PP';
                return `<span style="display:inline-block;background:#fff;border:1px solid #e5c76b;padding:1px 8px;border-radius:999px;margin:2px;">🔒 ${escapeHtml(p.exams?.subject_code || '')} ${escapeHtml(p.exams?.title || '')} (${st})</span>`;
            }).join(' ');
    }

    // Bina 3 Kad Buku Kulit Keras Lengkap Dengan Senarai Isi Kandungan (Drag & Drop) & Butang "+"
    const bookConfigs = [
        {
            type: 'UMUM_KBS',
            headClass: 'book-head-umum',
            topLeft: 'SET 1 • SUBJEK UMUM',
            topRight: 'LAMPIRAN "D1C(a)"',
            topColor: 'color:#82071e;',
            title: '📘 Fail Kulit Keras Subjek Umum',
            titleColor: '',
            sub: `Pengesahan PS & PVS • ${activePortfolioSem}`,
            btnClass: 'btn-accent',
            btnLabel: '📖 Buka & Selak Buku e-Portfolio'
        },
        {
            type: 'CORE_JPK',
            headClass: 'book-head-core',
            topLeft: 'SET 2 • CORE ABILITIES',
            topRight: 'Z-009 JPK',
            topColor: 'opacity:0.9;',
            title: '📗 Portfolio Core Abilities',
            titleColor: 'color:#fff;',
            sub: `Pengesahan PP & PPD • ${activePortfolioSem}`,
            btnClass: 'btn-outline',
            btnLabel: '📖 Buka Buku Core Abilities'
        },
        {
            type: 'TEKNIKAL_JPK',
            headClass: 'book-head-tek',
            topLeft: 'SET 3 • TEKNIKAL NOSS',
            topRight: studentProfile.course_code || 'NOSS',
            topColor: 'opacity:0.9;',
            title: '📙 Portfolio Pembangunan Kemahiran',
            titleColor: 'color:#fff;',
            sub: `${studentProfile.course_code || 'NOSS'} • ${activePortfolioSem}`,
            btnClass: 'btn-outline',
            btnLabel: '📖 Buka Buku Teknikal'
        }
    ];

    const shelfEl = document.getElementById('portfolio-books-shelf');
    shelfEl.innerHTML = '';
    const semEnc = encodeURIComponent(activePortfolioSem);

    bookConfigs.forEach((cfg) => {
        const rawList = mergedSemItemsByType[cfg.type] || [];
        let orderedList = sortPortfolioItemsForBook(rawList, cfg.type, activePortfolioSem);

        const card = document.createElement('div');
        card.className = 'book-card';
        card.innerHTML = `
            <div>
                <div class="${cfg.headClass}">
                    <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:800;${cfg.topColor}">
                        <span>${escapeHtml(cfg.topLeft)}</span><span>${escapeHtml(cfg.topRight)}</span>
                    </div>
                    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-top:6px;">
                        <div>
                            <h3 style="margin:0 0 2px;font-size:15px;${cfg.titleColor}">${cfg.title}</h3>
                            <div style="font-size:12px;opacity:0.86;">${escapeHtml(cfg.sub)}</div>
                        </div>
                        <button type="button" class="btn-plus-doc" title="Klik + untuk muat naik Maklumat Pendaftaran, RPK, Jadual atau Dokumen Lain">+ Tambah</button>
                    </div>
                </div>
                <div class="panel-body">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                        <strong style="font-size:12.5px;">📑 Isi Kandungan Fail (${orderedList.length} Item)</strong>
                        <button type="button" class="btn btn-sm btn-outline btn-add-extra-inline" style="padding:2px 8px;font-size:11px;">+ Muat Naik Maklumat</button>
                    </div>
                    <div style="font-size:11px;color:var(--gh-muted);margin-top:2px;">
                        Seret <strong>⠿</strong> atau klik <strong>▲ ▼</strong> untuk susun urutan halaman dalam buku fail.
                    </div>
                    <div class="toc-list-wrap"></div>
                </div>
            </div>
            <div style="padding:0 16px 16px;">
                <a href="eportfolio.html?sem=${semEnc}&type=${cfg.type}&v=46" target="_blank" class="btn ${cfg.btnClass}" style="width:100%;box-sizing:border-box;">
                    ${cfg.btnLabel}
                </a>
            </div>
        `;

        card.querySelector('.btn-plus-doc').addEventListener('click', () => openCustomDocModal(cfg.type));
        card.querySelector('.btn-add-extra-inline').addEventListener('click', () => openCustomDocModal(cfg.type));

        const tocWrap = card.querySelector('.toc-list-wrap');

        const renderTocRows = () => {
            tocWrap.innerHTML = '';
            if (!orderedList.length) {
                tocWrap.innerHTML = `
                    <div style="padding:14px 10px;border:1px dashed #cbd5e1;border-radius:7px;text-align:center;font-size:11.5px;color:#64748b;margin-top:4px;">
                        Belum ada kandungan difailkan.<br>Klik <strong>+ Tambah</strong> untuk muat naik Maklumat Pendaftaran / RPK, atau masukkan kertas yang telah disahkan dari Peti Masuk di atas.
                    </div>`;
                return;
            }

            let dragIdx = null;
            orderedList.forEach((item, idx) => {
                const info = getPortfolioItemDisplayInfo(item);
                const row = document.createElement('div');
                row.className = 'toc-row-item';
                row.draggable = true;
                row.innerHTML = `
                    <span class="toc-drag-grip" title="Seret naik / turun untuk ubah susunan dalam buku fail">⠿</span>
                    <span class="toc-num-badge">${idx + 1}</span>
                    <div style="flex:1;min-width:0;">
                        <div style="font-weight:700;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" title="${escapeHtml(info.title)}">
                            ${info.isCustom ? '📎 ' : '📄 '}${escapeHtml(info.title)}
                        </div>
                        <div style="font-size:10.5px;color:#64748b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                            ${escapeHtml(info.subtitle)}
                        </div>
                    </div>
                    <div style="display:flex;align-items:center;gap:3px;flex-shrink:0;">
                        ${info.fileUrl ? `<a href="${escapeHtml(info.fileUrl)}" target="_blank" rel="noopener" class="toc-arrow-btn" title="Buka Fail Lampiran" style="text-decoration:none;">↗</a>` : ''}
                        <button type="button" class="toc-arrow-btn btn-up" ${idx === 0 ? 'disabled' : ''} title="Naikkan ke atas">▲</button>
                        <button type="button" class="toc-arrow-btn btn-dn" ${idx === orderedList.length - 1 ? 'disabled' : ''} title="Turunkan ke bawah">▼</button>
                        <button type="button" class="toc-arrow-btn btn-rm" title="Keluarkan daripada fail" style="color:#cf222e;border-color:#fecaca;">✕</button>
                    </div>
                `;

                const moveItem = async (fromI, toI) => {
                    if (fromI === toI || toI < 0 || toI >= orderedList.length) return;
                    const [moved] = orderedList.splice(fromI, 1);
                    orderedList.splice(toI, 0, moved);
                    renderTocRows();
                    await persistNewPortfolioOrder(cfg.type, activePortfolioSem, orderedList);
                };

                row.querySelector('.btn-up').addEventListener('click', () => moveItem(idx, idx - 1));
                row.querySelector('.btn-dn').addEventListener('click', () => moveItem(idx, idx + 1));
                row.querySelector('.btn-rm').addEventListener('click', async () => {
                    const msg = info.isCustom
                        ? `Padam dokumen "${info.title}" daripada fail portfolio ini?`
                        : `Keluarkan kertas "${info.title}" kembali ke Peti Masuk?`;
                    if (!window.confirm(msg)) return;
                    if (item._local_custom || String(item.id).startsWith('local_cdoc_')) {
                        const curLocal = loadLocalCustomDocs(studentProfile.ic_number, activePortfolioSem, cfg.type)
                            .filter((d) => String(d.id) !== String(item.id));
                        saveLocalCustomDocs(studentProfile.ic_number, activePortfolioSem, cfg.type, curLocal);
                    } else {
                        await supabaseClient.from('portfolio_items').delete().eq('id', item.id);
                    }
                    const nextOrd = getLocalPortfolioOrder(cfg.type, activePortfolioSem).filter((id) => id !== String(item.id));
                    saveLocalPortfolioOrder(cfg.type, activePortfolioSem, nextOrd);
                    await loadPortfolioShelfData();
                });

                row.addEventListener('dragstart', (e) => {
                    dragIdx = idx;
                    row.classList.add('is-dragging');
                    e.dataTransfer.effectAllowed = 'move';
                });
                row.addEventListener('dragend', () => {
                    dragIdx = null;
                    row.classList.remove('is-dragging');
                    tocWrap.querySelectorAll('.toc-row-item').forEach((el) => el.classList.remove('drag-over-top', 'drag-over-bot'));
                });
                row.addEventListener('dragover', (e) => {
                    if (dragIdx === null || dragIdx === idx) return;
                    e.preventDefault();
                    const rect = row.getBoundingClientRect();
                    const isTop = (e.clientY - rect.top) < rect.height / 2;
                    row.classList.toggle('drag-over-top', isTop);
                    row.classList.toggle('drag-over-bot', !isTop);
                });
                row.addEventListener('dragleave', () => row.classList.remove('drag-over-top', 'drag-over-bot'));
                row.addEventListener('drop', async (e) => {
                    e.preventDefault();
                    row.classList.remove('drag-over-top', 'drag-over-bot');
                    if (dragIdx === null || dragIdx === idx) return;
                    const rect = row.getBoundingClientRect();
                    const dropBefore = (e.clientY - rect.top) < rect.height / 2;
                    let targetI = dropBefore ? idx : idx + 1;
                    if (dragIdx < targetI) targetI -= 1;
                    const fromI = dragIdx;
                    dragIdx = null;
                    await moveItem(fromI, targetI);
                });

                tocWrap.appendChild(row);
            });
        };

        renderTocRows();
        shelfEl.appendChild(card);
    });
}

// Pengawal Modal "+" Tambah Maklumat / Dokumen Portfolio (Maklumat Pendaftaran, RPK, CPC, dll.)
function openCustomDocModal(defaultBookType = 'UMUM_KBS') {
    document.getElementById('cdoc-book-type').value = defaultBookType;
    document.getElementById('cdoc-category').value = 'MAKLUMAT PENDAFTARAN';
    document.getElementById('cdoc-title').value = 'Maklumat Pendaftaran Pelajar';
    document.getElementById('cdoc-file-inp').value = '';
    document.getElementById('cdoc-gdrive-url').value = '';
    document.getElementById('cdoc-note').value = '';
    document.getElementById('cdoc-err-msg').classList.add('hidden');
    document.getElementById('custom-doc-modal').classList.remove('hidden');
}

document.getElementById('cdoc-category')?.addEventListener('change', (e) => {
    const mapTitle = {
        'MAKLUMAT PENDAFTARAN': 'Maklumat Pendaftaran Pelajar',
        'REKOD PENILAIAN KUMULATIF (RPK)': `Rekod Penilaian Kumulatif (RPK) — ${activePortfolioSem}`,
        'CARTA PROFIL KOMPETENSI (CPC)': `Carta Profil Kompetensi (${studentProfile?.course_code || 'NOSS'})`,
        'JADUAL WAKTU LATIHAN': `Jadual Waktu Latihan — ${activePortfolioSem}`,
        'SLIP KEPUTUSAN / TRANSKRIP': `Slip Keputusan Penilaian — ${activePortfolioSem}`,
        'SURAT / SIJIL SOKONGAN': 'Surat Pengesahan / Sijil Sokongan',
        'LAIN-LAIN DOKUMEN': ''
    };
    const tInp = document.getElementById('cdoc-title');
    if (tInp && mapTitle[e.target.value] !== undefined) tInp.value = mapTitle[e.target.value];
});

document.getElementById('btn-close-cdoc')?.addEventListener('click', () => document.getElementById('custom-doc-modal').classList.add('hidden'));
document.getElementById('btn-cancel-cdoc')?.addEventListener('click', () => document.getElementById('custom-doc-modal').classList.add('hidden'));

document.getElementById('btn-save-cdoc')?.addEventListener('click', async () => {
    if (!studentProfile) return;
    const bookType = document.getElementById('cdoc-book-type').value;
    const category = document.getElementById('cdoc-category').value;
    const title = document.getElementById('cdoc-title').value.trim();
    const file = document.getElementById('cdoc-file-inp').files?.[0];
    const gdriveUrl = document.getElementById('cdoc-gdrive-url').value.trim();
    const note = document.getElementById('cdoc-note').value.trim();
    const errEl = document.getElementById('cdoc-err-msg');

    const showErr = (m) => { errEl.textContent = m; errEl.classList.remove('hidden'); };
    if (!title) { showErr('Sila masukkan Tajuk Dalam Isi Kandungan Fail.'); return; }
    if (!file && !gdriveUrl) { showErr('Sila pilih fail dokumen (PDF/Gambar/Word/Excel) atau masukkan pautan Google Drive.'); return; }

    const btn = document.getElementById('btn-save-cdoc');
    btn.disabled = true;
    btn.textContent = '⏳ Memuat naik dokumen...';

    try {
        let finalUrl = gdriveUrl;
        let finalMime = 'text/uri-list';

        if (file) {
            let uploadBlob = file;
            finalMime = file.type || 'application/octet-stream';
            let ext = (file.name.split('.').pop() || 'pdf').toLowerCase();

            if (finalMime.startsWith('image/')) {
                const { dataUrl } = await compressImageToDataUrl(file, 1500, 0.84);
                uploadBlob = dataUrlToBlob(dataUrl);
                finalMime = 'image/jpeg';
                ext = 'jpg';
            }
            const safePath = `portfolio_pelajar/${studentProfile.ic_number}_${activePortfolioSem.replace(/\s+/g, '')}_${Date.now()}.${ext}`;
            const { error: stErr } = await supabaseClient.storage
                .from('evidens-sas')
                .upload(safePath, uploadBlob, { contentType: finalMime, upsert: true });
            if (stErr) throw new Error('Gagal memuat naik fail ke storan: ' + stErr.message);
            finalUrl = supabaseClient.storage.from('evidens-sas').getPublicUrl(safePath).data.publicUrl;
        }

        const packedFallbackCode = '__CDOC__:' + JSON.stringify({ cat: category, title, url: finalUrl, mime: finalMime, note });

        let payload = {
            student_ic: studentProfile.ic_number,
            submission_id: null,
            portfolio_type: bookType,
            semester: activePortfolioSem,
            subject_code: packedFallbackCode,
            item_kind: 'CUSTOM_DOC',
            custom_category: category,
            custom_title: title,
            custom_file_url: finalUrl,
            custom_file_mime: finalMime,
            custom_note: note || null,
            sort_order: 1
        };

        let insRes = null;
        for (let att = 0; att < 8; att++) {
            insRes = await supabaseClient.from('portfolio_items').insert(payload).select().maybeSingle();
            if (!insRes.error) break;
            const msg = String(insRes.error.message || '');
            const mCol = msg.match(/Could not find the '([^']+)' column/i)
                      || msg.match(/column "([^"]+)" of relation "portfolio_items" does not exist/i);
            if (mCol && mCol[1] in payload) { delete payload[mCol[1]]; continue; }
            break;
        }

        let newItemId = insRes?.data?.id ? String(insRes.data.id) : '';
        if (insRes?.error) {
            // Sandaran Kalis-Ralat: Jika kekangan NOT NULL submission_id di DB belum dibuka, simpan metadata dokumen dalam storan pelayar supaya tetap muncul dalam fail!
            const localId = `local_cdoc_${Date.now()}`;
            const localList = loadLocalCustomDocs(studentProfile.ic_number, activePortfolioSem, bookType);
            localList.unshift({
                id: localId,
                _local_custom: true,
                student_ic: studentProfile.ic_number,
                portfolio_type: bookType,
                semester: activePortfolioSem,
                subject_code: packedFallbackCode,
                item_kind: 'CUSTOM_DOC',
                custom_category: category,
                custom_title: title,
                custom_file_url: finalUrl,
                custom_file_mime: finalMime,
                custom_note: note || null,
                created_at: new Date().toISOString()
            });
            saveLocalCustomDocs(studentProfile.ic_number, activePortfolioSem, bookType, localList);
            newItemId = localId;
        }

        if (newItemId) {
            // Letakkan dokumen seperti Maklumat Pendaftaran / RPK di bahagian hadapan jika ia kategori pendaftaran/RPK, atau di hujung jika lain-lain
            const ord = getLocalPortfolioOrder(bookType, activePortfolioSem).filter((id) => id !== newItemId);
            if (['MAKLUMAT PENDAFTARAN', 'REKOD PENILAIAN KUMULATIF (RPK)', 'CARTA PROFIL KOMPETENSI (CPC)'].includes(category)) {
                ord.unshift(newItemId);
            } else {
                ord.push(newItemId);
            }
            saveLocalPortfolioOrder(bookType, activePortfolioSem, ord);
        }

        document.getElementById('custom-doc-modal').classList.add('hidden');
        showAlert(`✓ "${title}" berjaya dimasukkan ke dalam Isi Kandungan Fail!`, 'success');
        await loadPortfolioShelfData();
    } catch (err) {
        showErr(err.message || 'Ralat menyimpan dokumen.');
    } finally {
        btn.disabled = false;
        btn.textContent = '💾 Simpan & Masukkan ke Kandungan Fail';
    }
});

// Auto-segar Rak e-Portfolio jika pelajar mengubah susunan kandungan dari tab buku eportfolio.html
window.addEventListener('storage', (e) => {
    if (e.key === 'sas_eportfolio_sync_ts' && !document.getElementById('subview-portfolio')?.classList.contains('hidden')) {
        loadPortfolioShelfData();
    }
});

document.getElementById('btn-ty-home').addEventListener('click', async () => {
    showMainView(viewList);
    await loadAvailableExams();
    await refreshPortfolioInboxBadge();
});

async function handleLogout() {
    if (timerInterval) clearInterval(timerInterval);
    stopCloudDraftSyncLoop();
    stopOfflineSubmitAutoRetry();
    await supabaseClient.auth.signOut();
    window.location.replace('index.html');
}

document.getElementById('btn-logout').addEventListener('click', handleLogout);
document.getElementById('btn-ty-logout').addEventListener('click', handleLogout);

document.addEventListener('DOMContentLoaded', initStudent);
