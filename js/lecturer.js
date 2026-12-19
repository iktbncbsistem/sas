// js/lecturer.js (v31 - Save As / Salin Set Baru +  Multi-Peranan PS/PP/PVS/PPD/PPL + Penugasan Kumpulan Pelajar + Laci Tindakan PS/PP)
// Polyfill Kalis-Cache Multi-Peranan (Memastikan fungsi v32 sentiasa wujud walaupun pelayar cache paper-templates.js lama)
(function ensureMultiRoleTemplatesPolyfill() {
    window.SAS_PAPER_TEMPLATES = window.SAS_PAPER_TEMPLATES || {};
    const T = window.SAS_PAPER_TEMPLATES;
    if (typeof T.unpackProfileRoles === 'function' && Number(T.VERSION) >= 34) return;

    const PPL_META_REGEX = /\s*\[\[PPL_META:(\{[\s\S]*?\})\]\]\s*$/;
    T.ROLE_CATALOG = T.ROLE_CATALOG || [
        { code: 'STUDENT', short: 'Pelajar', label: 'Pelajar', badgeBg: '#f1f5f9', badgeColor: '#475569', badgeBorder: '#cbd5e1' },
        { code: 'PS', short: 'PS', label: 'Pengajar Subjek (PS)', badgeBg: '#ddf4ff', badgeColor: '#0969da', badgeBorder: '#80ccff' },
        { code: 'PP', short: 'PP', label: 'Pegawai Penilai (PP)', badgeBg: '#e0f2fe', badgeColor: '#0369a1', badgeBorder: '#7dd3fc' },
        { code: 'PVS', short: 'PVS', label: 'Pegawai Verifikasi Subjek (PVS)', badgeBg: '#dafbe1', badgeColor: '#1a7f37', badgeBorder: '#82e596' },
        { code: 'PPD', short: 'PPD', label: 'Pegawai Pengesah Dalaman (PPD)', badgeBg: '#ecfdf5', badgeColor: '#047857', badgeBorder: '#6ee7b7' },
        { code: 'PPL', short: 'PPL', label: 'Pegawai Pengesah Luaran (PPL)', badgeBg: '#fff8c5', badgeColor: '#9a6700', badgeBorder: '#e3b341' },
        { code: 'ADMIN', short: 'Admin', label: 'Admin Sistem', badgeBg: '#fbefff', badgeColor: '#8250df', badgeBorder: '#d8b9ff' }
    ];
    function normRole(raw) {
        const u = String(raw || '').trim().toUpperCase();
        if (!u) return '';
        if (u === 'ADMIN' || u === 'PENTADBIR') return 'ADMIN';
        if (u === 'STUDENT' || u === 'PELAJAR' || u === 'CALON') return 'STUDENT';
        if (u === 'PS' || u === 'PENGAJAR SUBJEK') return 'PS';
        if (u === 'PP' || u === 'PEGAWAI PENILAI') return 'PP';
        if (u === 'PVS' || u === 'PEGAWAI VERIFIKASI SUBJEK') return 'PVS';
        if (u === 'PPD' || u === 'PEGAWAI PENGESAH DALAMAN') return 'PPD';
        if (u === 'PPL' || u === 'PEGAWAI PENGESAH LUARAN') return 'PPL';
        if (u === 'LECTURER' || u === 'PENGAJAR') return 'LECTURER_LEGACY';
        return '';
    }
    T.cleanAssignedSubjects = T.cleanAssignedSubjects || function(rawSubs) {
        return Array.isArray(rawSubs) ? rawSubs.filter((x) => !(x && typeof x === 'object' && x._sas_meta)) : [];
    };
    function normVer(rawObj) {
        let src = rawObj;
        if (typeof src === 'string' && src.trim()) { try { src = JSON.parse(src); } catch (_) { src = {}; } }
        if (!src || typeof src !== 'object') src = {};
        const nl = (arr) => Array.isArray(arr) ? [...new Set(arr.map((x) => String(x || '').trim()).filter(Boolean))] : [];
        return { PVS: nl(src.PVS || src.pvs), PPD: nl(src.PPD || src.ppd), PPL: nl(src.PPL || src.ppl) };
    }
    T.extractOfficialStampUrl = T.extractOfficialStampUrl || function(profile = {}) {
        if (!profile || typeof profile !== 'object') return '';
        if (typeof profile.official_stamp_url === 'string' && profile.official_stamp_url.trim()) return profile.official_stamp_url.trim();
        const emb = Array.isArray(profile.assigned_subjects) ? profile.assigned_subjects.find((x) => x && typeof x === 'object' && x._sas_meta) : null;
        return (emb && typeof emb.official_stamp_url === 'string') ? emb.official_stamp_url.trim() : '';
    };
    T.packSubjectsWithRoleMeta = function(cleanSubjectsArr, rolesArr, verifierAssignmentsObj, extraMetaObj = {}) {
        const base = T.cleanAssignedSubjects(cleanSubjectsArr);
        const existingMeta = Array.isArray(cleanSubjectsArr) ? (cleanSubjectsArr.find((x) => x && typeof x === 'object' && x._sas_meta) || {}) : {};
        const normRoles = [...new Set((rolesArr || []).map(normRole).filter((r) => r && r !== 'LECTURER_LEGACY'))];
        const nextMeta = { _sas_meta: true, roles: normRoles, verifier_assignments: normVer(verifierAssignmentsObj), updated_at: new Date().toISOString() };
        const stampVal = (extraMetaObj && 'official_stamp_url' in extraMetaObj) ? String(extraMetaObj.official_stamp_url || '').trim() : String(existingMeta.official_stamp_url || '').trim();
        if (stampVal) nextMeta.official_stamp_url = stampVal;
        return [...base, nextMeta];
    };
    T.deriveLegacyBaseRole = T.deriveLegacyBaseRole || function(rolesArr) {
        const set = new Set((rolesArr || []).map((r) => String(r || '').toUpperCase()));
        if (set.has('ADMIN')) return 'admin';
        if (set.has('PS') || set.has('PP')) return 'lecturer';
        if (set.has('PVS') || set.has('PPD') || set.has('PPL')) return 'pvs';
        return 'student';
    };
    T.unpackProfileRoles = T.unpackProfileRoles || function(profile = {}) {
        const embedded = Array.isArray(profile?.assigned_subjects) ? (profile.assigned_subjects.find((x) => x && typeof x === 'object' && x._sas_meta) || null) : null;
        let rawRoles = profile?.roles;
        if (typeof rawRoles === 'string' && rawRoles.trim()) {
            try { rawRoles = JSON.parse(rawRoles); } catch (_) { rawRoles = rawRoles.split(',').map((s) => s.trim()); }
        }
        let explicitRoles = [];
        const srcRoles = (Array.isArray(rawRoles) && rawRoles.length > 0) ? rawRoles : (Array.isArray(embedded?.roles) ? embedded.roles : []);
        srcRoles.forEach((r) => {
            const c = normRole(r);
            if (c === 'LECTURER_LEGACY') explicitRoles.push('PS', 'PP');
            else if (c) explicitRoles.push(c);
        });
        let isLegacyLecturer = false;
        if (!explicitRoles.length) {
            const base = normRole(profile?.role);
            if (base === 'LECTURER_LEGACY') { explicitRoles = ['PS', 'PP']; isLegacyLecturer = true; }
            else if (base) explicitRoles = [base];
            else explicitRoles = ['STUDENT'];
        }
        const roles = [...new Set(explicitRoles)];
        const hasColAssign = profile?.verifier_assignments && typeof profile.verifier_assignments === 'object' && Object.keys(profile.verifier_assignments).length > 0;
        const verifierAssignments = normVer(hasColAssign ? profile.verifier_assignments : (embedded?.verifier_assignments || {}));
        const hasRole = (code) => roles.includes(String(code || '').toUpperCase());
        const isAdmin = hasRole('ADMIN');
        const isStaff = isAdmin || hasRole('PS') || hasRole('PP') || hasRole('PVS') || hasRole('PPD') || hasRole('PPL');
        const canTeach = isAdmin || hasRole('PS') || hasRole('PP');
        const canVerifyInternal = isAdmin || hasRole('PVS') || hasRole('PPD');
        const canVerifyExternal = isAdmin || hasRole('PPL');
        const orderedRoles = ['ADMIN', 'PS', 'PP', 'PVS', 'PPD', 'PPL', 'STUDENT'].filter((c) => roles.includes(c));
        const badgeText = isLegacyLecturer ? 'PS/PP' : orderedRoles.map((c) => (c === 'ADMIN' ? 'Admin' : (c === 'STUDENT' ? 'Pelajar' : c))).join(' • ');
        return { roles: orderedRoles, isLegacyLecturer, verifierAssignments, isAdmin, isStaff, canTeach, canVerifyInternal, canVerifyExternal, hasRole, badgeText: badgeText || 'PS', legacyBaseRole: T.deriveLegacyBaseRole(orderedRoles) };
    };
    T.getExamRolePair = function(exam = {}) {
        const sCodeCompact = String(exam?.subject_code || '').trim().toUpperCase().replace(/\s+/g, '');
        const sName = String(exam?.subject_name || '').trim().toUpperCase();
        const pCode = String(exam?.paper_code || '').trim().toUpperCase();
        const codeKey = sCodeCompact || (pCode.split('/')[0] || '').replace(/\s+/g, '');
        const tplUp = String(exam?.cover_template || '').trim().toUpperCase();
        if ((typeof T.isJpkCoreAbilities === 'function' && T.isJpkCoreAbilities(exam)) || /^NCS|^Z-?009|^CA0/i.test(codeKey) || /^Z-?009/i.test(pCode) || /CORE\s*ABILITIES|KEBOLEHAN\s*TERAS/i.test(sName)) {
            return { stage1Code: 'PP', stage1Full: 'Pegawai Penilai (PP)', stage2Code: 'PPD', stage2Full: 'Pegawai Pengesah Dalaman (PPD)', stage3Code: 'PPL', stage3Full: 'Pegawai Pengesah Luaran (PPL)', category: 'Core Abilities', isUmumStream: false };
        }
        if (codeKey.startsWith('U') || pCode.startsWith('U') || (!codeKey && (tplUp.startsWith('UMUM_') || /SAINS\s*KEJURUTERAAN|ENGINEERING\s*SCIENCE|MATEMATIK|MATHEMATICS|LUKISAN\s*KEJURUTERAAN|ENGINEERING\s*DRAWING|BAHASA\s*INGGERIS|PENDIDIKAN\s*ISLAM|PENGETAHUAN\s*ISLAM|PENDIDIKAN\s*MORAL|KEPIMPINAN|KEUSAHAWANAN|APLIKASI\s*KOMPUTER|BINA\s*INSAN|SUBJEK\s*UMUM/i.test(sName)))) {
            return { stage1Code: 'PS', stage1Full: 'Pengajar Subjek (PS)', stage2Code: 'PVS', stage2Full: 'Pegawai Verifikasi Subjek (PVS)', stage3Code: null, stage3Full: '', category: 'Subjek Umum', isUmumStream: true };
        }
        return { stage1Code: 'PP', stage1Full: 'Pegawai Penilai (PP)', stage2Code: 'PPD', stage2Full: 'Pegawai Pengesah Dalaman (PPD)', stage3Code: 'PPL', stage3Full: 'Pegawai Pengesah Luaran (PPL)', category: 'Subjek Teknikal', isUmumStream: false };
    };
    T.isVerifierAssignedToGroup = T.isVerifierAssignedToGroup || function(profileOrUnpacked, verifierRoleCode, groupId) {
        if (!groupId) return false;
        const up = profileOrUnpacked?.roles ? profileOrUnpacked : T.unpackProfileRoles(profileOrUnpacked);
        if (up.isAdmin) return true;
        const rCode = String(verifierRoleCode || '').toUpperCase();
        if (!up.hasRole(rCode)) return false;
        const list = up.verifierAssignments?.[rCode] || [];
        return list.includes('*') || list.includes('ALL') || list.some((id) => String(id) === String(groupId));
    };
    T.isVerifierAssignedToExam = T.isVerifierAssignedToExam || function(profileOrUnpacked, verifierRoleCode, exam) {
        const up = profileOrUnpacked?.roles ? profileOrUnpacked : T.unpackProfileRoles(profileOrUnpacked);
        if (up.isAdmin) return true;
        const rCode = String(verifierRoleCode || '').toUpperCase();
        if (!up.hasRole(rCode)) return false;
        const list = up.verifierAssignments?.[rCode] || [];
        if (list.includes('*') || list.includes('ALL')) return true;
        const targetIds = (typeof T.extractTargetGroupIds === 'function') ? T.extractTargetGroupIds(exam) : [exam?.group_id].filter(Boolean);
        return targetIds.some((gid) => list.some((aid) => String(aid) === String(gid)));
    };
    T.stripPplMetaFromComment = T.stripPplMetaFromComment || ((raw) => String(raw || '').replace(PPL_META_REGEX, '').trim());
    T.extractPplMeta = T.extractPplMeta || function(sub = {}) {
        if (sub?.ppl_verified_at || sub?.ppl_id) return { verified: Boolean(sub.ppl_verified_at), ppl_id: sub.ppl_id || null, ppl_verified_at: sub.ppl_verified_at || null, ppl_comment: sub.ppl_comment || '', ppl_name: sub.ppl_name || '' };
        const m = String(sub?.ps_comment || '').match(PPL_META_REGEX);
        if (m) { try { const o = JSON.parse(m[1]); return { verified: Boolean(o.ppl_at), ppl_id: o.ppl_id || null, ppl_verified_at: o.ppl_at || null, ppl_comment: o.ppl_comment || '', ppl_name: o.ppl_name || '' }; } catch (_) {} }
        return { verified: false, ppl_id: null, ppl_verified_at: null, ppl_comment: '', ppl_name: '' };
    };
    T.encodeCommentWithPplMeta = T.encodeCommentWithPplMeta || function(cleanPsComment, pplMetaObj) {
        const base = T.stripPplMetaFromComment(cleanPsComment);
        if (!pplMetaObj || !pplMetaObj.ppl_at) return base;
        return `${base}${base ? ' ' : ''}[[PPL_META:${JSON.stringify(pplMetaObj)}]]`;
    };
})();
const SEMESTERS = ['Sem 1', 'Sem 2', 'Sem 3', 'Sem 4', 'Sem 5', 'Sem 6'];

const authGuard = document.getElementById('auth-guard');
const lecturerApp = document.getElementById('lecturer-app');
const globalAlert = document.getElementById('global-alert');

let currentUserId = null;
let userRole = 'lecturer';
let staffAuth = {
    roles: ['PS', 'PP'],
    isLegacyLecturer: true,
    verifierAssignments: { PVS: [], PPD: [], PPL: [] },
    isAdmin: false,
    isStaff: true,
    canTeach: true,
    canVerifyInternal: false,
    canVerifyExternal: false,
    hasRole: (c) => ['PS', 'PP'].includes(String(c || '').toUpperCase()),
    badgeText: 'PS',
    legacyBaseRole: 'lecturer'
};
let staffProfile = {
    email: '',
    id_type: 'MYKAD',
    ic_number: '',
    salutation: 'Encik',
    full_name: '',
    gender: 'Lelaki',
    race: 'Melayu',
    religion: 'Islam',
    nationality: 'Malaysia',
    avatar_url: '',
    assigned_subjects: [],
    job_title: 'PENGAJAR SUBJEK',
    signature_url: '',
    official_stamp_url: ''
};
let draftAssignedSubjects = [];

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

let activeGradingSub = null;
let activeGradingExam = null;
let activeGradingAnswers = [];
let activeGradingAllQuestions = [];
let activeGradingStaffMap = {};
let activeGradingMode = 'PS';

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

function richFmt(str) {
    if (window.SAS_PAPER_TEMPLATES?.renderRichTextHtml) {
        return window.SAS_PAPER_TEMPLATES.renderRichTextHtml(str);
    }
    return escapeHtml(str);
}

function extractSubjectCode(label) {
    const clean = String(label || '').trim().toUpperCase();
    const m = clean.match(/^([A-Z]{2,5}\s*\d{3,5})/);
    return m ? m[1].replace(/\s+/g, ' ') : clean;
}

function maskIc(ic) {
    if (!ic) return '-';
    if (showFullPii) return ic;
    const clean = String(ic).replace(/[^0-9]/g, '');
    if (clean.length < 6) return '****';
    return `${clean.slice(0, 6)}-**-${clean.slice(-2)}`;
}

// Pengesahan No. Kad Pengenalan Rasmi Malaysia (12 angka: YYMMDD + Kod Negeri JPN + 4 angka)
function validateMyKad(rawIc) {
    const ic = String(rawIc || '').replace(/[^0-9]/g, '');
    if (ic.length !== 12) {
        return { ok: false, message: 'No. Kad Pengenalan mesti tepat 12 angka (format: YYMMDDPB####).' };
    }

    const yy = parseInt(ic.slice(0, 2), 10);
    const mm = parseInt(ic.slice(2, 4), 10);
    const dd = parseInt(ic.slice(4, 6), 10);
    const pb = ic.slice(6, 8);

    if (mm < 1 || mm > 12) {
        return { ok: false, message: `Kod bulan tidak sah (${ic.slice(2, 4)}). Mesti antara 01 hingga 12.` };
    }

    const currentYY = new Date().getFullYear() % 100;
    const fullYear = yy <= currentYY ? 2000 + yy : 1900 + yy;
    const maxDay = new Date(fullYear, mm, 0).getDate();
    if (dd < 1 || dd > maxDay) {
        return { ok: false, message: `Kod hari tidak sah (${ic.slice(4, 6)}) bagi bulan ${ic.slice(2, 4)}/${fullYear}.` };
    }

    const validPb = new Set([
        '01','02','03','04','05','06','07','08','09','10','11','12','13','14','15','16',
        '21','22','23','24','25','26','27','28','29','30','31','32','33','34','35','36',
        '37','38','39','40','41','42','43','44','45','46','47','48','49','50','51','52',
        '53','54','55','56','57','58','59','60','61','62','63','64','65','66','67','68',
        '71','72','74','75','76','77','78','79','82','83','84','85','86','87','88','89',
        '90','91','92','93','98','99'
    ]);
    if (!validPb.has(pb)) {
        return { ok: false, message: `Kod negeri/tempat lahir (${pb}) tidak sah mengikut peraturan JPN.` };
    }

    return { ok: true, ic };
}

// Pengira Automatik Markah Matching
function computeMatchingScore(q, ans) {
    const maxM = Number(q?.marks) || 1;
    const keyPairs = Array.isArray(q?.matching_pairs) ? q.matching_pairs : [];
    if (!keyPairs.length) return Number(ans?.marks_awarded || 0);

    let sPairs = {};
    try { sPairs = JSON.parse(ans?.answer_text || '{}') || {}; } catch (_) {}

    let correctCount = 0;
    keyPairs.forEach((kp) => {
        const chosen = String(sPairs[kp.left] || '').trim().toUpperCase();
        const expected = String(kp.right || '').trim().toUpperCase();
        if (chosen && expected && chosen === expected) correctCount++;
    });
    return Number(((correctCount / keyPairs.length) * maxM).toFixed(2));
}

// Auto-semak Isian Pendek (Fill in the Blank) tanpa kira huruf besar/kecil
function computeShortTextScore(q, ans) {
    const maxM = Number(q?.marks) || 1;
    const rubric = String(q?.rubric || '').trim().toLowerCase();
    const studentAns = String(ans?.answer_text || '').trim().toLowerCase();
    if (!rubric || !studentAns) return Number(ans?.marks_awarded || 0);
    const accepted = rubric.split(/[|/]/).map((s) => s.trim()).filter(Boolean);
    return accepted.includes(studentAns) ? maxM : Number(ans?.marks_awarded || 0);
}

async function initLecturer() {
    const { data: { session } } = await supabaseClient.auth.getSession();
    if (!session) { window.location.replace('index.html'); return; }

    currentUserId = session.user.id;
    let res = await supabaseClient
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .single();

    const profile = res.data;
    const TPL = window.SAS_PAPER_TEMPLATES;
    staffAuth = TPL?.unpackProfileRoles ? TPL.unpackProfileRoles(profile || {}) : staffAuth;

    if (res.error || !profile || !staffAuth.isStaff) {
        window.location.replace('index.html');
        return;
    }

    const acctStatus = String(profile.account_status || profile.status || 'Aktif').trim().toLowerCase();
    if (profile.is_blocked === true || acctStatus === 'tidak aktif' || acctStatus === 'disekat') {
        authGuard.innerHTML = '<div style="max-width:460px;margin:40px auto;padding:24px;border:1.5px solid #cf222e;background:#ffebe9;color:#cf222e;border-radius:10px;font-weight:700;">🔒 Akaun pegawai ini telah disekat atau dinyahaktifkan oleh Admin. Sila hubungi Pentadbir Sistem SAS.</div>';
        await supabaseClient.auth.signOut();
        return;
    }

    // Kemas kini rekod log masuk terakhir secara senyap (jika lajur wujud)
    supabaseClient.from('profiles').update({ last_sign_in_at: new Date().toISOString() }).eq('id', currentUserId).then(() => {}).catch(() => {});

    userRole = staffAuth.isAdmin ? 'admin' : (staffAuth.canTeach ? 'lecturer' : 'pvs');
    const roleTitleMap = {
        ADMIN: 'PENTADBIR SISTEM',
        PS: 'PENGAJAR SUBJEK (PS)',
        PP: 'PEGAWAI PENILAI (PP)',
        PVS: 'PEGAWAI VERIFIKASI SUBJEK (PVS)',
        PPD: 'PEGAWAI PENGESAH DALAMAN (PPD)',
        PPL: 'PEGAWAI PENGESAH LUARAN (PPL)'
    };
    const defaultJob = staffAuth.roles.filter((r) => roleTitleMap[r]).map((r) => roleTitleMap[r]).join(' / ') || 'PENGAJAR SUBJEK (PS)';
    const metaName = (session.user.user_metadata?.full_name || session.user.user_metadata?.name || '').toUpperCase();

    const rawSubsSource = (() => {
        if (Array.isArray(profile.assigned_subjects) && profile.assigned_subjects.length) return profile.assigned_subjects;
        try {
            const cached = JSON.parse(localStorage.getItem('sas_assigned_subjects_' + session.user.id) || '[]');
            if (Array.isArray(cached) && cached.length) return cached;
        } catch (_) {}
        return [];
    })();
    const cleanSubs = TPL?.cleanAssignedSubjects ? TPL.cleanAssignedSubjects(rawSubsSource) : rawSubsSource;

    staffProfile = {
        email: profile.email || session.user.email || '',
        id_type: profile.id_type || 'MYKAD',
        ic_number: profile.ic_number || '',
        salutation: profile.salutation || 'Encik',
        full_name: (profile.full_name || metaName || '').toUpperCase(),
        gender: profile.gender || 'Lelaki',
        race: profile.race || 'Melayu',
        religion: profile.religion || 'Islam',
        nationality: profile.nationality || 'Malaysia',
        avatar_url: profile.avatar_url || '',
        assigned_subjects: cleanSubs,
        job_title: (profile.job_title || defaultJob).toUpperCase(),
        signature_url: profile.signature_url || '',
        official_stamp_url: (TPL?.extractOfficialStampUrl ? TPL.extractOfficialStampUrl(profile) : (profile.official_stamp_url || ''))
    };

    const roleBadge = document.getElementById('role-badge');
    if (roleBadge) {
        roleBadge.textContent = staffAuth.badgeText;
        if (staffAuth.isAdmin) {
            document.getElementById('tab-btn-admin')?.classList.remove('hidden');
        }
    }
    // Jika akaun hanya memegang peranan verifikasi (PVS / PPD / PPL tanpa PS / PP / Admin), sembunyikan butang cipta kumpulan/import pelajar
    if (!staffAuth.canTeach && !staffAuth.isAdmin) {
        document.getElementById('btn-create-group')?.classList.add('hidden');
        document.getElementById('btn-import-excel-trigger')?.classList.add('hidden');
        document.getElementById('btn-add-student')?.classList.add('hidden');
        document.getElementById('btn-open-new-exam')?.classList.add('hidden');
    }
    updateHeaderBar();

    authGuard.classList.add('hidden');
    lecturerApp.classList.remove('hidden');

    supabaseClient.from('program_subjects').select('id', { count: 'exact', head: true }).then(({ count }) => {
        const cntEl = document.getElementById('nav-count-catalog');
        if (cntEl && typeof count === 'number') cntEl.textContent = count;
    }).catch(() => {});

    await loadMasterData();
    await loadGroups();
    if (staffAuth.isAdmin) {
        await checkGeminiKeyStatus();
    }
    // Jika pegawai hanya mempunyai peranan verifikasi (PVS / PPD / PPL), terus buka tab Semakan & Verifikasi
    if (!staffAuth.canTeach && !staffAuth.isAdmin) {
        document.getElementById('tab-btn-results')?.click();
    }
    // Auto-buka modal Profil Pengajar jika datang dari pautan ?open_profile=1
    if (new URLSearchParams(window.location.search).get('open_profile') === '1') {
        document.getElementById('btn-open-sig-modal')?.click();
    }
}

function formatCompactDisplayName(rawName) {
    const clean = String(rawName || '').trim();
    if (!clean) return 'Pegawai';
    return clean.toLowerCase().replace(/\b[a-z]/g, (ch) => ch.toUpperCase());
}

function updateHeaderBar() {
    const nameEl = document.getElementById('lecturer-display-name');
    if (nameEl) nameEl.textContent = formatCompactDisplayName(staffProfile.full_name);
    const emailEl = document.getElementById('lecturer-email');
    if (emailEl) emailEl.textContent = staffProfile.email || '-';
    const avBox = document.getElementById('header-avatar-box');
    if (avBox && staffProfile.avatar_url) {
        avBox.innerHTML = `<img src="${escapeHtml(staffProfile.avatar_url)}" alt="Profil">`;
    }
}
// ============================================================================
// PUSAT TUNGGAL PROFIL PEGAWAI, PEMILIH KATALOG SUBJEK & TANDATANGAN DIGITAL (v17)
// ============================================================================
let profileCatalogSubjects = [];

function getDraftSubjectLabel(entry) {
    if (!entry) return '';
    if (typeof entry === 'string') return entry.trim();
    return String(entry.label || `${entry.code || entry.subject_code || ''} ${entry.name || entry.subject_name || ''}`).trim();
}

function getDraftSubjectCode(entry) {
    if (!entry) return '';
    if (typeof entry === 'object' && (entry.code || entry.subject_code)) {
        return extractSubjectCode(entry.code || entry.subject_code);
    }
    return extractSubjectCode(getDraftSubjectLabel(entry));
}

function isSubjectInDraft(subjectCode) {
    const target = extractSubjectCode(subjectCode);
    if (!target) return false;
    return draftAssignedSubjects.some((item) => {
        const c = getDraftSubjectCode(item);
        const lbl = getDraftSubjectLabel(item).toUpperCase();
        return c === target || lbl === target || lbl.startsWith(target + ' ') || lbl.startsWith(target + '-');
    });
}

function renderProfileRoleAssignmentsSummary() {
    const box = document.getElementById('prof-role-assignments-summary');
    if (!box) return;
    const TPL = window.SAS_PAPER_TEMPLATES;
    const rolePills = (staffAuth.roles || []).map((rc) => {
        const meta = (TPL?.ROLE_CATALOG || []).find((x) => x.code === rc) || { short: rc, label: rc, badgeBg: '#eff6ff', badgeColor: '#1d4ed8', badgeBorder: '#93c5fd' };
        return `<span style="display:inline-block;padding:1px 9px;border-radius:999px;font-size:11.5px;font-weight:700;background:${meta.badgeBg};color:${meta.badgeColor};border:1px solid ${meta.badgeBorder};">${escapeHtml(meta.label)}</span>`;
    }).join(' ');

    const verRows = ['PVS', 'PPD', 'PPL'].filter((rc) => staffAuth.hasRole(rc)).map((rc) => {
        const ids = staffAuth.verifierAssignments?.[rc] || [];
        let desc = '<span style="color:#cf222e;font-weight:600;">Belum ada kumpulan ditugaskan oleh Admin</span>';
        if (ids.includes('*') || ids.includes('ALL')) {
            desc = '<strong style="color:#15803d;">🌐 Semua Kumpulan Pelajar Aktif</strong>';
        } else if (ids.length > 0) {
            const names = ids.map((gid) => {
                const g = groups.find((x) => String(x.id) === String(gid));
                return g ? `${g.code} • ${g.session} (${g.current_semester || 'Sem 1'})` : gid;
            });
            desc = `<strong style="color:#0f172a;">${escapeHtml(names.join(', '))}</strong>`;
        }
        return `<div style="margin-top:4px;font-size:11.5px;">🎯 Tugas <strong>${rc}</strong>: ${desc}</div>`;
    }).join('');

    box.innerHTML = `
        <div style="font-weight:700;font-size:12px;margin-bottom:5px;color:#0f172a;">🛡️ Peranan Aktif Akaun Anda:</div>
        <div style="display:flex;flex-wrap:wrap;gap:5px;">${rolePills}</div>
        ${verRows ? `<div style="margin-top:6px;padding-top:6px;border-top:1px dashed #cbd5e1;">${verRows}</div>` : ''}
    `;
}

function renderProfileSubjectTags() {
    const box = document.getElementById('prof-subjects-tags');
    const countEl = document.getElementById('prof-assigned-count');
    if (countEl) countEl.textContent = draftAssignedSubjects.length;
    if (!box) return;
    box.innerHTML = '';
    if (!draftAssignedSubjects.length) {
        box.innerHTML = '<span style="color:#64748b;font-size:12px;padding:3px 4px;">Belum ada subjek dipilih. Klik butang <strong>"+ Pilih"</strong> pada senarai Katalog Kurikulum di bawah.</span>';
        return;
    }
    draftAssignedSubjects.forEach((subj, idx) => {
        const label = getDraftSubjectLabel(subj);
        const tag = document.createElement('span');
        tag.style.cssText = 'display:inline-flex;align-items:center;gap:6px;background:#ddf4ff;border:1px solid rgba(9,105,218,0.28);border-radius:999px;padding:3px 10px;font-size:12px;font-weight:600;color:#0969da;';
        tag.innerHTML = `<span>${escapeHtml(label)}</span><button type="button" title="Buang subjek ini" style="background:none;border:none;color:#0969da;font-weight:800;font-size:13px;cursor:pointer;padding:0 2px;line-height:1;">&times;</button>`;
        tag.querySelector('button').addEventListener('click', () => {
            draftAssignedSubjects.splice(idx, 1);
            renderProfileSubjectTags();
            renderProfileCatalogPicker();
        });
        box.appendChild(tag);
    });
}

function renderProfileCatalogPicker() {
    const tbody = document.getElementById('prof-catalog-picker-tbody');
    if (!tbody) return;

    const fp = document.getElementById('prof-cat-flt-prog')?.value || '';
    const fs = document.getElementById('prof-cat-flt-sem')?.value || '';
    const fq = (document.getElementById('prof-cat-flt-search')?.value || '').trim().toLowerCase();

    if (!profileCatalogSubjects.length) {
        tbody.innerHTML = '<tr><td colspan="3" style="text-align:center;padding:18px;color:#64748b;">Belum ada subjek dalam Katalog Kurikulum. Admin boleh mengimport katalog di halaman Bank Soalan, atau tambah secara manual di bawah.</td></tr>';
        return;
    }

    const filtered = profileCatalogSubjects.filter((s) => {
        if (fp && s.course_code !== fp) return false;
        if (fs && s.semester !== fs) return false;
        if (fq && !`${s.subject_code} ${s.subject_name} ${s.course_code || ''} ${s.cocu_note || ''}`.toLowerCase().includes(fq)) return false;
        return true;
    });

    if (!filtered.length) {
        tbody.innerHTML = '<tr><td colspan="3" style="text-align:center;padding:18px;color:#64748b;">Tiada subjek sepadan dengan tapisan carian.</td></tr>';
        return;
    }

    tbody.innerHTML = '';
    const seenCodes = new Set();
    filtered.forEach((s) => {
        const codeKey = String(s.subject_code || '').trim().toUpperCase();
        if (!codeKey || seenCodes.has(codeKey)) return;
        seenCodes.add(codeKey);

        const fullLabel = `${s.subject_code} ${s.subject_name}`.trim();
        const picked = isSubjectInDraft(codeKey);

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>
                <strong style="color:#0969da;">${escapeHtml(s.subject_code)}</strong>
                <div style="font-size:10.5px;color:#656d76;">${escapeHtml(s.course_code || '')}${s.semester ? ' • ' + escapeHtml(s.semester) : ''}</div>
            </td>
            <td>
                <div style="font-weight:600;color:#1f2328;">${escapeHtml(s.subject_name)}</div>
                ${s.cocu_note ? `<div style="font-size:11px;color:#656d76;">${escapeHtml(s.cocu_note)}</div>` : ''}
            </td>
            <td style="text-align:right;">
                <button type="button" class="btn btn-sm ${picked ? 'btn-danger-outline' : 'btn-outline'}">
                    ${picked ? '✓ Dipilih' : '+ Pilih'}
                </button>
            </td>
        `;
        tr.querySelector('button').addEventListener('click', () => {
            if (picked) {
                const target = extractSubjectCode(codeKey);
                draftAssignedSubjects = draftAssignedSubjects.filter((item) => getDraftSubjectCode(item) !== target);
            } else {
                draftAssignedSubjects.push({ code: extractSubjectCode(codeKey), label: fullLabel });
            }
            renderProfileSubjectTags();
            renderProfileCatalogPicker();
        });
        tbody.appendChild(tr);
    });
}

async function loadProfileCatalogData() {
    const [{ data: catSubs }, { data: exSubs }] = await Promise.all([
        supabaseClient.from('program_subjects').select('course_code, semester, subject_code, subject_name, cocu_note').order('subject_code'),
        supabaseClient.from('exams').select('subject_code, subject_name')
    ]);
    profileCatalogSubjects = catSubs || [];

    const progSel = document.getElementById('prof-cat-flt-prog');
    if (progSel) {
        const curP = progSel.value;
        progSel.innerHTML = '<option value="">-- Semua Program --</option>';
        [...new Set(profileCatalogSubjects.map((s) => s.course_code).filter(Boolean))].sort().forEach((c) => {
            progSel.insertAdjacentHTML('beforeend', `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`);
        });
        if (curP && Array.from(progSel.options).some((o) => o.value === curP)) progSel.value = curP;
    }

    const dl = document.getElementById('ref-subjects-datalist');
    if (dl) {
        dl.innerHTML = '';
        const seen = new Set();
        [...profileCatalogSubjects, ...(exSubs || [])].forEach((x) => {
            const lbl = `${x.subject_code || ''} ${x.subject_name || ''}`.trim();
            if (lbl && !seen.has(lbl)) {
                seen.add(lbl);
                const opt = document.createElement('option');
                opt.value = lbl;
                dl.appendChild(opt);
            }
        });
    }
    renderProfileCatalogPicker();
}

['prof-cat-flt-prog', 'prof-cat-flt-sem'].forEach((id) => {
    document.getElementById(id)?.addEventListener('change', renderProfileCatalogPicker);
});
document.getElementById('prof-cat-flt-search')?.addEventListener('input', renderProfileCatalogPicker);

function addSubjectToDraft() {
    const inp = document.getElementById('prof-subject-input');
    const raw = (inp?.value || '').trim().toUpperCase();
    if (!raw) return;
    const code = extractSubjectCode(raw);
    if (!isSubjectInDraft(code)) {
        draftAssignedSubjects.push({ code, label: raw });
        renderProfileSubjectTags();
        renderProfileCatalogPicker();
    }
    if (inp) inp.value = '';
}

document.getElementById('btn-add-prof-subject')?.addEventListener('click', addSubjectToDraft);
document.getElementById('prof-subject-input')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); addSubjectToDraft(); }
});
document.getElementById('btn-clear-all-subjects')?.addEventListener('click', () => {
    draftAssignedSubjects = [];
    renderProfileSubjectTags();
    renderProfileCatalogPicker();
});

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

let draftOfficialStampDataUrl = '';
let draftStampRemoved = false;

// Tukar gambar cop getah di atas kertas putih kepada PNG Lutsinar (Transparent) yang tajam
async function processStampImageToTransparentPng(file, removeWhiteBg = true) {
    const bmp = await createImageBitmap(file);
    const maxW = 520, maxH = 240;
    const scale = Math.min(1, maxW / bmp.width, maxH / bmp.height);
    const w = Math.max(1, Math.round(bmp.width * scale));
    const h = Math.max(1, Math.round(bmp.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(bmp, 0, 0, w, h);

    if (removeWhiteBg) {
        const imgData = ctx.getImageData(0, 0, w, h);
        const d = imgData.data;
        for (let i = 0; i < d.length; i += 4) {
            const r = d[i], g = d[i + 1], b = d[i + 2];
            const maxC = Math.max(r, g, b);
            const minC = Math.min(r, g, b);
            const lum = 0.299 * r + 0.587 * g + 0.114 * b;
            const sat = maxC - minC;
            // Buang piksel kertas putih/kelabu cerah sambil mengekalkan dakwat biru/ungu/hitam/merah
            if (lum > 236 && sat < 26) {
                d[i + 3] = 0;
            } else if (lum > 205 && sat < 34) {
                const alphaFactor = Math.max(0, Math.min(1, (238 - lum) / 33));
                d[i + 3] = Math.round(d[i + 3] * alphaFactor);
            }
        }
        ctx.putImageData(imgData, 0, 0);
    }
    return canvas;
}

async function handleStampFilePreview() {
    const file = document.getElementById('prof-stamp-file')?.files?.[0];
    if (!file) return;
    const autoTrans = Boolean(document.getElementById('cb-stamp-autotransparent')?.checked);
    const processedCanvas = await processStampImageToTransparentPng(file, autoTrans);
    draftOfficialStampDataUrl = processedCanvas.toDataURL('image/png');
    draftStampRemoved = false;
    const prevImg = document.getElementById('stamp-preview-img');
    if (prevImg) prevImg.src = draftOfficialStampDataUrl;
    document.getElementById('stamp-preview-wrap')?.classList.remove('hidden');
    document.getElementById('btn-remove-stamp')?.classList.remove('hidden');
}

document.getElementById('prof-stamp-file')?.addEventListener('change', handleStampFilePreview);
document.getElementById('cb-stamp-autotransparent')?.addEventListener('change', () => {
    if (document.getElementById('prof-stamp-file')?.files?.[0]) handleStampFilePreview();
});
document.getElementById('btn-remove-stamp')?.addEventListener('click', () => {
    draftOfficialStampDataUrl = '';
    draftStampRemoved = true;
    const inp = document.getElementById('prof-stamp-file');
    if (inp) inp.value = '';
    document.getElementById('stamp-preview-wrap')?.classList.add('hidden');
    document.getElementById('btn-remove-stamp')?.classList.add('hidden');
});

document.getElementById('btn-open-sig-modal').addEventListener('click', async () => {
    document.getElementById('prof-id-type').value = staffProfile.id_type || 'MYKAD';
    const icInp = document.getElementById('prof-ic-number');
    icInp.value = staffProfile.ic_number || '';
    icInp.disabled = Boolean(staffProfile.ic_number && staffProfile.ic_number.length === 12);
    icInp.style.background = icInp.disabled ? '#e5e7eb' : '#ffffff';

    document.getElementById('prof-salutation').value = staffProfile.salutation || 'Encik';
    document.getElementById('prof-full-name').value = staffProfile.full_name || '';
    document.getElementById('prof-gender').value = staffProfile.gender || 'Lelaki';
    document.getElementById('prof-race').value = staffProfile.race || 'Melayu';
    document.getElementById('prof-religion').value = staffProfile.religion || 'Islam';
    document.getElementById('prof-nationality').value = staffProfile.nationality || 'Malaysia';
    document.getElementById('prof-job-title').value = staffProfile.job_title || '';

    const avPrev = document.getElementById('prof-avatar-preview');
    if (staffProfile.avatar_url) {
        avPrev.src = staffProfile.avatar_url;
        avPrev.classList.remove('hidden');
    } else {
        avPrev.classList.add('hidden');
    }

    const TPL = window.SAS_PAPER_TEMPLATES;
    draftAssignedSubjects = JSON.parse(JSON.stringify(
        TPL?.cleanAssignedSubjects ? TPL.cleanAssignedSubjects(staffProfile.assigned_subjects || []) : (staffProfile.assigned_subjects || [])
    ));
    renderProfileSubjectTags();
    renderProfileRoleAssignmentsSummary();

    if (staffProfile.signature_url) {
        document.getElementById('existing-sig-img').src = staffProfile.signature_url;
        document.getElementById('existing-sig-box').classList.remove('hidden');
    } else {
        document.getElementById('existing-sig-box').classList.add('hidden');
    }

    draftOfficialStampDataUrl = '';
    draftStampRemoved = false;
    const stampFileInp = document.getElementById('prof-stamp-file');
    if (stampFileInp) stampFileInp.value = '';
    if (staffProfile.official_stamp_url) {
        const prevImg = document.getElementById('stamp-preview-img');
        if (prevImg) prevImg.src = staffProfile.official_stamp_url;
        document.getElementById('stamp-preview-wrap')?.classList.remove('hidden');
        document.getElementById('btn-remove-stamp')?.classList.remove('hidden');
    } else {
        document.getElementById('stamp-preview-wrap')?.classList.add('hidden');
        document.getElementById('btn-remove-stamp')?.classList.add('hidden');
    }

    clearSigCanvas();
    bindSignatureCanvas();
    document.getElementById('sig-modal').classList.remove('hidden');
    await loadProfileCatalogData();
});

const closeProfileModalHandler = () => {
    document.getElementById('sig-modal').classList.add('hidden');
    const u = new URL(window.location.href);
    const returnToQb = u.searchParams.get('return_to') === 'qb';
    if (u.searchParams.has('open_profile')) {
        u.searchParams.delete('open_profile');
        u.searchParams.delete('from_qb');
        u.searchParams.delete('return_to');
        window.history.replaceState({}, '', u.toString());
    }
    if (returnToQb && !window.opener) {
        window.location.href = 'question-bank.html';
    }
};

document.getElementById('btn-close-sig-modal')?.addEventListener('click', closeProfileModalHandler);
document.getElementById('btn-cancel-sig-modal')?.addEventListener('click', closeProfileModalHandler);
document.getElementById('btn-clear-sig').addEventListener('click', clearSigCanvas);

document.getElementById('btn-save-sig-profile').addEventListener('click', async () => {
    const fullName = document.getElementById('prof-full-name').value.trim().toUpperCase();
    const jobTitle = document.getElementById('prof-job-title').value.trim().toUpperCase();
    const icClean = document.getElementById('prof-ic-number').value.replace(/[^0-9]/g, '');

    if (!fullName) { window.alert('Sila masukkan Nama Penuh Rasmi anda.'); return; }
    if (icClean && icClean.length !== 12) { window.alert('No. Kad Pengenalan mesti tepat 12 digit.'); return; }

    const btn = document.getElementById('btn-save-sig-profile');
    btn.disabled = true;
    btn.textContent = '⏳ Menyimpan profil, subjek & tandatangan...';

    try {
        let avatarUrl = staffProfile.avatar_url || '';
        const avFile = document.getElementById('prof-avatar-file').files[0];
        if (avFile) {
            const ext = avFile.name.split('.').pop() || 'png';
            const avPath = `profil/avatar_${currentUserId}_${Date.now()}.${ext}`;
            const { error: avErr } = await supabaseClient.storage
                .from('evidens-sas')
                .upload(avPath, avFile, { upsert: true });
            if (!avErr) {
                avatarUrl = supabaseClient.storage.from('evidens-sas').getPublicUrl(avPath).data.publicUrl;
            }
        }

        let sigUrl = staffProfile.signature_url || '';
        if (sigCanvasHasNewStroke) {
            const srcCanvas = document.getElementById('sig-canvas');
            const outCanvas = document.createElement('canvas');
            outCanvas.width = 264;
            outCanvas.height = 90;
            outCanvas.getContext('2d').drawImage(srcCanvas, 0, 0, outCanvas.width, outCanvas.height);

            const blob = await new Promise((res) => outCanvas.toBlob(res, 'image/png'));
            const filePath = `tandatangan/sig_${currentUserId}_${Date.now()}.png`;
            const { error: upErr } = await supabaseClient.storage
                .from('evidens-sas')
                .upload(filePath, blob, { contentType: 'image/png', upsert: true });

            sigUrl = !upErr
                ? supabaseClient.storage.from('evidens-sas').getPublicUrl(filePath).data.publicUrl
                : outCanvas.toDataURL('image/png');
        }

        let stampUrl = draftStampRemoved ? '' : (staffProfile.official_stamp_url || '');
        if (draftOfficialStampDataUrl) {
            const stampBlob = await (await fetch(draftOfficialStampDataUrl)).blob();
            const stampPath = `cop_rasmi/stamp_${currentUserId}_${Date.now()}.png`;
            const { error: stErr } = await supabaseClient.storage
                .from('evidens-sas')
                .upload(stampPath, stampBlob, { contentType: 'image/png', upsert: true });
            stampUrl = !stErr
                ? supabaseClient.storage.from('evidens-sas').getPublicUrl(stampPath).data.publicUrl
                : draftOfficialStampDataUrl;
        }

        const TPL = window.SAS_PAPER_TEMPLATES;
        const cleanSubsToSave = TPL?.cleanAssignedSubjects ? TPL.cleanAssignedSubjects(draftAssignedSubjects) : draftAssignedSubjects;
        const packedSubsForDb = TPL?.packSubjectsWithRoleMeta
            ? TPL.packSubjectsWithRoleMeta(cleanSubsToSave, staffAuth.roles, staffAuth.verifierAssignments, { official_stamp_url: stampUrl })
            : cleanSubsToSave;

        const payload = {
            ic_number: icClean || null,
            salutation: document.getElementById('prof-salutation').value,
            full_name: fullName,
            gender: document.getElementById('prof-gender').value,
            race: document.getElementById('prof-race').value,
            religion: document.getElementById('prof-religion').value,
            nationality: document.getElementById('prof-nationality').value,
            avatar_url: avatarUrl || null,
            assigned_subjects: packedSubsForDb,
            job_title: jobTitle || 'PENGAJAR SUBJEK (PS)',
            signature_url: sigUrl || null,
            official_stamp_url: stampUrl || null
        };

        // Gelung simpanan kalis-skema sekiranya sesetengah lajur tambahan belum ditambah di Supabase
        let copyPayload = { ...payload };
        let saveErr = null;
        for (let attempt = 0; attempt < 6; attempt++) {
            const res = await supabaseClient.from('profiles').update(copyPayload).eq('id', currentUserId);
            saveErr = res.error;
            if (!saveErr) break;
            const msg = String(saveErr.message || '');
            const mCol = msg.match(/Could not find the '([^']+)' column/i) || msg.match(/column "([^"]+)" of relation "profiles" does not exist/i);
            if (mCol && mCol[1] in copyPayload) {
                delete copyPayload[mCol[1]];
                continue;
            }
            break;
        }
        if (saveErr) throw new Error(saveErr.message);

        Object.assign(staffProfile, payload, { assigned_subjects: cleanSubsToSave });
        try {
            localStorage.setItem('sas_assigned_subjects_' + currentUserId, JSON.stringify(cleanSubsToSave));
            localStorage.setItem('sas_profile_updated_ts', JSON.stringify({
                ts: Date.now(),
                user_id: currentUserId
            }));
        } catch (_) {}

        updateHeaderBar();
        const openedFromQb = new URLSearchParams(window.location.search).get('from_qb') === '1';
        closeProfileModalHandler();

        if (openedFromQb && window.opener) {
            window.close();
            return;
        }

        showAlert('✓ Profil Pegawai, subjek kurikulum & tandatangan rasmi berjaya disimpan!', 'success');
        await loadExams();
    } catch (err) {
        showAlert('Gagal menyimpan profil: ' + err.message);
    } finally {
        btn.disabled = false;
        btn.textContent = '💾 Simpan Profil, Subjek & Tandatangan';
    }
});

document.getElementById('btn-toggle-sidebar-close')?.addEventListener('click', () => {
    document.getElementById('sidebar-groups')?.classList.add('collapsed');
    const openBtn = document.getElementById('btn-toggle-sidebar-open');
    if (openBtn) openBtn.style.display = 'block';
});
document.getElementById('btn-toggle-sidebar-open')?.addEventListener('click', () => {
    document.getElementById('sidebar-groups')?.classList.remove('collapsed');
    const openBtn = document.getElementById('btn-toggle-sidebar-open');
    if (openBtn) openBtn.style.display = 'none';
});
document.getElementById('group-select-dropdown')?.addEventListener('change', (e) => {
    selectGroup(e.target.value || null);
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

// Penukar Fail PDF (termasuk Imej yang di-PDF-kan / Scanned PDF) atau Gambar kepada Imej Jelas untuk Gemini Vision
async function fileToGeminiVisionParts(fileOrBlob, fileName = '', maxPages = 8) {
    const fn = String(fileName || fileOrBlob?.name || '').toLowerCase();
    const mime = String(fileOrBlob?.type || '').toLowerCase();
    const isPdf = mime === 'application/pdf' || fn.endsWith('.pdf');

    if (isPdf) {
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
            const buf = await fileOrBlob.arrayBuffer();
            const pdf = await window.pdfjsLib.getDocument({ data: buf }).promise;
            const totalP = Math.min(pdf.numPages, maxPages);
            const parts = [];
            for (let p = 1; p <= totalP; p++) {
                const pg = await pdf.getPage(p);
                const vp = pg.getViewport({ scale: 1.65 });
                const c = document.createElement('canvas');
                c.width = vp.width;
                c.height = vp.height;
                const ctx = c.getContext('2d');
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, c.width, c.height);
                await pg.render({ canvasContext: ctx, viewport: vp }).promise;
                const b64 = c.toDataURL('image/jpeg', 0.82).split(',')[1];
                if (b64) parts.push({ inlineData: { mimeType: 'image/jpeg', data: b64 } });
            }
            if (parts.length > 0) return parts;
        } catch (_) {}

        // Fallback hantar PDF terus sebagai application/pdf jika pdf.js disekat offline/CDN
        const b64Pdf = await new Promise((res) => {
            const r = new FileReader();
            r.onload = () => res(String(r.result || '').split(',')[1] || '');
            r.readAsDataURL(fileOrBlob);
        });
        return b64Pdf ? [{ inlineData: { mimeType: 'application/pdf', data: b64Pdf } }] : [];
    }

    if (mime.startsWith('image/') || /\.(jpe?g|png|webp|bmp)$/i.test(fn)) {
        const bmp = await createImageBitmap(fileOrBlob);
        const sc = Math.min(1, 1500 / Math.max(bmp.width, bmp.height));
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(bmp.width * sc));
        c.height = Math.max(1, Math.round(bmp.height * sc));
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(bmp, 0, 0, c.width, c.height);
        const b64Img = c.toDataURL('image/jpeg', 0.84).split(',')[1];
        return b64Img ? [{ inlineData: { mimeType: 'image/jpeg', data: b64Img } }] : [];
    }

    return [];
}

async function importStudentsFromFile(file, group) {
    try {
        const fn = String(file?.name || '').toLowerCase();
        const isPdfOrImg = file?.type === 'application/pdf' || fn.endsWith('.pdf') || String(file?.type || '').startsWith('image/') || /\.(jpe?g|png|webp)$/i.test(fn);
        const existingMap = new Map((allStudents || []).map((s) => [s.ic_number, s]));
        const uniqueMap = new Map();

        // CABANG A: Fail PDF (termasuk imej yang di-PDF-kan / Scanned PDF) atau Gambar Senarai Pelajar
        if (isPdfOrImg) {
            const apiKey = await getGeminiApiKey();
            if (!apiKey) {
                return { ok: false, message: 'Sila simpan Kunci Gemini AI di tab Tetapan Admin & AI terlebih dahulu untuk membaca senarai pelajar daripada PDF Imbasan / Gambar.' };
            }
            const visionParts = await fileToGeminiVisionParts(file, file.name, 10);
            if (!visionParts.length) {
                return { ok: false, message: 'Gagal memproses halaman PDF / imej.' };
            }
            const aiRes = await callGeminiJson(apiKey, [
                ...visionParts,
                {
                    text: `Ekstrak semua rekod pelajar daripada jadual PDF / imej imbasan ini. Pulangkan JSON Array sahaja:
[{"ic_number":"12 digit tanpa sengkang","full_name":"NAMA PENUH HURUF BESAR","matric":"NO MATRIK atau -","gender":"Lelaki atau Perempuan atau -","race":"Melayu/Cina/India/dll atau -"}]`
                }
            ]);
            const arr = Array.isArray(aiRes) ? aiRes : (aiRes.students || aiRes.items || []);
            arr.forEach((r) => {
                let ic = String(r.ic_number || r.ic || '').replace(/[^0-9]/g, '');
                if (ic.length === 11) ic = '0' + ic;
                const existing = existingMap.get(ic);
                const fullName = String(r.full_name || r.name || existing?.full_name || '').trim().toUpperCase();
                if (ic.length === 12 && fullName) {
                    uniqueMap.set(ic, {
                        ic_number: ic,
                        full_name: fullName,
                        intake_session: group.session || existing?.intake_session || '-',
                        course_code: (group.code || existing?.course_code || '-').toUpperCase(),
                        course_name: (group.course_name || existing?.course_name || '-').toUpperCase(),
                        gender: String(r.gender || existing?.gender || '-').trim() || '-',
                        race: String(r.race || existing?.race || '-').trim() || '-',
                        source_updated_at: String(r.matric || existing?.source_updated_at || '-').trim().toUpperCase() || '-',
                        semester: group.current_semester || existing?.semester || 'Sem 1',
                        status: existing?.status || 'Aktif',
                        group_id: group.id
                    });
                }
            });
            const formattedPdf = Array.from(uniqueMap.values());
            if (!formattedPdf.length) return { ok: false, message: 'Tiada rekod No. KP (12 digit) & Nama Pelajar dapat dikesan daripada PDF/Gambar ini.' };
            const { error: pdfDbErr } = await supabaseClient.from('students_master').upsert(formattedPdf, { onConflict: 'ic_number' });
            if (pdfDbErr) return { ok: false, message: pdfDbErr.message };
            return { ok: true, count: formattedPdf.length };
        }

        // CABANG B: Fail Excel (.xlsx / .xls / .csv) — Imbas KESEMUA Tab (Sheets) Serentak!
        const buffer = await file.arrayBuffer();
        const workbook = XLSX.read(new Uint8Array(buffer), { type: 'array' });
        const norm = (str) => String(str || '').toLowerCase().replace(/[^a-z0-9]/g, '');

        const matchIcHeader = (h) => {
            const n = norm(h);
            return n === 'ic' || n === 'kp' || n === 'nokp' || n === 'noic' || n === 'icno'
                || n.includes('kadpengenalan') || n.includes('pengenalan')
                || n.includes('mykad') || n.includes('icnumber') || n.includes('nric');
        };
        const matchNameHeader = (h) => {
            const n = norm(h);
            return (n.includes('nama') && !n.includes('kursus') && !n.includes('subjek') && !n.includes('program'))
                || n === 'fullname' || n === 'studentname' || n === 'name' || n.includes('calon');
        };
        const matchMatricHeader = (h) => {
            const n = norm(h);
            return n.includes('matrik') || n.includes('matrix') || n.includes('matrx')
                || n.includes('matric') || n === 'ndp' || n === 'nondp'
                || n.includes('sourceupdated') || n.includes('tarikhdikemaskini');
        };
        const matchSessionHeader = (h) => {
            const n = norm(h);
            return n.includes('sesi') || n.includes('intake') || n === 'session';
        };
        const matchCourseCodeHeader = (h) => {
            const n = norm(h);
            return n.includes('kodkursus') || n.includes('kodprogram') || n === 'coursecode' || n === 'kod';
        };
        const matchCourseNameHeader = (h) => {
            const n = norm(h);
            return n.includes('namakursus') || n.includes('namaprogram') || n === 'coursename';
        };
        const matchGenderHeader = (h) => {
            const n = norm(h);
            return n.includes('jantina') || n.includes('gender') || n === 'sex';
        };
        const matchRaceHeader = (h) => {
            const n = norm(h);
            return n.includes('bangsa') || n.includes('kaum') || n.includes('race') || n.includes('etnik');
        };

        const matricOnlyUpdates = [];
        let foundAnyHeader = false;
        let foundAnyNameCol = false;

        for (const sheetName of workbook.SheetNames) {
            const sheet = workbook.Sheets[sheetName];
            const rawRows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
            if (!rawRows.length) continue;

            const headerRowIndex = rawRows.findIndex((row) => row.some((cell) => matchIcHeader(cell)));
            if (headerRowIndex === -1) continue;
            foundAnyHeader = true;

            const rawHeaders = rawRows[headerRowIndex];
            const findCol = (matcher) => rawHeaders.findIndex((h) => matcher(h));

            const idxIc = findCol(matchIcHeader);
            const idxName = findCol(matchNameHeader);
            const idxMatric = findCol(matchMatricHeader);
            const idxSession = findCol(matchSessionHeader);
            const idxCourseCode = findCol(matchCourseCodeHeader);
            const idxCourseName = findCol(matchCourseNameHeader);
            const idxGender = findCol(matchGenderHeader);
            const idxRace = findCol(matchRaceHeader);

            const dataRows = rawRows.slice(headerRowIndex + 1);
            const cellVal = (row, idx) => (idx !== -1 && row[idx] !== undefined ? String(row[idx]).trim() : '');

            if (idxName === -1 && idxMatric !== -1) {
                dataRows.forEach((row) => {
                    let ic = cellVal(row, idxIc).replace(/[^0-9]/g, '');
                    if (ic.length === 11) ic = '0' + ic;
                    const matric = cellVal(row, idxMatric).toUpperCase();
                    if (ic.length === 12 && matric) {
                        matricOnlyUpdates.push({ ic, matric });
                    }
                });
                continue;
            }

            if (idxName === -1) continue;
            foundAnyNameCol = true;

            dataRows.forEach((row) => {
                let ic = cellVal(row, idxIc).replace(/[^0-9]/g, '');
                if (ic.length === 11) ic = '0' + ic;
                const existing = existingMap.get(ic);

                const fullName = (cellVal(row, idxName) || existing?.full_name || '').toUpperCase();
                const courseName = (cellVal(row, idxCourseName) || group.course_name || existing?.course_name || '').toUpperCase();
                const matricVal = cellVal(row, idxMatric).toUpperCase() || existing?.source_updated_at || '-';

                if (ic.length === 12 && fullName) {
                    uniqueMap.set(ic, {
                        ic_number: ic,
                        full_name: fullName,
                        intake_session: cellVal(row, idxSession) || group.session || existing?.intake_session || '-',
                        course_code: (cellVal(row, idxCourseCode) || group.code || existing?.course_code || '-').toUpperCase(),
                        course_name: courseName || '-',
                        gender: cellVal(row, idxGender) || existing?.gender || '-',
                        race: cellVal(row, idxRace) || existing?.race || '-',
                        source_updated_at: matricVal,
                        semester: group.current_semester || existing?.semester || 'Sem 1',
                        status: existing?.status || 'Aktif',
                        group_id: group.id
                    });
                }
            });
        }

        if (!foundAnyHeader) {
            return { ok: false, message: 'Lajur No. Kad Pengenalan / No. KP / IC tidak ditemui dalam mana-mana tab fail Excel.' };
        }

        if (!foundAnyNameCol && matricOnlyUpdates.length > 0) {
            let updatedCount = 0;
            for (const item of matricOnlyUpdates) {
                const { data, error } = await supabaseClient
                    .from('students_master')
                    .update({ source_updated_at: item.matric })
                    .eq('ic_number', item.ic)
                    .select('ic_number');
                if (error) return { ok: false, message: error.message };
                if (data && data.length > 0) updatedCount += data.length;
            }
            return { ok: true, count: updatedCount, matricOnly: true };
        }

        if (!foundAnyNameCol) {
            return { ok: false, message: 'Lajur Nama Pelajar (atau No. Matrik) tidak ditemui dalam fail Excel.' };
        }

        const formatted = Array.from(uniqueMap.values());
        if (!formatted.length) return { ok: false, message: 'Tiada rekod pelajar sah ditemui dalam fail Excel.' };
        const { error } = await supabaseClient.from('students_master').upsert(formatted, { onConflict: 'ic_number' });
        if (error) return { ok: false, message: error.message };
        return { ok: true, count: formatted.length };
    } catch (err) {
        return { ok: false, message: 'Gagal membaca fail: ' + (err?.message || 'Format tidak disokong.') };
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

const COHORT_PREFIX = '__COHORT__:';
function isCohortGroupId(gid) {
    return Boolean(gid && String(gid).startsWith(COHORT_PREFIX));
}
function getCohortSemester(gid) {
    return isCohortGroupId(gid) ? String(gid).slice(COHORT_PREFIX.length) : '';
}
function getCohortMemberGroups(gid) {
    const sem = getCohortSemester(gid);
    if (!sem) return [];
    return getVisibleGroups().filter((g) => (g.current_semester || 'Sem 1') === sem);
}

document.getElementById('cb-show-archived').addEventListener('change', async () => {
    const visible = getVisibleGroups();
    if (activeGroupId && !isCohortGroupId(activeGroupId) && !visible.some((g) => g.id === activeGroupId)) {
        await selectGroup(null);
    } else if (isCohortGroupId(activeGroupId) && !getCohortMemberGroups(activeGroupId).length) {
        await selectGroup(null);
    } else {
        renderGroupList();
    }
});

async function loadGroups() {
    const { data } = await supabaseClient.from('groups').select('*').order('session', { ascending: false });
    groups = data || [];
    const visible = getVisibleGroups();
    // Jangan auto-pilih kumpulan semasa baru log masuk — kekalkan "- Sila Pilih Kumpulan -" sehingga pengajar memilih sendiri
    if (activeGroupId && (isCohortGroupId(activeGroupId) || visible.some((g) => g.id === activeGroupId))) {
        await selectGroup(activeGroupId);
    } else {
        await selectGroup(null);
    }
}

function getOfficerVerifierDutiesForGroup(groupId) {
    const TPL = window.SAS_PAPER_TEMPLATES;
    if (!TPL?.isVerifierAssignedToGroup || staffAuth.isAdmin) return [];
    const duties = [];
    ['PVS', 'PPD', 'PPL'].forEach((rc) => {
        if (staffAuth.hasRole(rc) && TPL.isVerifierAssignedToGroup(staffAuth, rc, groupId)) {
            duties.push(rc);
        }
    });
    return duties;
}

function getVisibleGroups() {
    const base = document.getElementById('cb-show-archived').checked
        ? groups
        : groups.filter((g) => (g.status || 'active') === 'active');
    // Jika pegawai HANYA memegang peranan verifikasi (PVS / PPD / PPL tanpa PS / PP / Admin), tapis kumpulan kepada kumpulan yang ditugaskan oleh Admin sahaja
    if (!staffAuth.isAdmin && !staffAuth.canTeach) {
        return base.filter((g) => getOfficerVerifierDutiesForGroup(g.id).length > 0);
    }
    return base;
}

function renderGroupList() {
    const list = getVisibleGroups();
    const sel = document.getElementById('group-select-dropdown');
    if (sel) {
        sel.innerHTML = '';
        if (!list.length) {
            sel.innerHTML = '<option value="">-- Tiada Kumpulan Aktif (Klik + Kumpulan Baru) --</option>';
        } else {
            const defOpt = document.createElement('option');
            defOpt.value = '';
            defOpt.textContent = `- Sila Pilih Kumpulan (${list.length} kumpulan) -`;
            if (!activeGroupId) defOpt.selected = true;
            sel.appendChild(defOpt);

            // Pilihan Gabungan Merentas Program mengikut Semester (Khusus Subjek Umum & Core Abilities)
            const semCounts = {};
            list.forEach((g) => {
                if (g.status === 'archived') return;
                const s = g.current_semester || 'Sem 1';
                semCounts[s] = (semCounts[s] || 0) + 1;
            });
            const activeSems = SEMESTERS.filter((s) => semCounts[s] > 0);
            if (activeSems.length > 0) {
                const ogCohort = document.createElement('optgroup');
                ogCohort.label = '🌐 Gabungan Semua Program (Subjek Umum / Teras)';
                activeSems.forEach((sem) => {
                    const cVal = `${COHORT_PREFIX}${sem}`;
                    const opt = document.createElement('option');
                    opt.value = cVal;
                    opt.textContent = `🌐 Semua Program — ${sem} (${semCounts[sem]} kumpulan digabungkan)`;
                    if (activeGroupId === cVal) opt.selected = true;
                    ogCohort.appendChild(opt);
                });
                sel.appendChild(ogCohort);
            }

            const ogIndiv = document.createElement('optgroup');
            ogIndiv.label = '🏫 Kumpulan Mengikut Program Individu';
            list.forEach((g) => {
                const isArch = g.status === 'archived';
                const semTxt = isArch ? `${g.current_semester || 'Sem 1'} • Arkib` : (g.current_semester || 'Sem 1');
                const duties = getOfficerVerifierDutiesForGroup(g.id);
                const dutySuffix = duties.length ? `  [🛡️ Tugas ${duties.join('/')}]` : '';
                const opt = document.createElement('option');
                opt.value = g.id;
                opt.textContent = `${g.code} • ${g.session} (${semTxt})${g.course_name ? ' — ' + g.course_name : ''}${dutySuffix}`;
                if (g.id === activeGroupId) opt.selected = true;
                ogIndiv.appendChild(opt);
            });
            sel.appendChild(ogIndiv);
        }
    }

    const box = document.getElementById('group-list');
    if (!box) return;
    box.innerHTML = '';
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
    activeGroupId = groupId || null;
    renderGroupList();
    const sel = document.getElementById('group-select-dropdown');
    if (sel) sel.value = activeGroupId || '';

    const g = (activeGroupId && !isCohortGroupId(activeGroupId)) ? groups.find((x) => x.id === activeGroupId) : null;
    if (g) {
        const isArch = g.status === 'archived';
        const sem = g.current_semester || 'Sem 1';
        const crumbEl = document.getElementById('active-group-crumb');
        if (crumbEl) crumbEl.textContent = `${g.code} • ${g.session}`;
        const semEl = document.getElementById('active-group-sem');
        if (semEl) {
            semEl.textContent = isArch ? `${sem} (Arkib)` : sem;
            semEl.className = `sem-pill ${isArch ? 'archived' : ''} hidden`;
        }
        const descEl = document.getElementById('active-group-desc');
        if (descEl) descEl.textContent = `(${g.course_name})`;
        if (staffAuth.isAdmin || staffAuth.canTeach) document.getElementById('group-actions-bar')?.classList.remove('hidden'); else document.getElementById('group-actions-bar')?.classList.add('hidden');

        const nextIdx = SEMESTERS.indexOf(sem) + 1;
        const btnProm = document.getElementById('btn-promote-sem');
        if (btnProm) {
            if (nextIdx > 0 && nextIdx < SEMESTERS.length && !isArch) {
                btnProm.textContent = `Naik ke ${SEMESTERS[nextIdx]} ↑`;
                btnProm.classList.remove('hidden');
            } else {
                btnProm.classList.add('hidden');
            }
        }
        const archBtn = document.getElementById('btn-archive-group');
        if (archBtn) archBtn.textContent = isArch ? 'Aktifkan Semula' : 'Arkib / Tamat';
    } else {
        document.getElementById('group-actions-bar')?.classList.add('hidden');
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

const hiddenExcel = document.getElementById('excel-file');
document.getElementById('btn-import-excel-trigger').addEventListener('click', () => {
    if (!activeGroupId || isCohortGroupId(activeGroupId)) {
        showAlert('Sila pilih satu kumpulan program spesifik di atas (bukan gabungan semua program) untuk mengimport Excel pelajar.');
        return;
    }
    hiddenExcel.click();
});
hiddenExcel.addEventListener('change', async () => {
    const file = hiddenExcel.files[0];
    const g = groups.find((x) => x.id === activeGroupId);
    if (!file || !g) return;
    const res = await importStudentsFromFile(file, g);
    hiddenExcel.value = '';
    if (!res.ok) { showAlert(res.message); return; }
    showAlert(
        res.matricOnly
            ? `Berjaya kemas kini No. Matrik bagi ${res.count} pelajar!`
            : `Berjaya import / kemas kini ${res.count} pelajar.`,
        'success'
    );
    await loadStudents();
});

document.getElementById('btn-add-student').addEventListener('click', () => {
    if (!activeGroupId || isCohortGroupId(activeGroupId)) {
        showAlert('Sila pilih satu kumpulan program spesifik di atas (bukan gabungan semua program) untuk menambah pelajar baharu.');
        return;
    }
    document.getElementById('student-modal').classList.remove('hidden');
});
document.getElementById('btn-close-student-modal').addEventListener('click', () => document.getElementById('student-modal').classList.add('hidden'));
document.getElementById('add-student-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const g = groups.find((x) => x.id === activeGroupId);
    if (!g) return;
    const checkIc = validateMyKad(document.getElementById('st-ic').value);
    if (!checkIc.ok) {
        showAlert(checkIc.message);
        window.alert(checkIc.message);
        return;
    }
    const ic = checkIc.ic;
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
    if (!activeGroupId) {
        allStudents = [];
        filteredStudents = [];
        selectedIcs.clear();
        currentPage = 1;
        document.getElementById('total-records').textContent = '0';
        document.getElementById('total-pages').textContent = '1';
        document.getElementById('input-page-num').value = '1';
        document.getElementById('btn-first-page').disabled = true;
        document.getElementById('btn-prev-page').disabled = true;
        document.getElementById('btn-next-page').disabled = true;
        document.getElementById('btn-last-page').disabled = true;
        document.getElementById('btn-delete-selected')?.classList.add('hidden');
        const cbAll = document.getElementById('cb-select-all');
        if (cbAll) cbAll.checked = false;
        populateFilterDropdowns();
        tbody.innerHTML = '<tr><td colspan="11" style="text-align:center;padding:28px;color:var(--gh-muted);">🔍 Sila pilih kumpulan pelajar pada kotak <strong>Pilih Kumpulan Pelajar</strong> di atas untuk memaparkan senarai nama pelajar.</td></tr>';
        return;
    }
    if (isCohortGroupId(activeGroupId)) {
        const memberIds = getCohortMemberGroups(activeGroupId).map((g) => g.id);
        if (!memberIds.length) {
            allStudents = [];
        } else {
            const { data } = await supabaseClient.from('students_master').select('*').in('group_id', memberIds).order('course_code').order('full_name');
            allStudents = data || [];
        }
    } else {
        const { data } = await supabaseClient.from('students_master').select('*').eq('group_id', activeGroupId).order('full_name');
        allStudents = data || [];
    }
    selectedIcs.clear();
    populateFilterDropdowns();
    applyStudentFilters(true);
}

function populateFilterDropdowns() {
    const sessions = [...new Set([
        ...refSessions.map((x) => x.session_code),
        ...allStudents.map((s) => s.intake_session)
    ].filter((v) => v && v !== '-'))].sort((a, b) => String(b).localeCompare(String(a)));

    const codes = [...new Set([
        ...refCourses.map((x) => x.code),
        ...allStudents.map((s) => s.course_code)
    ].filter((v) => v && v !== '-'))].sort();

    const sems = [...new Set([
        ...SEMESTERS,
        ...allStudents.map((s) => s.semester)
    ].filter((v) => v && v !== '-'))];

    const genders = [...new Set(allStudents.map((s) => s.gender).filter((v) => v && v !== '-'))].sort();
    const races = [...new Set(allStudents.map((s) => s.race).filter((v) => v && v !== '-'))].sort();

    const fillSelect = (id, defaultLabel, items) => {
        const el = document.getElementById(id);
        if (!el) return;
        const prev = el.value;
        el.innerHTML = `<option value="">${defaultLabel}</option>`;
        items.forEach((v) => {
            const o = document.createElement('option');
            o.value = v;
            o.textContent = v;
            el.appendChild(o);
        });
        if (prev && items.includes(prev)) el.value = prev;
    };

    fillSelect('f-session', '- Sila Pilih -', sessions);
    fillSelect('f-code', '- Sila Pilih -', codes);
    fillSelect('f-sem', '- Sila Pilih -', sems);
    fillSelect('f-gender', 'Semua', genders);
    fillSelect('f-race', 'Semua', races);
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
        if (fs && (s.intake_session || '').trim().toLowerCase() !== fs) return false;
        if (fc && (s.course_code || '').trim().toLowerCase() !== fc) return false;
        if (fsem && (s.semester || '').trim().toLowerCase() !== fsem) return false;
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

['f-ic', 'f-name', 'f-matric'].forEach((id) => document.getElementById(id)?.addEventListener('input', () => applyStudentFilters(true)));
['f-session', 'f-code', 'f-sem', 'f-gender', 'f-race', 'f-train-status', 'f-status'].forEach((id) => document.getElementById(id)?.addEventListener('change', () => applyStudentFilters(true)));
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

async function getGeminiApiKey() {
    const { data } = await supabaseClient.from('ai_settings').select('value').eq('key', 'gemini_api_key').maybeSingle();
    return data?.value?.trim() || '';
}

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

function isExamTaughtByCurrentOfficer(ex) {
    if (staffAuth.isAdmin) return true;
    if (!staffAuth.canTeach) return false;
    const myCodes = (staffProfile.assigned_subjects || []).map((s) =>
        extractSubjectCode(typeof s === 'string' ? s : (s.code || s.label))
    ).filter(Boolean);
    if (ex.created_by && ex.created_by === currentUserId) return true;
    if (ex.created_by && ex.created_by !== currentUserId) return false;
    const exCode = extractSubjectCode(ex.subject_code || ex.subject_name || '');
    return myCodes.length > 0 && myCodes.some((c) => exCode.includes(c) || c.includes(exCode));
}

function getVerifierRolesMatchingExam(ex) {
    const TPL = window.SAS_PAPER_TEMPLATES;
    if (!TPL?.getExamRolePair || !TPL?.isVerifierAssignedToExam) return [];
    const pair = TPL.getExamRolePair(ex);
    const matched = [];
    // PVS untuk semua Subjek Umum & Umum Teknikal kod 'U' (PS -> PVS); PPD & PPL untuk Subjek Teknikal NOSS & Core Abilities (PP -> PPD -> PPL)
    if (pair.stage2Code === 'PVS' && TPL.isVerifierAssignedToExam(staffAuth, 'PVS', ex)) {
        matched.push('PVS');
    }
    if (pair.stage2Code === 'PPD' && TPL.isVerifierAssignedToExam(staffAuth, 'PPD', ex)) {
        matched.push('PPD');
    }
    if (pair.stage3Code === 'PPL' && TPL.isVerifierAssignedToExam(staffAuth, 'PPL', ex)) {
        matched.push('PPL');
    }
    return matched;
}

document.getElementById('btn-open-new-exam').addEventListener('click', () => {
    if (!staffAuth.isAdmin && !staffAuth.canTeach) {
        window.alert('Akaun anda didaftarkan untuk tugas verifikasi (PVS / PPD / PPL) sahaja.');
        return;
    }
    if (!staffAuth.isAdmin && !(staffProfile.assigned_subjects || []).length) {
        window.alert('Sila tambah subjek yang anda ajar di menu Profil Pegawai (penjuru kanan atas) terlebih dahulu.');
        document.getElementById('btn-open-sig-modal').click();
        return;
    }
    globalAlert?.classList.add('hidden');
    if (isCohortGroupId(activeGroupId)) {
        const sem = getCohortSemester(activeGroupId);
        window.open(`exam-builder.html?sem=${encodeURIComponent(sem)}`, '_blank');
    } else if (activeGroupId) {
        window.open(`exam-builder.html?group_id=${encodeURIComponent(activeGroupId)}`, '_blank');
    } else {
        window.open('exam-builder.html', '_blank');
    }
});

function openEditDigitalExam(exam) {
    if (!staffAuth.isAdmin && !isExamTaughtByCurrentOfficer(exam)) {
        window.alert('Akses ditolak: Anda hanya boleh mengubah kertas penilaian bagi subjek yang anda ajar.');
        return;
    }
    window.open(`exam-builder.html?exam_id=${encodeURIComponent(exam.id)}`, '_blank');
}

window.addEventListener('storage', (e) => {
    if (e.key === 'sas_exam_updated_ts') {
        loadExams();
    }
});

function formatExamTargetGroupsBadge(ex) {
    const TPL = window.SAS_PAPER_TEMPLATES;
    const targetIds = TPL?.extractTargetGroupIds ? TPL.extractTargetGroupIds(ex) : [ex.group_id].filter(Boolean);
    const matchedGroups = targetIds.map((gid) => groups.find((g) => String(g.id) === String(gid))).filter(Boolean);
    if (matchedGroups.length > 1) {
        const codes = matchedGroups.map((g) => g.code).join(', ');
        return `<div style="margin-top:3px;"><span style="display:inline-block;font-size:10.5px;font-weight:700;color:#1d4ed8;background:#eff6ff;border:1px solid #bfdbfe;border-radius:999px;padding:0 7px;">🌐 Gabungan (${matchedGroups.length}): ${escapeHtml(codes)}</span></div>`;
    }
    if (matchedGroups.length === 1) {
        const g = matchedGroups[0];
        return `<div style="margin-top:3px;"><span style="display:inline-block;font-size:10.5px;font-weight:600;color:#475569;background:#f1f5f9;border:1px solid #cbd5e1;border-radius:999px;padding:0 7px;">🎯 ${escapeHtml(g.code)} • ${escapeHtml(g.session)}</span></div>`;
    }
    const savedLabels = TPL?.extractTargetGroupLabels ? TPL.extractTargetGroupLabels(ex) : [];
    if (savedLabels.length) {
        return `<div style="margin-top:3px;"><span style="display:inline-block;font-size:10.5px;font-weight:700;color:#1d4ed8;background:#eff6ff;border:1px solid #bfdbfe;border-radius:999px;padding:0 7px;">🌐 ${escapeHtml(savedLabels.join(', '))}</span></div>`;
    }
    return '';
}

async function loadExams() {
    const tbody = document.getElementById('exams-tbody');
    const selectRes = document.getElementById('result-exam-select');
    const prevVal = selectRes.value;
    const TPL = window.SAS_PAPER_TEMPLATES;

    // Muatkan semua kertas & tapis mengikut kumpulan/kohort di memori supaya kertas gabungan (target_group_ids) turut terpapar!
    const { data } = await supabaseClient.from('exams').select('*').order('created_at', { ascending: false });
    let rows = data || [];

    if (activeGroupId) {
        if (isCohortGroupId(activeGroupId)) {
            const memberIds = new Set(getCohortMemberGroups(activeGroupId).map((g) => String(g.id)));
            const cohortSem = getCohortSemester(activeGroupId);
            rows = rows.filter((ex) => {
                const tIds = TPL?.extractTargetGroupIds ? TPL.extractTargetGroupIds(ex) : [ex.group_id].filter(Boolean);
                return tIds.some((id) => memberIds.has(String(id))) || (!tIds.length && (ex.semester || 'Sem 1') === cohortSem);
            });
        } else {
            rows = rows.filter((ex) =>
                TPL?.isExamTargetedAtGroup ? TPL.isExamTargetedAtGroup(ex, activeGroupId) : String(ex.group_id) === String(activeGroupId)
            );
        }
    }

    // Asingkan:
    // 1. teachingRows -> Kertas milik pengajar sendiri untuk diurus pada Tab 2 (Kertas Soalan Digital & PIN)
    // 2. reviewRows   -> Gabungan kertas milik sendiri (PS/PP) + kertas kumpulan tugas verifikasi (PVS/PPD/PPL) untuk Tab 3!
    const teachingRows = staffAuth.isAdmin
        ? rows
        : (staffAuth.canTeach ? rows.filter((ex) => isExamTaughtByCurrentOfficer(ex)) : []);

    const reviewRows = staffAuth.isAdmin
        ? rows
        : rows.filter((ex) => isExamTaughtByCurrentOfficer(ex) || getVerifierRolesMatchingExam(ex).length > 0);

    currentExams = reviewRows;
    tbody.innerHTML = '';
    selectRes.innerHTML = '<option value="">-- Pilih Kertas Penilaian --</option>';

    reviewRows.forEach((ex) => {
        const semLabel = ex.semester || 'Sem 1';
        const pair = TPL?.getExamRolePair ? TPL.getExamRolePair(ex) : { stage1Code: 'PS' };
        const dutyTags = [];
        if (staffAuth.isAdmin) {
            dutyTags.push(`${pair.stage1Code}/${pair.stage2Code}`);
        } else {
            if (isExamTaughtByCurrentOfficer(ex)) dutyTags.push(`Tugas ${pair.stage1Code}`);
            getVerifierRolesMatchingExam(ex).forEach((vr) => dutyTags.push(`Tugas ${vr}`));
        }
        const tagPrefix = dutyTags.length ? `[${dutyTags.join(' • ')}] ` : '';
        const o = document.createElement('option');
        o.value = ex.id;
        o.textContent = `${tagPrefix}[${semLabel}] ${ex.paper_code ? ex.paper_code + ' — ' : ''}${ex.title} (${ex.subject_code || ex.course_name})`;
        selectRes.appendChild(o);
    });

    if (!teachingRows.length) {
        const hasUnassignedVerRole = ['PVS', 'PPD', 'PPL'].some((rc) => staffAuth.hasRole(rc) && !(staffAuth.verifierAssignments?.[rc] || []).length);
        const emptyMsg = (!staffAuth.canTeach && !staffAuth.isAdmin)
            ? (hasUnassignedVerRole
                ? 'ℹ️ Akaun verifikasi anda belum ditugaskan kepada mana-mana Kumpulan Pelajar. Sila minta Admin tetapkan kumpulan tugas anda di Pengurusan Pengguna, atau buka tab "Semakan PS/PP & Verifikasi PVS/PPD/PPL".'
                : '🛡️ Akaun anda memegang peranan Verifikasi (PVS / PPD / PPL). Sila gunakan tab "Semakan PS/PP & Verifikasi PVS/PPD/PPL" untuk menyemak dan mengesahkan kertas calon.')
            : (!(staffProfile.assigned_subjects || []).length && !staffAuth.isAdmin
                ? 'Sila klik Kad Profil anda di penjuru kanan atas untuk menambah subjek yang anda ajar.'
                : (activeGroupId
                    ? 'Tiada kertas soalan bagi subjek yang anda ajar dalam kumpulan ini. (Jika anda bertugas sebagai PVS/PPD/PPL kumpulan ini, buka tab Semakan & Verifikasi di sebelah).'
                    : 'Belum ada kertas soalan dicipta. Anda boleh terus klik "+ Cipta Kertas Soalan Baru" tanpa perlu memilih kumpulan pelajar.'));
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:24px;color:var(--gh-muted);">${emptyMsg}</td></tr>`;
        if (prevVal && currentExams.some((x) => x.id === prevVal)) {
            selectRes.value = prevVal;
            await loadExamSubmissions(prevVal);
        }
        return;
    }

    teachingRows.forEach((ex) => {
        const semLabel = ex.semester || 'Sem 1';

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${escapeHtml(ex.title)}</strong><div style="font-size:11.5px;color:var(--gh-muted);">${escapeHtml(ex.paper_code || '-')}</div>${formatExamTargetGroupsBadge(ex)}</td>
            <td><strong>${escapeHtml(ex.subject_code || '-')}</strong> ${escapeHtml(ex.subject_name || '')}<div style="font-size:11.5px;color:var(--gh-muted);">${escapeHtml(ex.module_title || '')}</div></td>
            <td><span class="sem-pill">${escapeHtml(semLabel)}</span></td>
            <td>${window.SAS_PAPER_TEMPLATES?.getJpkPaperType?.(ex) === 'KERJA'
                ? `${ex.total_questions || 0} Penunjuk Semakan<div style="font-size:11.5px;color:#0969da;font-weight:600;">📋 Kertas Kerja JPK (PP)</div>`
                : `${ex.total_questions || 0} Soalan<div style="font-size:11.5px;color:var(--gh-muted);">Markah Penuh: <strong>${ex.total_marks || ex.total_questions || 0}</strong></div>`}</td>
            <td><span class="pin-badge">PIN: ${escapeHtml(ex.session_pin || 'TIADA')}</span><div style="font-size:11.5px;color:var(--gh-muted);margin-top:3px;">${escapeHtml(TPL?.formatExamDurationLabel ? TPL.formatExamDurationLabel(ex, { defaultMinutes: 30, uppercase: false }) : ((ex.duration_minutes || 30) + ' Minit'))} • Lulus &ge;${ex.pass_mark ?? 60}%</div></td>
            <td><span class="status-pill ${ex.is_active ? 'status-active' : 'status-inactive'}">${ex.is_active ? '🟢 Dibuka' : '🔒 Ditutup'}</span></td>
            <td><div class="act-box" style="display:flex;flex-wrap:wrap;gap:5px;"></div></td>
        `;

        const actBox = tr.querySelector('.act-box');
        actBox.style.cssText = 'display:flex;flex-direction:column;gap:5px;align-items:flex-start;';
        const TPL_REF = window.SAS_PAPER_TEMPLATES;
        const antiCheatOn = Boolean(TPL_REF?.isAntiCheatEnabled?.(ex));

        if (staffAuth.isAdmin || isExamTaughtByCurrentOfficer(ex)) {
            const rowTop = document.createElement('div');
            rowTop.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:6px;';

            const btnEdit = document.createElement('button');
            btnEdit.type = 'button';
            btnEdit.className = 'btn btn-sm btn-outline';
            btnEdit.textContent = 'Edit Soalan';
            btnEdit.addEventListener('click', () => openEditDigitalExam(ex));

            const btnCopySet = document.createElement('button');
            btnCopySet.type = 'button';
            btnCopySet.className = 'btn btn-sm btn-outline';
            btnCopySet.style.cssText = 'border-color:#d97706;color:#b45309;font-weight:700;background:#fffbeb;';
            btnCopySet.title = 'Save As: Salin kertas & semua soalan ini untuk dijana sebagai Set Baru (kegunaan akan datang)';
            btnCopySet.textContent = '📋 Save As';
            btnCopySet.addEventListener('click', () => {
                window.open(`exam-builder.html?copy_from=${encodeURIComponent(ex.id)}`, '_blank');
            });

            // Kotak Semak Anti-Curang (Default: Untick / Rujukan Dibenarkan)
            const acLabel = document.createElement('label');
            acLabel.className = `anticheat-cb-pill ${antiCheatOn ? 'is-active' : ''}`;
            acLabel.title = 'Tandakan (tick) untuk aktifkan sekatan keluar skrin (3x amaran). Nyah-tanda (untick) jika benarkan pelajar buat rujukan.';
            acLabel.innerHTML = `<input type="checkbox" ${antiCheatOn ? 'checked' : ''}> <span>🛡️ Anti-Curang</span>`;
            const acCb = acLabel.querySelector('input[type="checkbox"]');

            acCb.addEventListener('change', async () => {
                const nextState = acCb.checked;
                acCb.disabled = true;
                acLabel.classList.toggle('is-active', nextState);

                const updPayload = TPL_REF?.buildUpdatedAntiCheatPayload
                    ? TPL_REF.buildUpdatedAntiCheatPayload(ex, nextState)
                    : { sub_modules: ex.sub_modules };

                let { error } = await supabaseClient.from('exams').update(updPayload).eq('id', ex.id);
                if (error && String(error.message || '').includes('paper_meta')) {
                    const fallbackPayload = { sub_modules: updPayload.sub_modules };
                    const retry = await supabaseClient.from('exams').update(fallbackPayload).eq('id', ex.id);
                    error = retry.error;
                }
                acCb.disabled = false;

                if (error) {
                    acCb.checked = !nextState;
                    acLabel.classList.toggle('is-active', !nextState);
                    showAlert('Gagal mengemas kini tetapan Anti-Curang: ' + error.message);
                    return;
                }
                ex.sub_modules = updPayload.sub_modules;
                ex.paper_meta = updPayload.paper_meta;
            });

            const autoAiOn = TPL_REF?.isAutoAiMarkingEnabled ? TPL_REF.isAutoAiMarkingEnabled(ex) : true;
            const aiLabel = document.createElement('label');
            aiLabel.className = `anticheat-cb-pill ${autoAiOn ? 'is-active' : ''}`;
            aiLabel.style.cssText = autoAiOn
                ? 'background:#faf5ff;border-color:rgba(130,80,223,0.45);color:#6e40c9;font-weight:700;'
                : '';
            aiLabel.title = 'Lalai: AKTIF (Tick). AI akan auto-marking jawapan/fail pelajar sebaik sahaja dihantar. Nyah-tanda (Untick) untuk OFF.';
            aiLabel.innerHTML = `<input type="checkbox" ${autoAiOn ? 'checked' : ''}> <span>🤖 Auto-AI</span>`;
            const aiCb = aiLabel.querySelector('input[type="checkbox"]');

            aiCb.addEventListener('change', async () => {
                const nextAi = aiCb.checked;
                aiCb.disabled = true;
                aiLabel.style.cssText = nextAi
                    ? 'background:#faf5ff;border-color:rgba(130,80,223,0.45);color:#6e40c9;font-weight:700;'
                    : '';

                const updAiPayload = TPL_REF?.buildUpdatedAutoAiMarkingPayload
                    ? TPL_REF.buildUpdatedAutoAiMarkingPayload(ex, nextAi)
                    : { sub_modules: ex.sub_modules };

                let { error: aiErr } = await supabaseClient.from('exams').update(updAiPayload).eq('id', ex.id);
                if (aiErr && String(aiErr.message || '').includes('paper_meta')) {
                    const retryAi = await supabaseClient.from('exams').update({ sub_modules: updAiPayload.sub_modules }).eq('id', ex.id);
                    aiErr = retryAi.error;
                }
                aiCb.disabled = false;

                if (aiErr) {
                    aiCb.checked = !nextAi;
                    showAlert('Gagal mengemas kini tetapan Auto-AI: ' + aiErr.message);
                    return;
                }
                ex.sub_modules = updAiPayload.sub_modules;
                ex.paper_meta = updAiPayload.paper_meta;
            });

            rowTop.append(btnEdit, btnCopySet, acLabel, aiLabel);

            const rowBottom = document.createElement('div');
            rowBottom.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:6px;';

            const btnTog = document.createElement('button');
            btnTog.type = 'button';
            btnTog.className = 'btn btn-sm btn-outline';
            btnTog.textContent = ex.is_active ? 'Tutup Sesi' : 'Buka Sesi';
            btnTog.addEventListener('click', async () => {
                await supabaseClient.from('exams').update({ is_active: !ex.is_active }).eq('id', ex.id);
                await loadExams();
            });

            const btnDel = document.createElement('button');
            btnDel.type = 'button';
            btnDel.className = 'btn btn-sm btn-danger-outline';
            btnDel.textContent = 'Padam';
            btnDel.addEventListener('click', async () => {
                if (!window.confirm(`Padam kertas "${ex.title} (${ex.paper_code || '-'})"?`)) return;
                const { error } = await supabaseClient.from('exams').delete().eq('id', ex.id);
                if (error) showAlert('Tidak dapat memadam kertas ini: ' + error.message);
                else await loadExams();
            });

            rowBottom.append(btnTog, btnDel);
            actBox.append(rowTop, rowBottom);
        } else {
            actBox.innerHTML = `<span class="status-pill ${antiCheatOn ? 'status-fail' : 'status-inactive'}">${antiCheatOn ? '🛡️ Anti-Curang Aktif' : '📖 Rujukan Dibenarkan'}</span>`;
        }
        tbody.appendChild(tr);
    });

    if (prevVal && currentExams.some((x) => x.id === prevVal)) {
        selectRes.value = prevVal;
        await loadExamSubmissions(prevVal);
    }
}

// ============================================================================
// 4. ENJIN KERTAS FIZIKAL A4 BERSEPADU (ILKBS v3.1 + JPK TUGASAN + JPK KERTAS KERJA)
// ============================================================================
function isKerjaExamObj(exam) {
    return window.SAS_PAPER_TEMPLATES?.getJpkPaperType?.(exam) === 'KERJA';
}

function paginatePaperItems(items, hasInteractiveBoxes = false, examObj = null) {
    const TPL = window.SAS_PAPER_TEMPLATES;
    const isJpk = Boolean(TPL?.isJpkCoreAbilities?.(examObj));
    const pages = [];
    let current = [];
    let weight = isJpk ? 1.05 : 0;
    const maxWeight = hasInteractiveBoxes ? 5.2 : 5.6;

    items.forEach((entry) => {
        const q = entry.q || {};
        if (TPL?.shouldSkipJpkAutoSection?.(q, examObj)) return;
        const qType = q.question_type || 'MCQ';
        const hasRealInCurrent = current.some((x) => (x.q.question_type || 'MCQ') !== 'ARAHAN');

        if (qType === 'ARAHAN' && hasRealInCurrent && !isJpk) {
            pages.push(current);
            current = [];
            weight = 0;
        }

        const inlineImgBonus = ((String(q.question_text || '').match(/\[IMG/gi) || []).length * 0.18) + (/\[KOTAK\]/i.test(q.question_text || '') ? 0.35 : 0);
        const extraLines = Math.max(0, String(q.question_text || '').split(/\r?\n/).length - 2) * 0.14 + inlineImgBonus;
        const w = (qType === 'ARAHAN' ? 0.9
            : (qType === 'MATCHING' ? 4.4
            : (qType === 'MCQ' ? (q.image_url ? 1.85 : 1.0)
            : (qType === 'STRUKTUR_TEKS' ? (hasInteractiveBoxes ? 1.15 : (q.image_url ? 1.65 : 0.85)) : 2.8)))) + extraLines;

        if (weight + w > maxWeight && hasRealInCurrent) {
            pages.push(current);
            current = [];
            weight = 0;
        }

        current.push(entry);
        weight += w;
    });

    if (current.length) pages.push(current);
    return pages;
}

function drawStaticMatchingLines(stageEl, pairMap, markerOkId, markerWrongId) {
    if (!stageEl) return;
    const svg = stageEl.querySelector('svg');
    if (!svg) return;
    svg.querySelectorAll('line.perm-line').forEach((l) => l.remove());

    const leftBoxes = Array.from(stageEl.querySelectorAll('.st-m-left'));
    const rightBoxes = Array.from(stageEl.querySelectorAll('.st-m-right'));
    const sr = stageEl.getBoundingClientRect();
    if (!sr.width) return;

    leftBoxes.forEach((lb) => {
        const lVal = lb.dataset.val;
        const rVal = pairMap[lVal];
        if (!rVal) return;
        const rb = rightBoxes.find((b) => b.dataset.val === rVal);
        if (!rb) return;

        const b1 = lb.getBoundingClientRect();
        const b2 = rb.getBoundingClientRect();
        const x1 = b1.right - sr.left;
        const y1 = (b1.top + b1.height / 2) - sr.top;
        const x2 = b2.left - sr.left - 4;
        const y2 = (b2.top + b2.height / 2) - sr.top;

        const isOk = lb.dataset.ok === '1';
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        line.setAttribute('class', 'perm-line');
        line.setAttribute('x1', x1);
        line.setAttribute('y1', y1);
        line.setAttribute('x2', x2);
        line.setAttribute('y2', y2);
        line.setAttribute('stroke', isOk ? '#1d4ed8' : '#dc2626');
        line.setAttribute('stroke-width', '2.6');
        line.setAttribute('marker-end', `url(#${isOk ? markerOkId : markerWrongId})`);
        svg.appendChild(line);
    });
}

function buildKerjaPhysicalPaperDom({ container, exam, sub, orderedQuestions, ansByQid, ansRows, psInfo, pvsInfo, studentObj, interactivePsEdit, onMarkInput }) {
    const TPL = window.SAS_PAPER_TEMPLATES;
    const merged = orderedQuestions.map((q) => {
        const ans = ansByQid[q.id] || { id: q.id, question_id: q.id };
        if (!ans._compliance) {
            if (ans.graded_by_ps || (sub && sub.verify_status && sub.verify_status !== 'SELESAI')) {
                ans._compliance = (Number(ans.marks_awarded || 0) > 0 || ans.is_correct) ? 'PATUH' : 'TIDAK_PATUH';
            } else {
                ans._compliance = 'UNMARKED';
            }
        }
        return { q, ans };
    });

    const checklistPages = TPL.paginateKerjaIndicators(merged, exam);
    const totalPages = 2 + checklistPages.length;
    const reportInfo = TPL.extractKerjaReportFromAnswers(ansRows || []);

    // 1. MUKA SURAT 1: KULIT KERTAS KERJA JPK
    const frontSheet = document.createElement('div');
    frontSheet.className = 'ilkbs-a4-sheet';
    frontSheet.innerHTML = TPL.renderFrontCoverHtml({
        exam,
        student: studentObj,
        submission: sub,
        totalPages,
        showMarks: true
    });
    container.appendChild(frontSheet);

    // 2. MUKA SURAT 2: ARAHAN, TEM, LANGKAH KERJA & SOALAN (+ RINGKASAN PAUTAN LAPORAN NO-PRINT)
    const reportBadgeSlot = reportInfo.parsedDrive?.isValidUrl ? `
        <div class="no-print" style="margin-top:16px;padding:10px 14px;background:#f0f8ff;border:1.5px solid #0969da;border-radius:8px;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;font-size:12.5px;">
            <div>
                <strong style="color:#0a3069;">📄 Laporan Amali Pelajar Dilampirkan (${escapeHtml(reportInfo.parsedDrive.label)})</strong>
                ${reportInfo.studentNote ? `<div style="font-size:11.5px;color:#334155;margin-top:2px;">Catatan Pelatih: ${escapeHtml(reportInfo.studentNote)}</div>` : ''}
            </div>
            <a href="${escapeHtml(reportInfo.parsedDrive.openUrl)}" target="_blank" rel="noopener" class="btn btn-sm btn-accent" style="text-decoration:none;">↗ Buka Laporan Google Drive</a>
        </div>
    ` : '';

    const page2Sheet = document.createElement('div');
    page2Sheet.className = 'ilkbs-a4-sheet';
    page2Sheet.innerHTML = TPL.renderJpkKerjaPage2Html({
        exam,
        pageNo: 2,
        totalPages,
        extraSlotHtml: reportBadgeSlot
    });
    container.appendChild(page2Sheet);

    // 3. MUKA SURAT 3+: SENARAI SEMAK PENUNJUK KEBOLEHAN TERAS
    const checklistSheets = [];
    let runningGrp = '';
    checklistPages.forEach((entries, idx) => {
        const pageNo = 3 + idx;
        const isLast = (idx === checklistPages.length - 1);
        const cSheet = document.createElement('div');
        cSheet.className = 'ilkbs-a4-sheet';
        cSheet.innerHTML = TPL.renderJpkKerjaChecklistSheetHtml({
            exam,
            student: studentObj,
            submission: sub,
            ps: psInfo,
            pvs: pvsInfo,
            entries,
            prevGroupLabel: runningGrp,
            pageNo,
            totalPages,
            isLastPage: isLast,
            interactivePs: interactivePsEdit === true,
            showMarks: interactivePsEdit !== true
        });
        if (entries.length) runningGrp = entries[entries.length - 1].groupLabel || runningGrp;
        container.appendChild(cSheet);
        checklistSheets.push(cSheet);
    });

    // Bind interaksi klik kotak Patuh / Tidak Patuh & Catatan PP
    if (interactivePsEdit === true) {
        const findAnsObj = (idStr) => {
            return (ansRows || []).find((a) => String(a.id) === String(idStr) || String(a.question_id) === String(idStr))
                || merged.find((m) => String(m.ans?.id) === String(idStr) || String(m.q?.id) === String(idStr))?.ans;
        };

        const syncDomCheckboxes = () => {
            container.querySelectorAll('.jpk-chk-row').forEach((rowEl) => {
                const aid = rowEl.dataset.ansId;
                const aObj = findAnsObj(aid);
                if (!aObj) return;
                const pBox = rowEl.querySelector('.btn-kerja-chk[data-choice="PATUH"]');
                const tBox = rowEl.querySelector('.btn-kerja-chk[data-choice="TIDAK_PATUH"]');
                const isP = aObj._compliance === 'PATUH';
                const isT = aObj._compliance === 'TIDAK_PATUH';
                if (pBox) {
                    pBox.textContent = isP ? '✓' : '';
                    pBox.classList.toggle('checked-patuh', isP);
                }
                if (tBox) {
                    tBox.textContent = isT ? '✓' : '';
                    tBox.classList.toggle('checked-tidak', isT);
                }
                if (isP || isT) rowEl.classList.remove('chk-missing-err');
            });
            if (onMarkInput) onMarkInput();
        };

        container.querySelectorAll('.btn-kerja-chk').forEach((box) => {
            box.addEventListener('click', () => {
                const aid = box.dataset.id;
                const choice = box.dataset.choice; // 'PATUH' | 'TIDAK_PATUH'
                const aObj = findAnsObj(aid);
                if (!aObj) return;
                const qMax = Number(aObj.exam_questions?.marks) || 1;
                aObj._compliance = choice;
                aObj.marks_awarded = choice === 'PATUH' ? qMax : 0;
                aObj.is_correct = choice === 'PATUH';
                aObj.graded_by_ps = true;
                syncDomCheckboxes();
            });
        });

        container.querySelectorAll('.btn-kerja-all-patuh').forEach((btn) => {
            btn.addEventListener('click', () => {
                merged.forEach(({ q, ans }) => {
                    const qMax = Number(q.marks) || 1;
                    ans._compliance = 'PATUH';
                    ans.marks_awarded = qMax;
                    ans.is_correct = true;
                    ans.graded_by_ps = true;
                });
                syncDomCheckboxes();
            });
        });

        container.querySelectorAll('.btn-kerja-clear-all').forEach((btn) => {
            btn.addEventListener('click', () => {
                merged.forEach(({ ans }) => {
                    ans._compliance = 'UNMARKED';
                    ans.marks_awarded = 0;
                    ans.is_correct = false;
                });
                syncDomCheckboxes();
            });
        });

        container.querySelectorAll('.inp-kerja-rem').forEach((inp) => {
            inp.addEventListener('input', () => {
                const aObj = findAnsObj(inp.dataset.id);
                if (aObj) aObj.ps_remark = inp.value;
            });
        });
    }

    return {
        isKerja: true,
        frontSheet,
        backSheet: checklistSheets[checklistSheets.length - 1] || null,
        totalPages,
        studentObj
    };
}

function buildUnifiedPhysicalPaperDom({ container, exam, sub, allQuestions, ansRows, psInfo, pvsInfo, pplInfo = null, interactivePsEdit = null, onMarkInput = null }) {
    const TPL = window.SAS_PAPER_TEMPLATES;
    TPL.injectPaperStyles();
    container.innerHTML = '';

    const ansByQid = {};
    (ansRows || []).forEach((a) => {
        const qid = a.question_id || a.exam_questions?.id;
        if (qid) ansByQid[qid] = a;
    });

    const orderedQuestions = (allQuestions && allQuestions.length > 0)
        ? [...allQuestions].sort((a, b) => (a.question_no || 1) - (b.question_no || 1))
        : (ansRows || []).map((a) => a.exam_questions || {}).sort((a, b) => (a.question_no || 1) - (b.question_no || 1));

    const group = groups.find((g) => g.id === activeGroupId);
    const studentObj = {
        full_name: sub.students_master?.full_name || '-',
        ic_number: sub.student_ic,
        course_code: sub.students_master?.course_code || group?.code || '-',
        semester: sub.students_master?.semester || exam?.semester || group?.current_semester || 'Sem 1'
    };

    // CABANG KHAS: KERTAS KERJA CORE ABILITIES JPK (3 MUKA SURAT + SENARAI SEMAK PP)
    if (isKerjaExamObj(exam)) {
        return buildKerjaPhysicalPaperDom({
            container, exam, sub, orderedQuestions, ansByQid, ansRows, psInfo, pvsInfo, studentObj, interactivePsEdit, onMarkInput
        });
    }

    const isJpkPaper = Boolean(TPL.isJpkCoreAbilities?.(exam));
    const hasBack = typeof TPL.hasBackCover === 'function' ? TPL.hasBackCover(exam) : true;

    const merged = orderedQuestions.map((q) => {
        const ans = ansByQid[q.id] || {};
        if ((q.question_type || 'MCQ') === 'MATCHING') {
            ans.marks_awarded = computeMatchingScore(q, ans);
        } else if ((q.question_type || 'MCQ') === 'STRUKTUR_TEKS' && !ans.graded_by_ps) {
            ans.marks_awarded = computeShortTextScore(q, ans);
        }
        return { q, ans };
    });

    const questionSheets = paginatePaperItems(merged, interactivePsEdit !== null, exam);
    const totalPages = 1 + questionSheets.length + (hasBack ? 1 : 0);

    const frontSheet = document.createElement('div');
    frontSheet.className = 'ilkbs-a4-sheet';
    frontSheet.innerHTML = TPL.renderFrontCoverHtml({
        exam,
        student: studentObj,
        submission: sub,
        totalPages,
        showMarks: true
    });
    container.appendChild(frontSheet);

    let dispNo = 0;
    const matchDrawCallbacks = [];

    questionSheets.forEach((sheetEntries, sIdx) => {
        const pageNo = sIdx + 2;
        const isLastQSheet = (sIdx === questionSheets.length - 1);
        const sheetEl = document.createElement('div');
        sheetEl.className = 'ilkbs-a4-sheet';
        sheetEl.innerHTML = TPL.renderRunningHeader(exam?.paper_code || '-', pageNo, totalPages, true, exam) +
            (isJpkPaper && sIdx === 0 && typeof TPL.renderJpkPage2IntroHtml === 'function' ? TPL.renderJpkPage2IntroHtml(exam) : '');

        const itemsWrap = document.createElement('div');
        itemsWrap.style.cssText = 'display:flex;flex-direction:column;gap:14px;';

        sheetEntries.forEach(({ q, ans }) => {
            const qType = q.question_type || 'MCQ';

            if (qType === 'ARAHAN') {
                const secHtml = TPL.renderSectionHeaderHtml(q, exam);
                if (secHtml) {
                    const secBlock = document.createElement('div');
                    secBlock.innerHTML = secHtml;
                    itemsWrap.appendChild(secBlock);
                }
                return;
            }

            dispNo++;
            const maxM = Number(q.marks) || 1;
            const isInlineBlank = Boolean(TPL.hasInlineBlanks?.(q));
            const numBlanks = isInlineBlank ? TPL.countInlineBlanks(q.question_text) : 0;
            const parsedBlanks = isInlineBlank ? TPL.parseSavedBlanks(ans, numBlanks) : [];

            const qBlock = document.createElement('div');
            qBlock.style.cssText = isJpkPaper
                ? 'padding:4px 10px 10px;'
                : 'padding-bottom:10px;border-bottom:1px dashed #e2e8f0;';

            const imgHtml = q.image_url
                ? `<div style="margin:8px 0 10px;text-align:center;"><img src="${escapeHtml(q.image_url)}" style="max-height:190px;max-width:100%;border:1px solid #cbd5e1;border-radius:4px;padding:4px;background:#fff;"></div>`
                : '';

            const awardedVal = ans.marks_awarded ?? 0;
            const isZeroMark = Number(awardedVal) <= 0;
            const redScoreBadge = qType === 'MCQ'
                ? `<span style="font-size:12px;font-weight:900;color:#dc2626;white-space:nowrap;">${ans.is_correct ? `✓ ${maxM}/${maxM}` : `✗ 0/${maxM}`}</span>`
                : `<span style="font-size:12px;font-weight:900;color:#dc2626;border:1.5px solid #dc2626;background:#fff5f5;padding:1px 8px;border-radius:999px;white-space:nowrap;"><span class="live-q-sym" data-ansid="${ans.id || ''}">${isZeroMark ? '✗' : '✓'}</span> <span class="live-q-awarded" data-ansid="${ans.id || ''}">${awardedVal}</span> / ${maxM}m</span>`;

            const stemHtml = isInlineBlank
                ? TPL.renderInlineBlanksHtml(q.question_text || '', parsedBlanks, { mode: 'print' })
                : richFmt(q.question_text || '');

            qBlock.innerHTML = `
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:6px;">
                    <div style="font-size:13px;line-height:${isInlineBlank ? '1.85' : '1.48'};white-space:pre-line;color:#000;"><strong>${dispNo}.</strong> &nbsp;${stemHtml}</div>
                    ${redScoreBadge}
                </div>
                ${imgHtml}
            `;

            const bodyWrap = document.createElement('div');
            bodyWrap.style.paddingLeft = qType === 'MATCHING' ? '0' : '20px';

            if (qType === 'MCQ') {
                const chosenLetter = String(ans.selected_option || '').toUpperCase();
                const correctLetter = String(q.correct_answer || '').toUpperCase();
                ['A', 'B', 'C', 'D'].forEach((letter) => {
                    const isChosen = chosenLetter === letter;
                    const isCorrectOpt = correctLetter === letter;
                    const optTxt = q[`option_${letter.toLowerCase()}`] || '';
                    const row = document.createElement('div');
                    row.style.cssText = 'display:flex;align-items:flex-start;gap:10px;padding:3px 6px;font-size:12.5px;color:#000;';
                    row.innerHTML = `
                        <span style="display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:999px;font-weight:800;flex-shrink:0;${isChosen ? 'border:2px solid #1d4ed8;color:#1e3a8a;background:#dbeafe;' : ''}">${letter}.</span>
                        <span style="padding-top:1px;">
                            ${richFmt(optTxt)}
                            ${isChosen ? `<strong style="color:#dc2626;font-size:14px;margin-left:6px;">${ans.is_correct ? '✓' : '✗'}</strong>` : ''}
                            ${(!ans.is_correct && isCorrectOpt && interactivePsEdit) ? `<span class="no-print" style="font-size:11px;font-weight:700;color:#16a34a;margin-left:6px;">(Skema: ${letter})</span>` : ''}
                        </span>
                    `;
                    bodyWrap.appendChild(row);
                });

            } else if (qType === 'MATCHING') {
                let rawJson = {};
                try { rawJson = JSON.parse(ans.answer_text || '{}') || {}; } catch (_) {}

                const sPairs = {};
                Object.keys(rawJson).forEach((k) => {
                    if (k !== '_right_order') sPairs[k] = rawJson[k];
                });

                const keyPairs = Array.isArray(q.matching_pairs) ? q.matching_pairs : [];
                const leftArr = keyPairs.map((p) => p.left);

                let rightList = [];
                if (Array.isArray(rawJson._right_order) && rawJson._right_order.length > 0) {
                    rightList = [...rawJson._right_order];
                } else {
                    keyPairs.forEach((p) => { if (p.right && !rightList.includes(p.right)) rightList.push(p.right); });
                    Object.values(sPairs).forEach((v) => { if (v && !rightList.includes(v)) rightList.push(v); });
                }

                const uid = `${q.id}_${Math.random().toString(36).slice(2, 6)}`;
                const markerOkId = `mok_${uid}`;
                const markerWrongId = `mwr_${uid}`;

                bodyWrap.innerHTML = `
                    <div class="static-match-stage" style="position:relative;display:grid;grid-template-columns:1fr 1.25fr;gap:42px;align-items:start;margin-top:4px;">
                        <svg style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2;overflow:visible;">
                            <defs>
                                <marker id="${markerOkId}" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
                                    <path d="M0,0 L0,6 L7,3 z" fill="#1d4ed8"></path>
                                </marker>
                                <marker id="${markerWrongId}" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
                                    <path d="M0,0 L0,6 L7,3 z" fill="#dc2626"></path>
                                </marker>
                            </defs>
                        </svg>
                        <div style="display:flex;flex-direction:column;gap:10px;z-index:3;">
                            ${leftArr.map((lTxt, i) => {
                                const chosenR = sPairs[lTxt] || '';
                                const expectedR = keyPairs[i]?.right || '';
                                const ok = chosenR.trim().toUpperCase() === expectedR.trim().toUpperCase();
                                return `
                                    <div class="st-m-left" data-val="${escapeHtml(lTxt)}" data-ok="${ok ? '1' : '0'}"
                                        style="border:1.6px solid #000;border-radius:9px;padding:8px 10px;background:#fff;font-size:12px;font-weight:600;display:flex;align-items:center;justify-content:space-between;gap:6px;">
                                        <span>${i + 1}. ${richFmt(lTxt)} <strong style="color:#dc2626;margin-left:4px;">${ok ? '✓' : '✗'}</strong></span>
                                        <span style="width:9px;height:9px;border-radius:50%;background:#1d4ed8;flex-shrink:0;"></span>
                                    </div>
                                `;
                            }).join('')}
                        </div>
                        <div style="display:flex;flex-direction:column;gap:10px;z-index:3;">
                            ${rightList.map((rTxt) => `
                                <div class="st-m-right" data-val="${escapeHtml(rTxt)}"
                                    style="border:1.6px solid #000;border-radius:4px;padding:8px 10px;background:#fff;font-size:11.5px;line-height:1.38;display:flex;align-items:center;gap:6px;">
                                    <span style="width:9px;height:9px;border-radius:50%;border:2px solid #1d4ed8;background:#fff;flex-shrink:0;"></span>
                                    <span style="white-space:pre-line;">${richFmt(rTxt)}</span>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                `;
                const stageEl = bodyWrap.querySelector('.static-match-stage');
                matchDrawCallbacks.push(() => drawStaticMatchingLines(stageEl, sPairs, markerOkId, markerWrongId));

            } else if (qType === 'RUBRIK_SKALA') {
                bodyWrap.style.paddingLeft = '0';
                const rubMode = TPL.getRubricScaleMode ? TPL.getRubricScaleMode(q) : 'WIM_03_RATIO';
                const maxScaleNum = rubMode === 'ILKBS_05' ? 5 : 3;
                const rItems = TPL.extractRubricScaleItems ? TPL.extractRubricScaleItems(q) : [];
                const rParsed = TPL.parseRubricScaleScores ? TPL.parseRubricScaleScores(ans, rItems.length, maxScaleNum) : { scores: [], note: '', aiSummary: '', studentPlainNote: '', fileList: [] };

                if (!Array.isArray(ans._rubric_scores) || ans._rubric_scores.length !== rItems.length) {
                    ans._rubric_scores = [...rParsed.scores];
                }

                // Pastikan marks_awarded selaras dengan pengiraan nisbah jika skor sudah wujud
                if (TPL.computeRubricScaleSummary) {
                    const initSum = TPL.computeRubricScaleSummary(q, ans._rubric_scores);
                    if (initSum.hasAnyScore) {
                        ans.marks_awarded = initSum.scaledEarned;
                    }
                }

                const attachLinkHtml = ans.answer_file_url
                    ? `<div class="no-print" style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;">
                           <button type="button" class="btn btn-sm btn-primary btn-preview-side-doc" data-file-url="${escapeHtml(ans.answer_file_url)}" data-file-label="Soalan ${dispNo}">👁️ Pratonton Fail di Panel Kiri</button>
                           <a href="${escapeHtml(ans.answer_file_url)}" target="_blank" rel="noopener" class="btn btn-sm btn-outline" style="text-decoration:none;">📎 Buka Tab Baharu ↗</a>
                       </div>`
                    : '';
                const stNoteHtml = rParsed.studentPlainNote
                    ? `<div style="font-size:12px;color:#1e3a8a;background:#f0f8ff;border:1px solid #bfdbfe;border-radius:6px;padding:6px 10px;margin-bottom:8px;"><strong>📝 Catatan Pelajar:</strong> ${escapeHtml(rParsed.studentPlainNote)}</div>`
                    : '';

                const matrixHtml = TPL.renderOaRubricMatrixHtml
                    ? TPL.renderOaRubricMatrixHtml({
                        question: q,
                        answer: { ...ans, _rubric_scores: ans._rubric_scores },
                        interactivePs: interactivePsEdit === true,
                        showMarks: true
                    })
                    : '';

                bodyWrap.innerHTML = `
                    ${attachLinkHtml}
                    ${stNoteHtml}
                    ${matrixHtml}
                    ${(interactivePsEdit === null && rParsed.note)
                        ? `<div style="margin-top:6px;font-size:11.5px;color:#dc2626;font-style:italic;font-weight:600;">Catatan Pemeriksa: ${escapeHtml(rParsed.note)}</div>`
                        : ''}
                `;

                bodyWrap.querySelector('.btn-preview-side-doc')?.addEventListener('click', (ev) => {
                    const url = ev.currentTarget.dataset.fileUrl;
                    const lbl = ev.currentTarget.dataset.fileLabel;
                    if (url && typeof previewAttachmentInSidePanel === 'function') {
                        previewAttachmentInSidePanel(url, lbl, rParsed.studentPlainNote || '');
                    }
                });

                if (interactivePsEdit !== null && ans.id) {
                    const canEdit = interactivePsEdit === true;
                    const penBox = document.createElement('div');
                    penBox.className = 'red-pen-box no-print';
                    penBox.innerHTML = `
                        ${rParsed.aiSummary ? `<div style="font-size:11.5px;color:#6b21a8;margin-bottom:5px;"><strong>🤖 Ulasan / Cadangan AI:</strong> ${escapeHtml(rParsed.aiSummary)} (Markah AI: ${ans.ai_suggested_marks ?? ans.marks_awarded ?? 0}/${maxM}m)</div>` : ''}
                        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:10px;">
                            <div style="display:flex;align-items:center;gap:6px;">
                                <label style="font-size:11.5px;font-weight:800;color:#dc2626;">✏️ Markah Diperoleh (/${maxM}):</label>
                                <input type="number" class="inp-grade-mark" data-id="${ans.id}" min="0" max="${maxM}" step="0.1" value="${ans.marks_awarded ?? 0}" ${canEdit ? '' : 'disabled'}
                                    style="width:82px;padding:4px 6px;border:2px solid #dc2626;border-radius:6px;font-weight:900;color:#dc2626;text-align:center;background:#fff;">
                            </div>
                            <input type="text" class="inp-grade-rem" data-id="${ans.id}" value="${escapeHtml(rParsed.note || '')}" ${canEdit ? '' : 'disabled'}
                                placeholder="Catatan / pembetulan ulasan pemeriksa PP / PS (Pilihan)..."
                                style="flex:1;min-width:180px;padding:4px 8px;border:1px solid #fca5a5;border-radius:6px;font-size:12px;color:#991b1b;background:#fff;">
                        </div>
                    `;
                    bodyWrap.appendChild(penBox);

                    // Bind clickable 0..3 (× Nisbah 1..3) or 0..5 cells inside RUBRIK_SKALA matrix
                    const syncMatrixDom = () => {
                        bodyWrap.querySelectorAll('.oa-rubric-item-row').forEach((rowEl) => {
                            const rIdx = Number(rowEl.dataset.itemIdx);
                            const ratioVal = Number(rowEl.dataset.ratio) || 1;
                            const val = ans._rubric_scores[rIdx];
                            const hasVal = val !== null && val !== undefined;

                            rowEl.querySelectorAll('.oa-rubric-score-cell').forEach((cell) => {
                                const cVal = Number(cell.dataset.scoreVal);
                                const picked = hasVal && Number(val) === cVal;
                                cell.classList.toggle('is-picked', picked);
                                cell.innerHTML = picked ? '<span class="oa-rubric-tick">✓</span>' : '';
                            });
                            const obtCell = rowEl.querySelector('.oa-rubric-obt-cell');
                            if (obtCell) obtCell.textContent = hasVal ? String(Number(val) * ratioVal) : '';
                        });

                        const sumObj = TPL.computeRubricScaleSummary
                            ? TPL.computeRubricScaleSummary(q, ans._rubric_scores)
                            : { rawEarned: 0, scaledEarned: 0, hasAnyScore: false };

                        const rawSpan = bodyWrap.querySelector('.oa-rubric-raw-val');
                        if (rawSpan) rawSpan.textContent = sumObj.hasAnyScore ? String(sumObj.rawEarned) : '';

                        const totSpan = bodyWrap.querySelector('.oa-rubric-total-val');
                        if (totSpan) totSpan.textContent = sumObj.hasAnyScore ? String(sumObj.scaledEarned) : '0';

                        ans.marks_awarded = sumObj.scaledEarned;
                        const markInp = penBox.querySelector('.inp-grade-mark');
                        if (markInp) markInp.value = String(sumObj.scaledEarned);

                        const badgeSpan = container.querySelector(`.live-q-awarded[data-ansid="${ans.id}"]`);
                        const symSpan = container.querySelector(`.live-q-sym[data-ansid="${ans.id}"]`);
                        if (badgeSpan) badgeSpan.textContent = String(sumObj.scaledEarned);
                        if (symSpan) symSpan.textContent = sumObj.scaledEarned <= 0 ? '✗' : '✓';

                        if (onMarkInput) onMarkInput();
                    };

                    if (canEdit) {
                        bodyWrap.querySelectorAll('.oa-rubric-score-cell.is-clickable').forEach((cell) => {
                            cell.addEventListener('click', () => {
                                const rIdx = Number(cell.dataset.itemIdx);
                                const cVal = Number(cell.dataset.scoreVal);
                                ans._rubric_scores[rIdx] = cVal;
                                ans.graded_by_ps = true;
                                syncMatrixDom();
                            });
                        });

                        bodyWrap.querySelector('.btn-oa-fill-max')?.addEventListener('click', () => {
                            ans._rubric_scores = rItems.map(() => maxScaleNum);
                            ans.graded_by_ps = true;
                            syncMatrixDom();
                        });

                        bodyWrap.querySelector('.btn-oa-clear-scores')?.addEventListener('click', () => {
                            ans._rubric_scores = rItems.map(() => null);
                            syncMatrixDom();
                        });
                    }
                }
            } else {
                const fileHtml = ans.answer_file_url
                    ? (/^https?:\/\/(drive|docs)\.google\.com/i.test(ans.answer_file_url)
                        ? `<a href="${escapeHtml(ans.answer_file_url)}" target="_blank" rel="noopener" class="btn btn-sm btn-accent no-print" style="margin:4px 0;text-decoration:none;">📄 Buka Laporan Google Drive Pelajar ↗</a>`
                        : (ans.answer_file_url.split('?')[0].toLowerCase().endsWith('.pdf') || /\.(docx?|xlsx?|csv)$/i.test(ans.answer_file_url.split('?')[0])
                            ? `<div class="no-print" style="display:flex;flex-wrap:wrap;gap:6px;margin:4px 0;">
                                   <button type="button" class="btn btn-sm btn-primary btn-preview-side-doc" data-file-url="${escapeHtml(ans.answer_file_url)}" data-file-label="Soalan ${dispNo}">👁️ Pratonton di Panel Kiri</button>
                                   <a href="${escapeHtml(ans.answer_file_url)}" target="_blank" rel="noopener" class="btn btn-sm btn-outline">📎 Buka Tab Baharu ↗</a>
                               </div>`
                            : `<img src="${escapeHtml(ans.answer_file_url)}" style="max-height:210px;max-width:100%;border:1px solid #64748b;border-radius:4px;padding:4px;background:#fff;margin:4px 0;display:block;">`))
                    : '';

                const ansTextHtml = isInlineBlank
                    ? ''
                    : (ans.answer_text
                        ? `<div style="display:inline-block;min-width:240px;max-width:100%;padding:5px 10px;border-bottom:2px solid #1d4ed8;background:#f8fafc;font-size:13.5px;font-weight:700;color:#1e3a8a;white-space:pre-line;">${escapeHtml(ans.answer_text)}</div>`
                        : (!ans.answer_file_url ? `<div style="font-size:12px;color:#94a3b8;font-style:italic;">(Tiada jawapan ditaip)</div>` : ''));

                bodyWrap.innerHTML = `
                    ${fileHtml}
                    ${ansTextHtml}
                    ${(interactivePsEdit === null && ans.ps_remark)
                        ? `<div style="margin-top:4px;font-size:11.5px;color:#dc2626;font-style:italic;font-weight:600;">Catatan PS: ${escapeHtml(ans.ps_remark)}</div>`
                        : ''}
                `;
                bodyWrap.querySelector('.btn-preview-side-doc')?.addEventListener('click', (ev) => {
                    const url = ev.currentTarget.dataset.fileUrl;
                    const lbl = ev.currentTarget.dataset.fileLabel;
                    if (url && typeof previewAttachmentInSidePanel === 'function') {
                        previewAttachmentInSidePanel(url, lbl, '');
                    }
                });

                if (interactivePsEdit !== null && ans.id) {
                    const canEdit = interactivePsEdit === true;
                    const penBox = document.createElement('div');
                    penBox.className = 'red-pen-box no-print';
                    penBox.innerHTML = `
                        ${q.rubric ? `<div style="font-size:11.5px;color:#334155;margin-bottom:5px;"><strong>📌 Skema / Rubrik:</strong> ${escapeHtml(q.rubric)}</div>` : ''}
                        ${ans.ai_feedback ? `<div style="font-size:11.5px;color:#6b21a8;margin-bottom:5px;"><strong>🤖 Cadangan AI:</strong> ${escapeHtml(ans.ai_feedback)} (${ans.ai_suggested_marks ?? 0}/${maxM}m)</div>` : ''}
                        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:10px;">
                            <div style="display:flex;align-items:center;gap:6px;">
                                <label style="font-size:11.5px;font-weight:800;color:#dc2626;">✏️ Markah Pen Merah (0 - ${maxM}):</label>
                                <input type="number" class="inp-grade-mark" data-id="${ans.id}" min="0" max="${maxM}" step="0.5" value="${ans.marks_awarded ?? 0}" ${canEdit ? '' : 'disabled'}
                                    style="width:72px;padding:4px 6px;border:2px solid #dc2626;border-radius:6px;font-weight:900;color:#dc2626;text-align:center;background:#fff;">
                            </div>
                            <input type="text" class="inp-grade-rem" data-id="${ans.id}" value="${escapeHtml(ans.ps_remark || '')}" ${canEdit ? '' : 'disabled'}
                                placeholder="Catatan pen merah pemeriksa PS (Pilihan)..."
                                style="flex:1;min-width:180px;padding:4px 8px;border:1px solid #fca5a5;border-radius:6px;font-size:12px;color:#991b1b;background:#fff;">
                        </div>
                    `;
                    bodyWrap.appendChild(penBox);
                }
            }

            qBlock.appendChild(bodyWrap);
            if (isJpkPaper) {
                const mDiv = document.createElement('div');
                mDiv.style.cssText = 'text-align:right;font-size:12.5px;color:#000;margin-top:4px;';
                mDiv.textContent = `(${maxM} markah)`;
                qBlock.appendChild(mDiv);
            }
            itemsWrap.appendChild(qBlock);
        });

        sheetEl.appendChild(itemsWrap);
        if (!hasBack && isLastQSheet && typeof TPL.renderEndOfPaperMarker === 'function') {
            sheetEl.insertAdjacentHTML('beforeend', TPL.renderEndOfPaperMarker());
        }
        sheetEl.insertAdjacentHTML('beforeend', TPL.renderFooter('Version 3.1 (2022)', exam));
        container.appendChild(sheetEl);
    });

    let backSheet = null;
    if (hasBack) {
        backSheet = document.createElement('div');
        backSheet.className = 'ilkbs-a4-sheet';
        backSheet.innerHTML = TPL.renderBackCoverHtml({
            exam,
            submission: sub,
            ps: psInfo,
            pvs: pvsInfo,
            ppl: pplInfo,
            totalPages,
            pageNo: totalPages,
            showMarks: true
        });
        container.appendChild(backSheet);
    }

    setTimeout(() => { matchDrawCallbacks.forEach((fn) => fn()); }, 70);

    if (onMarkInput) {
        container.querySelectorAll('.inp-grade-mark').forEach((inp) => {
            inp.addEventListener('input', () => {
                const v = parseFloat(inp.value) || 0;
                const badgeSpan = container.querySelector(`.live-q-awarded[data-ansid="${inp.dataset.id}"]`);
                const symSpan = container.querySelector(`.live-q-sym[data-ansid="${inp.dataset.id}"]`);
                if (badgeSpan) badgeSpan.textContent = v;
                if (symSpan) symSpan.textContent = v <= 0 ? '✗' : '✓';
                onMarkInput();
            });
        });
    }

    return { isKerja: false, frontSheet, backSheet, totalPages, studentObj };
}

// ============================================================================
// 5. MEJA SEMAKAN 2-PERINGKAT (PS / PP -> PVS -> e-PORTFOLIO)
// ============================================================================
// ============================================================================
// PENGAWAL LACI TINDAKAN SEMAKAN (PS / PP / PVS / PPD / PPL) DI BAR ATAS
// ============================================================================
function getRolePairForExam(exam) {
    const TPL = window.SAS_PAPER_TEMPLATES;
    if (TPL?.getExamRolePair) return TPL.getExamRolePair(exam || {});
    return {
        stage1Code: 'PS',
        stage1Full: 'Pengajar Subjek (PS)',
        stage2Code: 'PVS',
        stage2Full: 'Pegawai Verifikasi Subjek (PVS)',
        stage3Code: null,
        stage3Full: '',
        category: 'Subjek Umum',
        isUmumNonTech: true
    };
}

function setGradeActionDrawerOpen(isOpen) {
    const drawer = document.getElementById('grade-action-drawer');
    const toggleBtn = document.getElementById('btn-toggle-grade-drawer');
    const stageList = document.getElementById('grade-answers-list');
    if (!drawer) return;

    drawer.classList.toggle('hidden', !isOpen);
    toggleBtn?.classList.toggle('is-open', isOpen);
    if (stageList) stageList.style.paddingBottom = isOpen ? '125px' : '36px';
    updateGradeActionToggleLabel(toggleBtn?.dataset?.lastPct || '');

    if (isOpen && (activeGradingMode === 'PS' || activeGradingMode === 'PPL')) {
        setTimeout(() => document.getElementById('grade-ps-comment')?.focus(), 60);
    }
}

function updateGradeActionToggleLabel(livePctText = '') {
    const toggleBtn = document.getElementById('btn-toggle-grade-drawer');
    const drawer = document.getElementById('grade-action-drawer');
    if (!toggleBtn || !activeGradingExam) return;
    if (livePctText !== undefined) toggleBtn.dataset.lastPct = livePctText;

    const isOpen = drawer && !drawer.classList.contains('hidden');
    const arrow = isOpen ? '▴' : '▾';
    const pair = getRolePairForExam(activeGradingExam);
    const pctPart = livePctText ? ` (${livePctText})` : '';

    if (activeGradingMode === 'PPL') {
        toggleBtn.textContent = `🏅 Tindakan PPL${pctPart} ${arrow}`;
    } else if (activeGradingMode === 'PVS') {
        toggleBtn.textContent = `✅ Tindakan ${pair.stage2Code}${pctPart} ${arrow}`;
    } else {
        toggleBtn.textContent = `✍️ Tindakan ${pair.stage1Code}${pctPart} ${arrow}`;
    }
}

document.getElementById('btn-toggle-grade-drawer')?.addEventListener('click', () => {
    const drawer = document.getElementById('grade-action-drawer');
    const willOpen = drawer ? drawer.classList.contains('hidden') : true;
    setGradeActionDrawerOpen(willOpen);
});
document.getElementById('btn-hide-grade-drawer')?.addEventListener('click', () => {
    setGradeActionDrawerOpen(false);
});

document.getElementById('result-exam-select').addEventListener('change', (e) => loadExamSubmissions(e.target.value));

async function loadExamSubmissions(examId) {
    const tbody = document.getElementById('results-tbody');
    if (!examId) { tbody.innerHTML = '<tr><td colspan="5">Pilih kertas penilaian di atas.</td></tr>'; return; }

    const TPL = window.SAS_PAPER_TEMPLATES;
    const exam = currentExams.find((x) => x.id === examId);
    const isKerja = isKerjaExamObj(exam);
    const isJpk = Boolean(TPL?.isJpkCoreAbilities?.(exam));

    const { data: subs, error } = await supabaseClient
        .from('submissions')
        .select('*, students_master(full_name, course_code, course_name, semester)')
        .eq('exam_id', examId)
        .order('submitted_at', { ascending: false });

    if (error) { tbody.innerHTML = '<tr><td colspan="5">Gagal memuatkan rekod.</td></tr>'; return; }
    let filteredSubs = subs || [];
    if (activeGroupId && !isCohortGroupId(activeGroupId)) {
        const selGrp = groups.find((g) => String(g.id) === String(activeGroupId));
        if (selGrp?.code) {
            filteredSubs = filteredSubs.filter((s) => !s.students_master?.course_code || s.students_master.course_code === selGrp.code);
        }
    }
    currentSubmissions = filteredSubs;
    tbody.innerHTML = '';

    if (!currentSubmissions.length) {
        tbody.innerHTML = '<tr><td colspan="5">Belum ada pelajar menghantar jawapan / laporan bagi kertas ini.</td></tr>';
        return;
    }

    // Dapatkan pautan laporan Google Drive jika ada supaya boleh dibuka terus dari jadual
    const reportBySubId = {};
    if (currentSubmissions.length > 0) {
        const subIds = currentSubmissions.map((s) => s.id);
        const { data: ansLinks } = await supabaseClient
            .from('submission_answers')
            .select('submission_id, answer_file_url, answer_text')
            .in('submission_id', subIds);

        const grouped = {};
        (ansLinks || []).forEach((r) => {
            if (!grouped[r.submission_id]) grouped[r.submission_id] = [];
            grouped[r.submission_id].push(r);
        });
        Object.keys(grouped).forEach((sid) => {
            if (TPL?.extractKerjaReportFromAnswers) {
                reportBySubId[sid] = TPL.extractKerjaReportFromAnswers(grouped[sid]);
            }
        });
    }

    currentSubmissions.forEach((sub) => {
        const maxM = Number(sub.max_marks) || Number(exam?.total_marks) || Number(sub.total_questions) || 1;
        const earned = Number(sub.raw_score ?? sub.score) || 0;
        const pct = Number(sub.percentage) || 0;
        const att = sub.attempt_number || 1;
        const vStatus = sub.verify_status || 'SELESAI';
        const reqPass = isKerja ? (Number(exam?.pass_mark) || 100) : (Number(exam?.pass_mark) || 60);
        const passed = Boolean(sub.is_passed ?? (pct >= reqPass)) && sub.result_label !== 'MENUNGGU SEMAKAN';

        const rolePair = getRolePairForExam(exam);
        const roleLbl = rolePair.stage1Code; // 'PS' atau 'PP'
        const verLbl = rolePair.stage2Code;  // 'PVS' atau 'PPD'
        const pplMeta = TPL?.extractPplMeta ? TPL.extractPplMeta(sub) : { verified: false };

        let stageHtml = `<span class="status-pill status-warn">1. Menunggu Semakan ${roleLbl}</span>`;
        if (vStatus === 'DISAHKAN_PS') {
            stageHtml = `<span class="status-pill status-blue">2. Disahkan ${roleLbl} • Menunggu ${verLbl}</span>`;
        } else if (vStatus === 'DISAHKAN_PVS' || vStatus === 'DISAHKAN_PPL') {
            stageHtml = pplMeta.verified
                ? `<span class="status-pill status-active" style="background:#fff8c5;color:#9a6700;border-color:#e3b341;">🏅 Lengkap ${roleLbl}, ${verLbl} &amp; PPL (Disahkan Luaran)</span>`
                : `<span class="status-pill status-active">✓ Lengkap ${roleLbl} &amp; ${verLbl} (Dalam e-Portfolio)${rolePair.stage3Code === 'PPL' ? ' • Sedia PPL' : ''}</span>`;
        }

        const resBadge = sub.needs_manual_grading || sub.result_label === 'MENUNGGU SEMAKAN'
            ? `<span class="status-pill status-warn">${isKerja ? 'Menunggu Tanda Senarai Semak PP' : 'Menunggu Markah Subjektif'}</span>`
            : `<span class="status-pill ${passed ? 'status-active' : 'status-fail'}">${isKerja ? (passed ? 'TERAMPIL' : 'BELUM TERAMPIL') : (passed ? 'LULUS' : 'GAGAL')}</span>`;

        const repInfo = reportBySubId[sub.id];
        const hasGdrive = Boolean(repInfo?.parsedDrive?.isValidUrl);

        const warnCount = sub.tab_switch_count || 0;
        const integHtml = isKerja
            ? (hasGdrive
                ? `<a href="${escapeHtml(repInfo.parsedDrive.openUrl)}" target="_blank" rel="noopener" style="color:#0969da;font-size:11.5px;font-weight:700;text-decoration:underline;">📄 Laporan GDrive Dilampirkan ↗</a>`
                : '<span style="color:#656d76;font-size:11.5px;">👁️ Pemerhatian Amali</span>')
            : (warnCount === 0
                ? (TPL?.isAntiCheatEnabled?.(exam)
                    ? '<span style="color:#1a7f37;font-size:11.5px;font-weight:600;">🛡️ Bersih (Anti-Curang)</span>'
                    : '<span style="color:#656d76;font-size:11.5px;font-weight:600;">📖 Rujukan Dibenarkan</span>')
                : `<span style="color:#cf222e;font-size:11.5px;font-weight:700;">⚠️ ${warnCount}x Tukar Skrin</span>`);

        const scoreCellHtml = isKerja
            ? `<strong>${earned} / ${maxM} Patuh (${pct}%)</strong><div style="margin-top:2px;">${resBadge}</div>`
            : `<strong>${earned} / ${maxM} (${pct}%)</strong><div style="margin-top:2px;">${resBadge}</div>`;

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${escapeHtml(sub.students_master?.full_name || '-')}</strong>${sub.students_master?.course_code ? ` <span class="sem-pill" style="margin-left:4px;">${escapeHtml(sub.students_master.course_code)}</span>` : ''}<div style="font-size:11.5px;color:var(--gh-muted);">${escapeHtml(maskIc(sub.student_ic))} • ${new Date(sub.submitted_at).toLocaleString('ms-MY')}</div></td>
            <td><strong>${att === 1 ? 'Kali Pertama' : `Ulangan ${att - 1}`}</strong><div>${integHtml}</div></td>
            <td>${scoreCellHtml}</td>
            <td>${stageHtml}</td>
            <td><div class="row-actions" style="display:flex;flex-wrap:wrap;gap:6px;"></div></td>
        `;

        const act = tr.querySelector('.row-actions');

        const canActAsStage1 = staffAuth.isAdmin || (isExamTaughtByCurrentOfficer(exam) && (staffAuth.isLegacyLecturer || staffAuth.hasRole(roleLbl)));
        const canActAsStage2 = staffAuth.isAdmin || Boolean(TPL?.isVerifierAssignedToExam && TPL.isVerifierAssignedToExam(staffAuth, verLbl, exam));
        const canActAsStage3Ppl = rolePair.stage3Code === 'PPL' && (staffAuth.isAdmin || Boolean(TPL?.isVerifierAssignedToExam && TPL.isVerifierAssignedToExam(staffAuth, 'PPL', exam)));

        if (canActAsStage1 && (vStatus === 'SELESAI' || vStatus === 'DISAHKAN_PS')) {
            const bPs = document.createElement('button');
            bPs.className = `btn btn-sm ${vStatus === 'SELESAI' ? 'btn-accent' : 'btn-outline'}`;
            bPs.textContent = isKerja
                ? (vStatus === 'SELESAI' ? '🔍 Semak Laporan & Tanda PP' : '✏️ Semak Semula PP')
                : (vStatus === 'SELESAI' ? `🔍 Semak & Sahkan ${roleLbl}` : `✏️ Semak Semula ${roleLbl}`);
            bPs.addEventListener('click', () => openGradingModal(sub, exam, 'PS'));
            act.appendChild(bPs);
        }

        if (canActAsStage2 && vStatus === 'DISAHKAN_PS') {
            const bPvs = document.createElement('button');
            bPvs.className = 'btn btn-sm btn-primary';
            bPvs.textContent = `✅ Verifikasi & Sahkan ${verLbl}`;
            bPvs.addEventListener('click', () => openGradingModal(sub, exam, 'PVS'));
            act.appendChild(bPvs);
        }

        if (canActAsStage3Ppl && (vStatus === 'DISAHKAN_PVS' || vStatus === 'DISAHKAN_PPL') && !pplMeta.verified) {
            const bPpl = document.createElement('button');
            bPpl.className = 'btn btn-sm btn-outline';
            bPpl.style.cssText = 'background:#fff8c5;color:#9a6700;border-color:#d4a72c;font-weight:700;';
            bPpl.textContent = '🏅 Pengesahan Luaran (PPL)';
            bPpl.addEventListener('click', () => openGradingModal(sub, exam, 'PPL'));
            act.appendChild(bPpl);
        }

        const bPrint = document.createElement('button');
        bPrint.className = 'btn btn-sm btn-outline';
        bPrint.textContent = isKerja ? '🖨️ Kertas Kerja JPK' : (isJpk ? '🖨️ Kertas Tugasan JPK' : '🖨️ Kertas Rasmi ILKBS');
        bPrint.addEventListener('click', () => openFullIlkbsPaperModal(sub, exam));
        act.appendChild(bPrint);

        if (!passed && sub.result_label !== 'MENUNGGU SEMAKAN' && !sub.allow_repeat && att <= 3 && canActAsStage1) {
            const bRep = document.createElement('button');
            bRep.className = 'btn btn-sm btn-outline';
            bRep.textContent = `Benarkan Ulangan ${att}`;
            bRep.addEventListener('click', async () => {
                if (!window.confirm(`Benarkan calon ini menduduki Ulangan ${att}?`)) return;
                await supabaseClient.from('submissions').update({ allow_repeat: true }).eq('id', sub.id);
                await loadExamSubmissions(examId);
            });
            act.appendChild(bRep);
        }

        tbody.appendChild(tr);
    });
}

async function previewAttachmentInSidePanel(rawUrl, labelPrefix = '', noteTxt = '') {
    const TPL = window.SAS_PAPER_TEMPLATES;
    const panel = document.getElementById('grade-gdrive-panel');
    const iframe = document.getElementById('grade-gdrive-iframe');
    const customViewer = document.getElementById('grade-doc-custom-viewer');
    const topOpenBtn = document.getElementById('btn-top-open-gdrive');
    const toggleBtn = document.getElementById('btn-toggle-gdrive-panel');
    const extBtn = document.getElementById('gdrive-panel-ext-btn');
    const noteEl = document.getElementById('gdrive-panel-note');
    const titleEl = document.getElementById('gdrive-panel-title');
    if (!panel || !iframe) return;

    const cleanUrl = String(rawUrl || '').trim();
    if (!cleanUrl) return;
    const pathOnly = cleanUrl.split('?')[0].toLowerCase();

    panel.classList.remove('hidden');
    topOpenBtn?.classList.remove('hidden');
    toggleBtn?.classList.remove('hidden');
    if (toggleBtn) toggleBtn.textContent = '▲ Sembunyi Pratonton';
    if (extBtn) extBtn.href = cleanUrl;
    if (topOpenBtn) {
        topOpenBtn.href = cleanUrl;
        topOpenBtn.textContent = '📄 Buka Fail Tab Penuh ↗';
    }
    if (noteEl) noteEl.textContent = noteTxt || 'Pratonton langsung bersebelahan kertas pemarkahan.';

    // 1. Pautan Google Drive / Google Docs
    if (/^https?:\/\/(drive|docs)\.google\.com/i.test(cleanUrl) && TPL?.parseGoogleDriveUrl) {
        const parsed = TPL.parseGoogleDriveUrl(cleanUrl);
        if (titleEl) titleEl.textContent = `📄 ${labelPrefix ? labelPrefix + ' — ' : ''}${parsed.label}`;
        customViewer?.classList.add('hidden');
        iframe.classList.remove('hidden');
        iframe.src = parsed.embedUrl;
        return;
    }

    // 2. Fail PDF (termasuk PDF Imbasan / Imej di-PDF-kan) — papar terus dalam pembaca PDF pelayar bersebelahan rubrik!
    if (pathOnly.endsWith('.pdf')) {
        if (titleEl) titleEl.textContent = `📕 ${labelPrefix ? labelPrefix + ' — ' : ''}Pratonton Fail PDF Pelajar`;
        customViewer?.classList.add('hidden');
        iframe.classList.remove('hidden');
        iframe.src = cleanUrl;
        return;
    }

    // 3. Fail Imej (.jpg, .jpeg, .png, .webp)
    if (/\.(jpe?g|png|webp|gif|bmp)$/i.test(pathOnly)) {
        if (titleEl) titleEl.textContent = `🖼️ ${labelPrefix ? labelPrefix + ' — ' : ''}Pratonton Gambar Jawapan Pelajar`;
        iframe.src = 'about:blank';
        iframe.classList.add('hidden');
        if (customViewer) {
            customViewer.classList.remove('hidden');
            customViewer.innerHTML = `<div style="text-align:center;"><img src="${escapeHtml(cleanUrl)}" alt="Lampiran Pelajar" style="max-width:100%;height:auto;border:1px solid #cbd5e1;border-radius:6px;box-shadow:0 2px 8px rgba(0,0,0,0.08);background:#fff;"></div>`;
        }
        return;
    }

    // 4. Fail MS Word (.docx) — render terus ke HTML bersih di dalam panel kiri menggunakan Mammoth!
    if (pathOnly.endsWith('.docx') && window.mammoth && customViewer) {
        if (titleEl) titleEl.textContent = `📘 ${labelPrefix ? labelPrefix + ' — ' : ''}Pratonton Dokumen MS Word (.docx)`;
        iframe.src = 'about:blank';
        iframe.classList.add('hidden');
        customViewer.classList.remove('hidden');
        customViewer.innerHTML = '<div style="padding:20px;text-align:center;color:#475569;font-weight:600;">⏳ Membuka dokumen Word pelajar...</div>';
        try {
            const resp = await fetch(cleanUrl);
            const buf = await resp.arrayBuffer();
            const res = await window.mammoth.convertToHtml({ arrayBuffer: buf });
            customViewer.innerHTML = `<div style="background:#fff;padding:20px 24px;border:1px solid #cbd5e1;border-radius:6px;line-height:1.55;font-size:13.5px;color:#0f172a;">${res.value || '<em>(Dokumen kosong)</em>'}</div>`;
        } catch (err) {
            customViewer.innerHTML = `<div style="padding:20px;text-align:center;">Gagal memaparkan pratonton Word secara langsung. <a href="${escapeHtml(cleanUrl)}" target="_blank" rel="noopener" style="color:#0969da;font-weight:700;">Klik di sini untuk muat turun fail ↗</a></div>`;
        }
        return;
    }

    // 5. Fail MS Excel / CSV (.xlsx, .xls, .csv) — render semua tab Excel terus di dalam panel kiri!
    if (/\.(xlsx|xls|csv)$/i.test(pathOnly) && window.XLSX && customViewer) {
        if (titleEl) titleEl.textContent = `📗 ${labelPrefix ? labelPrefix + ' — ' : ''}Pratonton Hamparan MS Excel`;
        iframe.src = 'about:blank';
        iframe.classList.add('hidden');
        customViewer.classList.remove('hidden');
        customViewer.innerHTML = '<div style="padding:20px;text-align:center;color:#475569;font-weight:600;">⏳ Membuka jadual Excel pelajar...</div>';
        try {
            const resp = await fetch(cleanUrl);
            const buf = await resp.arrayBuffer();
            const wb = window.XLSX.read(new Uint8Array(buf), { type: 'array' });
            const sheetsHtml = wb.SheetNames.map((sn) => {
                const tblHtml = window.XLSX.utils.sheet_to_html(wb.Sheets[sn]);
                return `<div style="margin-bottom:18px;background:#fff;border:1px solid #cbd5e1;border-radius:6px;padding:12px;overflow-x:auto;">
                            <div style="font-weight:800;font-size:12.5px;color:#15803d;margin-bottom:8px;border-bottom:1px solid #e2e8f0;padding-bottom:4px;">📑 Tab: ${escapeHtml(sn)}</div>
                            <div style="font-size:12px;">${tblHtml}</div>
                        </div>`;
            }).join('');
            customViewer.innerHTML = sheetsHtml || '<em>(Tiada data jadual)</em>';
        } catch (err) {
            customViewer.innerHTML = `<div style="padding:20px;text-align:center;">Gagal memaparkan pratonton Excel secara langsung. <a href="${escapeHtml(cleanUrl)}" target="_blank" rel="noopener" style="color:#0969da;font-weight:700;">Klik di sini untuk muat turun fail ↗</a></div>`;
        }
        return;
    }

    // Fallback jenis fail lain (cth .doc lama)
    if (titleEl) titleEl.textContent = `📎 ${labelPrefix ? labelPrefix + ' — ' : ''}Lampiran Fail Pelajar`;
    customViewer?.classList.add('hidden');
    iframe.classList.remove('hidden');
    iframe.src = cleanUrl;
}

function configureGdriveLivePanel(ansRows, exam) {
    const TPL = window.SAS_PAPER_TEMPLATES;
    const panel = document.getElementById('grade-gdrive-panel');
    const iframe = document.getElementById('grade-gdrive-iframe');
    const customViewer = document.getElementById('grade-doc-custom-viewer');
    const switcher = document.getElementById('grade-file-switcher');
    const topOpenBtn = document.getElementById('btn-top-open-gdrive');
    const toggleBtn = document.getElementById('btn-toggle-gdrive-panel');

    if (!panel || !iframe) return;

    // Kumpul semua lampiran fail pelajar (PDF, Gambar, Word, Excel, atau Google Drive) merentas semua soalan
    const attachments = [];
    const seenUrls = new Set();

    const rep = TPL?.extractKerjaReportFromAnswers ? TPL.extractKerjaReportFromAnswers(ansRows) : null;
    if (rep && rep.parsedDrive?.isValidUrl) {
        seenUrls.add(rep.parsedDrive.openUrl);
        attachments.push({
            url: rep.parsedDrive.openUrl,
            label: rep.parsedDrive.label || 'Laporan Google Drive',
            note: rep.studentNote ? `Catatan Pelatih: ${rep.studentNote}` : ''
        });
    }

    (ansRows || []).forEach((a, idx) => {
        const fUrl = String(a?.answer_file_url || '').trim();
        if (!fUrl || seenUrls.has(fUrl)) return;
        // Untuk kertas biasa, auto-buka di panel kiri jika soalan ialah RUBRIK_SKALA, PDF, Word, Excel, Google Drive, atau TULISAN_GAMBAR
        const qType = a?.exam_questions?.question_type || '';
        const qNo = a?.exam_questions?.question_no || (idx + 1);
        const fNameClean = decodeURIComponent(fUrl.split('?')[0].split('/').pop() || `Fail_${idx + 1}`);
        let noteStr = '';
        if (String(a?.answer_text || '').includes('_oa_rubric_submission')) {
            try { noteStr = JSON.parse(a.answer_text).student_note || ''; } catch (_) {}
        }
        seenUrls.add(fUrl);
        attachments.push({
            url: fUrl,
            label: `${qType === 'RUBRIK_SKALA' ? 'Rubrik' : 'Soalan #' + qNo}: ${fNameClean.slice(-28)}`,
            note: noteStr ? `Catatan Pelajar: ${noteStr}` : ''
        });
    });

    if (attachments.length > 0) {
        if (switcher) {
            if (attachments.length > 1) {
                switcher.innerHTML = attachments.map((att, i) => `<option value="${i}">${escapeHtml(att.label)}</option>`).join('');
                switcher.classList.remove('hidden');
                switcher.onchange = () => {
                    const picked = attachments[Number(switcher.value)] || attachments[0];
                    previewAttachmentInSidePanel(picked.url, picked.label, picked.note);
                };
            } else {
                switcher.classList.add('hidden');
                switcher.innerHTML = '';
            }
        }
        const first = attachments[0];
        previewAttachmentInSidePanel(first.url, first.label, first.note);
    } else {
        iframe.src = 'about:blank';
        if (customViewer) customViewer.innerHTML = '';
        customViewer?.classList.add('hidden');
        switcher?.classList.add('hidden');
        panel.classList.add('hidden');
        topOpenBtn?.classList.add('hidden');
        toggleBtn?.classList.add('hidden');
    }
}

document.getElementById('btn-toggle-gdrive-panel')?.addEventListener('click', () => {
    const panel = document.getElementById('grade-gdrive-panel');
    const btn = document.getElementById('btn-toggle-gdrive-panel');
    if (!panel) return;
    const nowHidden = panel.classList.toggle('hidden');
    if (btn) btn.textContent = nowHidden ? '◫ Papar Laporan Pelajar' : '▲ Sembunyi Laporan';
});

document.getElementById('btn-gdrive-layout-mode')?.addEventListener('click', () => {
    const ws = document.getElementById('grade-workspace');
    const btn = document.getElementById('btn-gdrive-layout-mode');
    if (!ws) return;
    const isSplit = ws.classList.toggle('split-mode');
    if (btn) btn.textContent = isSplit ? '◫ Bersebelahan' : '⊟ Atas-Bawah';
});

async function openGradingModal(sub, exam, mode) {
    if (!staffProfile.signature_url || !staffProfile.full_name) {
        window.alert('Sila lengkapkan Nama Penuh, Cop Jawatan dan Tandatangan Digital anda terlebih dahulu (klik butang "👤 Profil Pengajar & Subjek" di penjuru kanan atas).');
        document.getElementById('btn-open-sig-modal').click();
        return;
    }

    activeGradingSub = sub;
    activeGradingExam = exam;
    activeGradingMode = mode;
    const isKerja = isKerjaExamObj(exam);

    const [{ data: ansRows, error }, { data: allQs }, { data: staffRows }] = await Promise.all([
        supabaseClient.from('submission_answers').select('*, exam_questions(*)').eq('submission_id', sub.id),
        supabaseClient.from('exam_questions').select('*').eq('exam_id', exam.id).order('question_no', { ascending: true }),
        supabaseClient.from('profiles').select('*').in('id', [sub.ps_id, sub.pvs_id, sub.ppl_id, (window.SAS_PAPER_TEMPLATES?.extractPplMeta?.(sub)?.ppl_id), currentUserId].filter(Boolean))
    ]);

    if (error) { showAlert('Gagal memuatkan skrip jawapan: ' + error.message); return; }

    activeGradingAnswers = (ansRows || [])
        .map((a) => {
            const qType = a.exam_questions?.question_type || 'MCQ';
            if (isKerja && qType !== 'ARAHAN') {
                if (a.graded_by_ps || (sub.verify_status && sub.verify_status !== 'SELESAI')) {
                    a._compliance = (Number(a.marks_awarded || 0) > 0 || a.is_correct) ? 'PATUH' : 'TIDAK_PATUH';
                } else {
                    a._compliance = 'UNMARKED';
                }
            } else if (qType === 'MATCHING') {
                a.marks_awarded = computeMatchingScore(a.exam_questions, a);
            } else if (qType === 'STRUKTUR_TEKS' && !a.graded_by_ps) {
                a.marks_awarded = computeShortTextScore(a.exam_questions, a);
            }
            return a;
        })
        .sort((a, b) => (a.exam_questions?.question_no || 1) - (b.exam_questions?.question_no || 1));

    activeGradingAllQuestions = allQs || [];
    activeGradingStaffMap = {};
    (staffRows || []).forEach((p) => { activeGradingStaffMap[p.id] = p; });

    // Auto-buka panel laporan Google Drive jika pelajar melampirkan pautan laporan!
    configureGdriveLivePanel(activeGradingAnswers, exam);

    const TPL = window.SAS_PAPER_TEMPLATES;
    const rolePair = getRolePairForExam(exam);
    const badge = document.getElementById('grade-stage-badge');
    if (mode === 'PPL') {
        badge.textContent = 'Peringkat 3: Pengesahan Pegawai Pengesah Luaran (PPL) — Di Atas Kertas Rasmi';
        badge.className = 'status-pill status-active';
    } else if (mode === 'PVS') {
        badge.textContent = isKerja
            ? `Peringkat 2: Verifikasi ${rolePair.stage2Full} — Kertas Kerja Core Abilities JPK`
            : `Peringkat 2: Verifikasi ${rolePair.stage2Full} — Di Atas Kertas Rasmi`;
        badge.className = 'status-pill status-blue';
    } else {
        badge.textContent = isKerja
            ? 'Peringkat 1: Penilaian & Pengesahan Pegawai Penilai (PP) — Senarai Semak Kertas Kerja JPK'
            : `Peringkat 1: Semakan & Pemarkahan ${rolePair.stage1Full} — Di Atas Kertas Rasmi`;
        badge.className = 'status-pill status-warn';
    }

    document.getElementById('grade-student-title').textContent = sub.students_master?.full_name || sub.student_ic;
    document.getElementById('grade-student-meta').textContent = `No. KP: ${sub.student_ic} • Kertas: ${exam.paper_code || exam.title} (${rolePair.category})`;

    const commentLbl = document.getElementById('lbl-grade-ps-comment');
    const commentInp = document.getElementById('grade-ps-comment');
    const cleanExistingPsComment = TPL?.stripPplMetaFromComment ? TPL.stripPplMetaFromComment(sub.ps_comment || '') : (sub.ps_comment || '');
    const existingPplMeta = TPL?.extractPplMeta ? TPL.extractPplMeta(sub) : { ppl_comment: '' };

    if (mode === 'PPL') {
        if (commentLbl) commentLbl.textContent = 'Catatan / Ulasan Pegawai Pengesah Luaran (PPL) (Pilihan):';
        commentInp.placeholder = 'CTH: DISAHKAN MEMATUHI STANDARD NOSS / JPK';
        commentInp.value = existingPplMeta.ppl_comment || '';
        commentInp.disabled = false;
    } else {
        if (commentLbl) commentLbl.textContent = `Ulasan Rasmi ${rolePair.stage1Full}:`;
        commentInp.placeholder = isKerja ? 'CTH: TERAMPIL / BELUM TERAMPIL / ULANG NILAI' : 'CTH: LULUS / MINIMUM LULUS / ULANG NILAI';
        commentInp.value = cleanExistingPsComment;
        commentInp.disabled = mode === 'PVS';
    }

    const hasManual = !isKerja && activeGradingAnswers.some((a) => !['MCQ', 'MATCHING', 'ARAHAN'].includes(a.exam_questions?.question_type || 'MCQ'));
    document.getElementById('btn-ai-grade-all').classList.toggle('hidden', !(mode === 'PS' && hasManual));

    const btnConfirmPs = document.getElementById('btn-confirm-ps');
    btnConfirmPs.textContent = isKerja
        ? `✍️ Simpan Senarai Semak & Sahkan PP (Hantar ke ${rolePair.stage2Code})`
        : `✍️ Simpan Markah & Sahkan ${rolePair.stage1Code} (Hantar ke ${rolePair.stage2Code})`;
    btnConfirmPs.classList.toggle('hidden', mode !== 'PS');

    const btnConfirmPvs = document.getElementById('btn-confirm-pvs');
    btnConfirmPvs.textContent = `✅ Sahkan Verifikasi ${rolePair.stage2Code} (Lepaskan ke e-Portfolio)`;
    btnConfirmPvs.classList.toggle('hidden', mode !== 'PVS');

    const btnConfirmPpl = document.getElementById('btn-confirm-ppl');
    if (btnConfirmPpl) btnConfirmPpl.classList.toggle('hidden', mode !== 'PPL');

    // Sembunyikan laci tindakan bawah secara lalai supaya kertas A4 & laporan pelajar mendapat skrin penuh sehingga butang Tindakan PS/PP diklik!
    setGradeActionDrawerOpen(false);

    renderGradingPaperStage();
    const modal = document.getElementById('grade-modal');
    modal.classList.remove('hidden');
    modal.scrollTo({ top: 0 });
}

function renderGradingPaperStage() {
    const TPL = window.SAS_PAPER_TEMPLATES;
    const container = document.getElementById('grade-answers-list');

    const psPreview = activeGradingMode === 'PS'
        ? staffProfile
        : (activeGradingStaffMap[activeGradingSub.ps_id] || null);
    const pvsPreview = activeGradingMode === 'PVS'
        ? staffProfile
        : (activeGradingStaffMap[activeGradingSub.pvs_id] || null);
    const existingPplId = activeGradingSub.ppl_id || (TPL?.extractPplMeta?.(activeGradingSub)?.ppl_id);
    const pplPreview = activeGradingMode === 'PPL'
        ? staffProfile
        : (existingPplId ? activeGradingStaffMap[existingPplId] : null);

    let refs = null;
    const updateLiveCovers = () => {
        const calc = recalcLiveGradeModal();
        if (!refs) return;
        const liveSub = {
            ...activeGradingSub,
            percentage: calc.finalPct,
            is_passed: calc.passed,
            ps_verified_at: activeGradingSub.ps_verified_at || new Date().toISOString(),
            pvs_verified_at: activeGradingMode === 'PVS' ? new Date().toISOString() : activeGradingSub.pvs_verified_at
        };
        if (refs.frontSheet) {
            refs.frontSheet.innerHTML = TPL.renderFrontCoverHtml({
                exam: activeGradingExam,
                student: refs.studentObj,
                submission: liveSub,
                totalPages: refs.totalPages,
                showMarks: true
            });
        }
        if (refs.backSheet && !refs.isKerja) {
            refs.backSheet.innerHTML = TPL.renderBackCoverHtml({
                exam: activeGradingExam,
                submission: liveSub,
                ps: psPreview,
                pvs: pvsPreview,
                ppl: pplPreview,
                totalPages: refs.totalPages,
                pageNo: refs.totalPages,
                showMarks: true
            });
        }
    };

    refs = buildUnifiedPhysicalPaperDom({
        container,
        exam: activeGradingExam,
        sub: activeGradingSub,
        allQuestions: activeGradingAllQuestions,
        ansRows: activeGradingAnswers,
        psInfo: psPreview,
        pvsInfo: pvsPreview,
        interactivePsEdit: activeGradingMode === 'PS' ? true : false,
        onMarkInput: updateLiveCovers
    });

    updateLiveCovers();
}

function recalcLiveGradeModal() {
    const isKerja = isKerjaExamObj(activeGradingExam);

    if (isKerja) {
        let patuhCount = 0;
        let tidakCount = 0;
        let unmarkedCount = 0;
        let earned = 0;
        let maxM = 0;

        activeGradingAnswers.forEach((a) => {
            const q = a.exam_questions || {};
            if ((q.question_type || 'MCQ') === 'ARAHAN') return;
            const qMax = Number(q.marks) || 1;
            maxM += qMax;
            if (a._compliance === 'PATUH') {
                patuhCount++;
                earned += qMax;
            } else if (a._compliance === 'TIDAK_PATUH') {
                tidakCount++;
            } else {
                unmarkedCount++;
            }
        });

        const totalInd = patuhCount + tidakCount + unmarkedCount;
        const rawPct = maxM > 0 ? Number(((earned / maxM) * 100).toFixed(1)) : 0;
        const reqPass = Number(activeGradingExam?.pass_mark) || 100;
        const passed = totalInd > 0 && unmarkedCount === 0 && tidakCount === 0 && rawPct >= reqPass;
        const finalPct = rawPct;

        const scoreEl = document.getElementById('grade-live-score');
        if (scoreEl) {
            scoreEl.textContent = unmarkedCount > 0
                ? `Ditanda: ${totalInd - unmarkedCount} / ${totalInd} Indikator (Sila tanda semua kotak)`
                : `Semakan PP: ${patuhCount} / ${totalInd} Patuh (${finalPct}%) — ${passed ? 'TERAMPIL ✓' : 'BELUM TERAMPIL ✗'}`;
        }
        updateGradeActionToggleLabel(unmarkedCount > 0 ? `${totalInd - unmarkedCount}/${totalInd}` : `${finalPct}%`);
        return { earned, maxM, rawPct, finalPct, passed, unmarkedCount, isKerja: true };
    }

    let earned = 0;
    let maxM = 0;
    activeGradingAnswers.forEach((a) => {
        const q = a.exam_questions || {};
        const qType = q.question_type || 'MCQ';
        if (qType === 'ARAHAN') return;

        const qMax = Number(q.marks) || 1;
        maxM += qMax;
        if (qType === 'MCQ') {
            earned += a.is_correct ? qMax : 0;
        } else if (qType === 'MATCHING') {
            earned += computeMatchingScore(q, a);
        } else {
            const inp = document.querySelector(`#grade-answers-list .inp-grade-mark[data-id="${a.id}"]`);
            const val = inp ? Math.min(qMax, Math.max(0, parseFloat(inp.value) || 0)) : Number(a.marks_awarded || 0);
            earned += val;
        }
    });

    const rawPct = maxM > 0 ? Number(((earned / maxM) * 100).toFixed(1)) : 0;
    const passMark = Number(activeGradingExam?.pass_mark) || 60;
    const passed = rawPct >= passMark;
    const att = Number(activeGradingSub?.attempt_number) || 1;
    const finalPct = (att > 1 && passed) ? Math.min(rawPct, passMark) : rawPct;

    document.getElementById('grade-live-score').textContent =
        `Markah: ${earned} / ${maxM} (${finalPct}%) — ${passed ? 'LULUS' : 'GAGAL'}`;
    updateGradeActionToggleLabel(`${finalPct}%`);
    return { earned, maxM, rawPct, finalPct, passed, unmarkedCount: 0, isKerja: false };
}

document.getElementById('btn-close-grade-modal').addEventListener('click', () => {
    const iframe = document.getElementById('grade-gdrive-iframe');
    if (iframe) iframe.src = 'about:blank';
    const cv = document.getElementById('grade-doc-custom-viewer');
    if (cv) cv.innerHTML = '';
    setGradeActionDrawerOpen(false);
    document.getElementById('grade-modal').classList.add('hidden');
});

document.getElementById('btn-ai-grade-all').addEventListener('click', async () => {
    const apiKey = await getGeminiApiKey();
    if (!apiKey) { window.alert('Sila minta Admin simpan Kunci Gemini AI di tab Tetapan Admin & AI.'); return; }

    const manualItems = activeGradingAnswers.filter((a) => !['MCQ', 'MATCHING', 'ARAHAN'].includes(a.exam_questions?.question_type || 'MCQ'));
    if (!manualItems.length) return;

    const btn = document.getElementById('btn-ai-grade-all');
    btn.disabled = true; btn.textContent = '⏳ AI Menyemak...';
    const TPL_REF = window.SAS_PAPER_TEMPLATES;
    try {
        const parts = [];
        const payload = [];
        for (const a of manualItems) {
            const q = a.exam_questions || {};
            const qType = q.question_type || 'STRUKTUR_TEKS';
            const rItems = qType === 'RUBRIK_SKALA' && TPL_REF?.extractRubricScaleItems ? TPL_REF.extractRubricScaleItems(q) : [];

            let extraExtractedDoc = '';
            if (a.answer_file_url) {
                const cleanUrl = a.answer_file_url.split('?')[0];
                if (/\.(jpe?g|png|webp|pdf)$/i.test(cleanUrl)) {
                    try {
                        const fResp = await fetch(a.answer_file_url);
                        const fBlob = await fResp.blob();
                        const vParts = await fileToGeminiVisionParts(fBlob, cleanUrl, 8);
                        if (vParts.length) parts.push(...vParts);
                    } catch (_) {}
                } else if (/\.(docx|xlsx|xls|csv)$/i.test(cleanUrl)) {
                    try {
                        const fResp = await fetch(a.answer_file_url);
                        const fBuf = await fResp.arrayBuffer();
                        if (/\.docx$/i.test(cleanUrl) && window.mammoth) {
                            const mRes = await mammoth.extractRawText({ arrayBuffer: fBuf });
                            extraExtractedDoc = (mRes.value || '').trim().slice(0, 12000);
                        } else if (/\.(xlsx|xls|csv)$/i.test(cleanUrl) && window.XLSX) {
                            const wb = XLSX.read(new Uint8Array(fBuf), { type: 'array' });
                            extraExtractedDoc = wb.SheetNames.map((sn) => `[Sheet: ${sn}]\n` + XLSX.utils.sheet_to_csv(wb.Sheets[sn])).join('\n\n').slice(0, 12000);
                        }
                    } catch (_) {}
                }
            }

            const rubMode = qType === 'RUBRIK_SKALA' && TPL_REF?.getRubricScaleMode ? TPL_REF.getRubricScaleMode(q) : 'WIM_03_RATIO';
            const maxScalePerItem = rubMode === 'ILKBS_05' ? 5 : 3;
            payload.push({
                id: a.id,
                qType,
                rubric_mode: rubMode,
                max_scale_per_item: maxScalePerItem,
                soalan: q.question_text || '',
                markah_penuh: Number(q.marks) || (qType === 'RUBRIK_SKALA' ? 100 : 5),
                rubric_items: rItems.map((it, i) => ({ no: i + 1, item: it.item, ratio: it.ratio || 1, max_score: maxScalePerItem })),
                skema: q.rubric || 'Nilai mengikut ketepatan fakta dan kriteria',
                jawapan_pelajar: (a.answer_text || '(Lampiran fail pelajar)') + (extraExtractedDoc ? '\n[ISI DOKUMEN]:\n' + extraExtractedDoc : ''),
                file_url: a.answer_file_url || ''
            });
        }

        parts.push({
            text: `Semak jawapan / dokumen pelajar berikut berpandukan skema / kriteria. Jika qType === "RUBRIK_SKALA", pulangkan array "scores" dengan skor integer antara 0 hingga "max_scale_per_item" (0..3 bagi WIM_03_RATIO: 3=tiada ralat, 2=sedikit kesilapan, 1=banyak kesilapan, 0=tidak berfungsi; atau 0..5 bagi ILKBS_05) bagi SETIAP item dalam rubric_items. Pulangkan JSON Array sahaja: [{"id":"...","scores":[3,2,3,...],"markah":nombor,"ulasan":"ulasan ringkas"}]\nData: ${JSON.stringify(payload)}`
        });

        const res = await callGeminiJson(apiKey, parts);
        const arr = Array.isArray(res) ? res : (res?.results || res?.items || res?.scores_list || []);
        arr.forEach((r) => {
            const target = activeGradingAnswers.find((x) => String(x.id) === String(r.id));
            if (!target) return;
            const q = target.exam_questions || {};
            const qType = q.question_type || 'STRUKTUR_TEKS';
            const qMax = Number(q.marks) || 5;

            if (qType === 'RUBRIK_SKALA' && TPL_REF?.extractRubricScaleItems && TPL_REF?.encodeRubricScaleRemark) {
                const rubMode = TPL_REF.getRubricScaleMode ? TPL_REF.getRubricScaleMode(q) : 'WIM_03_RATIO';
                const maxSc = rubMode === 'ILKBS_05' ? 5 : 3;
                const defMid = maxSc === 3 ? 2 : 3;
                const rItems = TPL_REF.extractRubricScaleItems(q);
                const rawSc = Array.isArray(r.scores) ? r.scores : [];
                const normSc = rItems.map((_, i) => {
                    const n = Number(rawSc[i]);
                    return Number.isNaN(n) ? defMid : Math.min(maxSc, Math.max(0, Math.round(n)));
                });
                const sumM = TPL_REF.computeRubricScaleSummary
                    ? TPL_REF.computeRubricScaleSummary(q, normSc).scaledEarned
                    : normSc.reduce((s, v) => s + v, 0);
                target._rubric_scores = normSc;
                target.marks_awarded = sumM;
                target.ai_suggested_marks = sumM;
                target.ai_feedback = r.ulasan || '';
                target.ps_remark = TPL_REF.encodeRubricScaleRemark(r.ulasan || '', normSc);
            } else {
                target.marks_awarded = Math.min(qMax, Math.max(0, parseFloat(r.markah) || 0));
                target.ai_suggested_marks = target.marks_awarded;
                target.ai_feedback = r.ulasan || '';
                target.ps_remark = target.ps_remark || target.ai_feedback;
            }
        });
        renderGradingPaperStage();
    } catch (err) {
        window.alert('Ralat AI: ' + err.message);
    } finally {
        btn.disabled = false; btn.textContent = '🤖 Cadang Markah dengan AI';
    }
});

document.getElementById('btn-confirm-ps').addEventListener('click', async () => {
    if (!activeGradingSub) return;
    const isKerja = isKerjaExamObj(activeGradingExam);

    // Validasi wajib tanda semua kotak Patuh / Tidak Patuh bagi Kertas Kerja
    if (isKerja) {
        let firstMissingRow = null;
        activeGradingAnswers.forEach((a) => {
            const qType = a.exam_questions?.question_type || 'MCQ';
            if (qType === 'ARAHAN') return;
            const ok = (a._compliance === 'PATUH' || a._compliance === 'TIDAK_PATUH');
            const rowEl = document.querySelector(`#grade-answers-list .jpk-chk-row[data-ans-id="${a.id}"]`);
            if (rowEl) rowEl.classList.toggle('chk-missing-err', !ok);
            if (!ok && !firstMissingRow) firstMissingRow = rowEl;
        });
        if (firstMissingRow) {
            firstMissingRow.scrollIntoView({ behavior: 'smooth', block: 'center' });
            window.alert('Sila tandakan kotak Patuh atau Tidak Patuh bagi setiap Penunjuk Pencapaian pada Senarai Semak sebelum mengesahkan.');
            return;
        }
    }

    const btn = document.getElementById('btn-confirm-ps');
    btn.disabled = true;
    btn.textContent = isKerja ? 'Menyimpan pengesahan PP...' : 'Menyimpan pengesahan PS...';

    try {
        for (const a of activeGradingAnswers) {
            const q = a.exam_questions || {};
            const qType = q.question_type || 'MCQ';
            const qMax = Number(q.marks) || 1;

            if (isKerja && qType !== 'ARAHAN') {
                const isPatuh = a._compliance === 'PATUH';
                const inpR = document.querySelector(`#grade-answers-list .inp-kerja-rem[data-id="${a.id}"]`);
                const rVal = inpR ? inpR.value.trim() : String(a.ps_remark || '').trim();
                const { error: kErr } = await supabaseClient.from('submission_answers').update({
                    marks_awarded: isPatuh ? qMax : 0,
                    is_correct: isPatuh,
                    ps_remark: rVal || null,
                    graded_by_ps: true
                }).eq('id', a.id);
                if (kErr) throw new Error(kErr.message);
            } else if (qType === 'MATCHING') {
                const matchScore = computeMatchingScore(q, a);
                const { error: mErr } = await supabaseClient.from('submission_answers').update({
                    marks_awarded: matchScore,
                    is_correct: matchScore >= qMax * 0.5,
                    graded_by_ps: true
                }).eq('id', a.id);
                if (mErr) throw new Error(mErr.message);
            } else if (!['MCQ', 'ARAHAN'].includes(qType)) {
                const inpM = document.querySelector(`#grade-answers-list .inp-grade-mark[data-id="${a.id}"]`);
                const inpR = document.querySelector(`#grade-answers-list .inp-grade-rem[data-id="${a.id}"]`);
                const mVal = inpM ? Math.min(qMax, Math.max(0, parseFloat(inpM.value) || 0)) : Number(a.marks_awarded || 0);
                let rVal = inpR ? inpR.value.trim() : '';

                if (qType === 'RUBRIK_SKALA' && window.SAS_PAPER_TEMPLATES?.encodeRubricScaleRemark) {
                    const rItems = window.SAS_PAPER_TEMPLATES.extractRubricScaleItems(q);
                    const scArr = Array.isArray(a._rubric_scores)
                        ? rItems.map((_, idx) => (a._rubric_scores[idx] !== null && a._rubric_scores[idx] !== undefined ? Number(a._rubric_scores[idx]) : 0))
                        : [];
                    rVal = window.SAS_PAPER_TEMPLATES.encodeRubricScaleRemark(rVal, scArr);
                }

                const { error: ansErr } = await supabaseClient.from('submission_answers').update({
                    marks_awarded: mVal,
                    is_correct: mVal >= qMax * 0.5,
                    ps_remark: rVal || null,
                    ai_suggested_marks: a.ai_suggested_marks ?? null,
                    ai_feedback: a.ai_feedback || null,
                    graded_by_ps: true
                }).eq('id', a.id);
                if (ansErr) throw new Error(ansErr.message);
            }
        }

        const { earned, maxM, rawPct, finalPct, passed } = recalcLiveGradeModal();
        const att = Number(activeGradingSub.attempt_number) || 1;
        const defaultComment = isKerja
            ? (passed ? 'TERAMPIL' : 'BELUM TERAMPIL')
            : (!passed ? 'ULANG NILAI' : (att > 1 ? 'MINIMUM LULUS' : 'LULUS'));
        const psComment = document.getElementById('grade-ps-comment').value.trim().toUpperCase() || defaultComment;
        const desiredResultLabel = isKerja ? (passed ? 'TERAMPIL' : 'BELUM TERAMPIL') : (passed ? 'LULUS' : 'GAGAL');

        const subUpdatePayload = {
            score: Math.round(earned),
            raw_score: earned,
            max_marks: maxM,
            raw_percentage: rawPct,
            percentage: finalPct,
            is_passed: passed,
            result_label: desiredResultLabel,
            needs_manual_grading: false,
            ps_id: currentUserId,
            ps_comment: psComment,
            ps_verified_at: new Date().toISOString(),
            verify_status: 'DISAHKAN_PS'
        };

        let { error } = await supabaseClient.from('submissions').update(subUpdatePayload).eq('id', activeGradingSub.id);
        if (error && isKerja && String(error.message || '').toLowerCase().includes('result_label')) {
            subUpdatePayload.result_label = passed ? 'LULUS' : 'GAGAL';
            const retry = await supabaseClient.from('submissions').update(subUpdatePayload).eq('id', activeGradingSub.id);
            error = retry.error;
        }

        if (error) throw new Error(error.message);
        const iframe = document.getElementById('grade-gdrive-iframe');
        if (iframe) iframe.src = 'about:blank';
        document.getElementById('grade-modal').classList.add('hidden');
        const rpDone = getRolePairForExam(activeGradingExam);
        setGradeActionDrawerOpen(false);
        showAlert(
            isKerja
                ? `Penandaan Senarai Semak & Pengesahan PP selesai! Kertas Kerja sedia untuk verifikasi ${rpDone.stage2Code}.`
                : `Pengesahan ${rpDone.stage1Code} selesai! Markah penuh telah dikemas kini dan sedia untuk verifikasi ${rpDone.stage2Code}.`,
            'success'
        );
        await loadExamSubmissions(activeGradingExam.id);
    } catch (err) {
        showAlert('Ralat pengesahan: ' + err.message);
    } finally {
        const rpFin = getRolePairForExam(activeGradingExam);
        btn.disabled = false;
        btn.textContent = isKerja
            ? `✍️ Simpan Senarai Semak & Sahkan PP (Hantar ke ${rpFin.stage2Code})`
            : `✍️ Simpan Markah & Sahkan ${rpFin.stage1Code} (Hantar ke ${rpFin.stage2Code})`;
    }
});

document.getElementById('btn-confirm-pvs').addEventListener('click', async () => {
    if (!activeGradingSub) return;
    const rp = getRolePairForExam(activeGradingExam);
    const btn = document.getElementById('btn-confirm-pvs');
    btn.disabled = true; btn.textContent = `Mengesahkan Verifikasi ${rp.stage2Code}...`;

    try {
        const { error } = await supabaseClient.from('submissions').update({
            pvs_id: currentUserId,
            pvs_verified_at: new Date().toISOString(),
            verify_status: 'DISAHKAN_PVS'
        }).eq('id', activeGradingSub.id);

        if (error) throw new Error(error.message);
        const iframe = document.getElementById('grade-gdrive-iframe');
        if (iframe) iframe.src = 'about:blank';
        setGradeActionDrawerOpen(false);
        document.getElementById('grade-modal').classList.add('hidden');
        showAlert(`Verifikasi ${rp.stage2Code} selesai! Kertas rasmi telah dilepaskan ke dalam Peti e-Portfolio Pelajar.`, 'success');
        await loadExamSubmissions(activeGradingExam.id);
    } catch (err) {
        showAlert(`Ralat verifikasi ${rp.stage2Code}: ` + err.message);
    } finally {
        btn.disabled = false; btn.textContent = `✅ Sahkan Verifikasi ${rp.stage2Code} (Lepaskan ke e-Portfolio)`;
    }
});

document.getElementById('btn-confirm-ppl')?.addEventListener('click', async () => {
    if (!activeGradingSub) return;
    const TPL = window.SAS_PAPER_TEMPLATES;
    const btn = document.getElementById('btn-confirm-ppl');
    btn.disabled = true;
    btn.textContent = 'Mengesahkan Pengesahan Luaran (PPL)...';

    try {
        const nowIso = new Date().toISOString();
        const pplComment = document.getElementById('grade-ps-comment')?.value?.trim() || 'DISAHKAN PPL';
        const encodedPsComment = TPL?.encodeCommentWithPplMeta
            ? TPL.encodeCommentWithPplMeta(activeGradingSub.ps_comment || '', {
                ppl_id: currentUserId,
                ppl_name: staffProfile.full_name || 'PEGAWAI PENGESAH LUARAN (PPL)',
                ppl_at: nowIso,
                ppl_comment: pplComment
            })
            : (activeGradingSub.ps_comment || '');

        let updPayload = {
            ppl_id: currentUserId,
            ppl_verified_at: nowIso,
            ppl_comment: pplComment,
            ps_comment: encodedPsComment
        };

        let pplErr = null;
        for (let attempt = 0; attempt < 5; attempt++) {
            const res = await supabaseClient.from('submissions').update(updPayload).eq('id', activeGradingSub.id);
            pplErr = res.error;
            if (!pplErr) break;
            const msg = String(pplErr.message || '');
            const mCol = msg.match(/Could not find the '([^']+)' column/i) || msg.match(/column "([^"]+)" of relation "submissions" does not exist/i);
            if (mCol && mCol[1] in updPayload) {
                delete updPayload[mCol[1]];
                continue;
            }
            break;
        }
        if (pplErr) throw new Error(pplErr.message);

        const iframe = document.getElementById('grade-gdrive-iframe');
        if (iframe) iframe.src = 'about:blank';
        setGradeActionDrawerOpen(false);
        document.getElementById('grade-modal').classList.add('hidden');
        showAlert('🏅 Pengesahan Luaran (PPL) berjaya direkodkan pada skrip penilaian calon!', 'success');
        await loadExamSubmissions(activeGradingExam.id);
    } catch (err) {
        showAlert('Ralat pengesahan PPL: ' + err.message);
    } finally {
        btn.disabled = false;
        btn.textContent = '🏅 Sahkan Pengesahan Luaran (PPL)';
    }
});

async function openFullIlkbsPaperModal(sub, exam) {
    const TPL = window.SAS_PAPER_TEMPLATES;
    const pplMeta = TPL?.extractPplMeta ? TPL.extractPplMeta(sub) : { ppl_id: null };
    const pplId = sub.ppl_id || pplMeta.ppl_id;
    const [{ data: ansRows }, { data: allQs }, { data: staffRows }] = await Promise.all([
        supabaseClient.from('submission_answers').select('*, exam_questions(*)').eq('submission_id', sub.id),
        supabaseClient.from('exam_questions').select('*').eq('exam_id', exam.id).order('question_no', { ascending: true }),
        supabaseClient.from('profiles').select('*').in('id', [sub.ps_id, sub.pvs_id, pplId].filter(Boolean))
    ]);

    const staffMap = {};
    (staffRows || []).forEach((p) => { staffMap[p.id] = p; });

    const container = document.getElementById('official-print-content');
    const modal = document.getElementById('paper-modal');
    modal.classList.remove('hidden');
    modal.scrollTo({ top: 0 });

    buildUnifiedPhysicalPaperDom({
        container,
        exam,
        sub,
        allQuestions: allQs || [],
        ansRows: ansRows || [],
        psInfo: staffMap[sub.ps_id] || null,
        pvsInfo: staffMap[sub.pvs_id] || null,
        pplInfo: (pplId && staffMap[pplId]) ? staffMap[pplId] : null,
        interactivePsEdit: null
    });
}

document.getElementById('btn-close-modal').addEventListener('click', () => document.getElementById('paper-modal').classList.add('hidden'));
document.getElementById('btn-print-paper').addEventListener('click', () => window.print());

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
    const map = new Map();
    let foundHeader = false;

    wb.SheetNames.forEach((shName) => {
        const raw = XLSX.utils.sheet_to_json(wb.Sheets[shName], { header: 1, defval: '' });
        const hIdx = raw.findIndex((r) => r.some((c) => ['kod kursus', 'kod program', 'code'].includes(String(c).trim().toLowerCase())));
        if (hIdx === -1) return;
        foundHeader = true;
        const headers = raw[hIdx].map((h) => String(h || '').trim().toLowerCase());
        const cIdx = headers.findIndex((h) => ['kod kursus', 'kod program', 'code'].includes(h));
        const nIdx = headers.findIndex((h) => ['nama kursus', 'nama program', 'nama program ilkbs', 'name'].includes(h));
        if (cIdx === -1 || nIdx === -1) return;
        raw.slice(hIdx + 1).forEach((r) => {
            const code = String(r[cIdx] || '').trim().toUpperCase();
            const name = String(r[nIdx] || '').trim().toUpperCase();
            if (code && name) map.set(code, { code, name });
        });
    });

    if (!foundHeader) { showAlert('Tajuk lajur "Kod Kursus / Kod Program" tidak ditemui dalam mana-mana tab Excel.'); return; }
    const list = Array.from(map.values());
    if (list.length) {
        await supabaseClient.from('ref_courses').upsert(list, { onConflict: 'code' });
        showAlert(`✓ ${list.length} kursus berjaya diimport daripada semua tab Excel!`, 'success');
    }
    document.getElementById('admin-course-excel').value = '';
    await loadMasterData();
});

document.addEventListener('DOMContentLoaded', initLecturer);
