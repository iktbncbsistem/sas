// js/paper-templates.js (v13 - Enjin Templat Bersepadu: ILKBS v3.1 & JPK Core Abilities Kertas Tugasan)
window.SAS_PAPER_TEMPLATES = (function () {
    const KBS_LOGO_URL = 'https://zschpplwautgiwdfwkau.supabase.co/storage/v1/object/public/logo/kbs-logo.png';
    const ILKBS_LOGO_URL = 'https://zschpplwautgiwdfwkau.supabase.co/storage/v1/object/public/logo/ilkbs_1.png';

    const TEMPLATE_LIST = [
        { id: 'UMUM_UJIAN_V31', label: 'Subjek Umum ILKBS — Ujian Teori / Peperiksaan Akhir (v3.1)' },
        { id: 'JPK_CA_TUGASAN', label: 'JPK Core Abilities — Kertas Tugasan (Z-009)' }
    ];

    function esc(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function formatMyKad(ic) {
        const c = String(ic || '').replace(/[^0-9]/g, '');
        return c.length === 12 ? `${c.slice(0, 6)}-${c.slice(6, 8)}-${c.slice(8)}` : (ic || '-');
    }

    function formatDateMY(isoOrDate) {
        const d = isoOrDate ? new Date(isoOrDate) : new Date();
        if (Number.isNaN(d.getTime())) return String(isoOrDate || '-');
        return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
    }

    function getEnglishSubtitle(title) {
        const t = String(title || '').toUpperCase().trim();
        if (t.includes('UJIAN TEORI 1')) return '(THEORY TEST 1)';
        if (t.includes('UJIAN TEORI 2')) return '(THEORY TEST 2)';
        if (t.includes('KUIZ 1')) return '(QUIZ 1)';
        if (t.includes('KUIZ 2')) return '(QUIZ 2)';
        if (t.includes('TUGASAN')) return '(ASSIGNMENT)';
        if (t.includes('OTHER ASSESSMENT')) return '(OTHER ASSESSMENT)';
        if (t.includes('PEPERIKSAAN AKHIR')) return '(FINAL THEORY EXAMINATION)';
        return '';
    }

    function isJpkCoreAbilities(exam) {
        if (!exam) return false;
        const coverTpl = String(exam.cover_template || '').toUpperCase();
        if (coverTpl === 'JPK_CA_TUGASAN' || coverTpl.startsWith('TPL-D-')) return true;
        if (coverTpl === 'UMUM_UJIAN_V31') return false;
        const pm = exam.paper_meta || {};
        if (pm.program_noss || pm.ca_title || pm.ability_statement) return true;
        const pCode = String(exam.paper_code || '').toUpperCase();
        const sCode = String(exam.subject_code || '').toUpperCase();
        if (pCode.startsWith('Z-009') || sCode.startsWith('NCS')) return true;
        return false;
    }

    function hasBackCover(exam) {
        // Kertas Tugasan Core Abilities JPK berakhir dengan "- KERTAS SOALAN TAMAT -" tanpa jadual muka belakang
        return !isJpkCoreAbilities(exam);
    }

    // Bulatan Bujur Telur Pen Merah seakan goresan tangan sebenar Pengajar Subjek (PS)
    function wrapRedHandOval(innerHtml) {
        return `
            <span class="ilkbs-hand-oval-red">
                <svg viewBox="0 0 120 54" preserveAspectRatio="none" aria-hidden="true">
                    <path d="M 12,26 C 10,8 38,3 63,4 C 92,5 113,13 112,28 C 111,43 87,50 58,50 C 28,50 8,42 11,24 C 13,14 26,8 42,7"
                          fill="rgba(220, 38, 38, 0.04)" stroke="#dc2626" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
                <span class="ilkbs-hand-oval-content">${innerHtml}</span>
            </span>
        `;
    }

    function injectPaperStyles() {
        if (document.getElementById('sas-ilkbs-paper-styles')) return;
        const st = document.createElement('style');
        st.id = 'sas-ilkbs-paper-styles';
        st.textContent = `
            .ilkbs-a4-sheet {
                width: 100%;
                max-width: 820px;
                min-height: 1080px;
                background: #ffffff;
                color: #000000;
                font-family: Tahoma, Arial, Helvetica, sans-serif;
                margin: 0 auto;
                padding: 32px 44px 26px 92px;
                border-radius: 2px;
                box-shadow: 0 6px 20px rgba(0, 0, 0, 0.25);
                box-sizing: border-box;
                display: flex;
                flex-direction: column;
            }
            .ilkbs-tbl {
                width: 100%;
                border-collapse: collapse;
                border: 1.5px solid #000;
                font-size: 12.5px;
                line-height: 1.38;
                color: #000;
            }
            .ilkbs-tbl td {
                border: 1.2px solid #000;
                padding: 7px 10px;
                vertical-align: middle;
            }
            .jpk-tbl {
                width: 100%;
                border-collapse: collapse;
                border: 1.5px solid #000;
                font-size: 12px;
                line-height: 1.38;
                color: #000;
            }
            .jpk-tbl td {
                border: 1.2px solid #000;
                padding: 6px 9px;
                vertical-align: top;
            }
            /* Pen Biru Calon (Kali Pertama / Ulangan) */
            .ilkbs-pill-blue {
                display: inline-block;
                padding: 2px 9px;
                border: 2px solid #1d4ed8;
                border-radius: 999px;
                color: #1e3a8a;
                font-weight: 800;
                background: rgba(219, 234, 254, 0.35);
            }
            .ilkbs-circle-blue {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                width: 22px;
                height: 22px;
                border: 2px solid #1d4ed8;
                border-radius: 999px;
                color: #1e3a8a;
                font-weight: 900;
                background: rgba(219, 234, 254, 0.4);
            }
            /* Bulatan Telur Pen Merah Tulisan Tangan PS (Lulus / Gagal / Ulang Nilai / Minimum Lulus) */
            .ilkbs-hand-oval-red {
                position: relative;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                padding: 5px 14px;
                margin: -3px -4px;
            }
            .ilkbs-hand-oval-red svg {
                position: absolute;
                inset: -2px -5px;
                width: calc(100% + 10px);
                height: calc(100% + 4px);
                pointer-events: none;
                transform: rotate(-2.2deg);
                overflow: visible;
            }
            .ilkbs-hand-oval-content {
                position: relative;
                z-index: 1;
                font-weight: 800;
                color: #000;
            }
            .ilkbs-sheet-footer {
                display: flex;
                justify-content: space-between;
                align-items: center;
                font-size: 10.5px;
                color: #777777;
                margin-top: auto;
                padding-top: 24px;
            }
            @media (max-width: 640px) {
                .ilkbs-a4-sheet { padding: 18px 14px 20px 22px; min-height: auto; }
                .ilkbs-tbl, .jpk-tbl { font-size: 11px; }
                .ilkbs-tbl td, .jpk-tbl td { padding: 5px 6px; }
            }
        `;
        document.head.appendChild(st);
    }

    function renderRunningHeader(paperCode, pageNo, totalPages, showShieldLogo, exam = null) {
        if (exam && isJpkCoreAbilities(exam)) {
            return `
                <table style="width:100%;border-collapse:collapse;border:1.2px solid #000;font-size:11.5px;color:#000;margin-bottom:18px;">
                    <tr>
                        <td style="border:1.2px solid #000;padding:4px 8px;width:28%;font-weight:700;">NO. KOD / CODE NO.</td>
                        <td style="border:1.2px solid #000;padding:4px 10px;font-weight:700;">${esc(paperCode || '-')}</td>
                        <td style="border:1.2px solid #000;padding:4px 8px;width:27%;text-align:center;">
                            Muka Surat / Page : <strong>${pageNo}</strong> Drp / Of <strong>${totalPages}</strong>
                        </td>
                    </tr>
                </table>
            `;
        }
        return `
            <div style="display:flex;align-items:center;gap:16px;margin-bottom:20px;">
                ${showShieldLogo
                    ? `<img src="${ILKBS_LOGO_URL}" style="height:28px;width:28px;object-fit:contain;flex-shrink:0;" onerror="this.style.display='none'">`
                    : `<div style="width:28px;height:28px;flex-shrink:0;"></div>`
                }
                <table style="flex:1;border-collapse:collapse;border:1px solid #777;font-size:11px;color:#555;">
                    <tr>
                        <td style="border:1px solid #777;padding:3px 8px;text-align:center;width:15%;">Code</td>
                        <td style="border:1px solid #777;padding:3px 10px;text-align:center;font-weight:700;color:#444;">${esc(paperCode || '-')}</td>
                        <td style="border:1px solid #777;padding:3px 8px;text-align:center;width:23%;">Page : <strong style="color:#222;">${pageNo} of ${totalPages}</strong></td>
                    </tr>
                </table>
            </div>
        `;
    }

    function renderFooter(versionText = 'Version 3.1 (2022)', exam = null) {
        if (exam && isJpkCoreAbilities(exam)) {
            return `
                <div class="ilkbs-sheet-footer" style="border-top:1px solid #e2e8f0;padding-top:10px;">
                    <span>Kebolehan Teras (Core Abilities) — JPK</span>
                    <span>${esc(exam.paper_code || 'Z-009-1:2015')}</span>
                </div>
            `;
        }
        return `
            <div class="ilkbs-sheet-footer">
                <span>Cawangan Teknikal &amp; Kualiti Latihan</span>
                <span>${esc(versionText)}</span>
            </div>
        `;
    }

    function renderJpkFrontCoverHtml(opts = {}) {
        const exam = opts.exam || {};
        const student = opts.student || {};
        const sub = opts.submission || null;
        const totalPages = opts.totalPages || 2;
        const pm = exam.paper_meta || {};
        const up = (v) => String(v ?? '').trim().toUpperCase();

        const paperCode = up(exam.paper_code || 'Z-009-1:2015-M01/T(1/3)');
        const titleVal = up(exam.title || 'BAHASA DI TEMPAT KERJA');
        const progNoss = up(pm.program_noss || 'Z-009-1: 2015 KEBOLEHAN TERAS');
        const tahapVal = up(pm.tahap || (exam.level === '2' ? 'DUA (2)' : (exam.level === '3' ? 'TIGA (3)' : (exam.level === '4' ? 'EMPAT (4)' : 'SATU (1)'))));
        const caTitle = up(pm.ca_title || exam.module_title || 'CA01 ASAS KOMUNIKASI PEKERJAAN');
        const abilityRaw = String(pm.ability_statement || exam.sub_modules || '').trim();
        const abilityHtml = abilityRaw
            ? abilityRaw.split(/\r?\n/).filter(Boolean).map((l) => `<div style="margin-bottom:2px;">${esc(l)}</div>`).join('')
            : '-';
        const purposeTxt = pm.purpose || 'Kertas Tugasan ini bertujuan untuk memantapkan pengetahuan dan pemahaman pelatih mengenai penggunaan bahasa yang bersesuaian di tempat kerja.';
        const instructionTxt = pm.instruction || 'Pelatih hendaklah menjawab semua soalan dan dibenarkan merujuk Kertas Penerangan yang berkaitan.';

        const candidateName = up(student.full_name || sub?.student_name || '[AUTO: NAMA PELATIH LOG MASUK]');
        const candidateIc = (student.ic_number || sub?.student_ic)
            ? formatMyKad(student.ic_number || sub?.student_ic)
            : '[AUTO: NO. MYKAD PELATIH]';
        const progCode = up(student.course_code || sub?.course_code || opts.programCode || '-');
        const dateStr = formatDateMY(sub?.submitted_at || opts.assessmentDate || new Date());

        const isGraded = Boolean(sub && sub.percentage !== undefined && sub.percentage !== null && opts.showMarks);
        const pct = isGraded ? Number(sub.percentage) : null;
        const passed = isGraded ? Boolean(sub.is_passed) : null;

        return `
            <div style="text-align:right;font-size:11.5px;margin-bottom:6px;color:#000;">
                Muka Surat / Page : <strong>1</strong> Drp / Of <strong>${totalPages}</strong>
            </div>

            <table class="jpk-tbl" style="margin-bottom:14px;">
                <tr>
                    <td style="width:22%;text-align:center;vertical-align:middle;padding:10px 6px;">
                        <img src="${KBS_LOGO_URL}" style="height:64px;width:auto;object-fit:contain;" onerror="this.style.display='none'">
                    </td>
                    <td style="text-align:center;vertical-align:middle;padding:10px;">
                        <div style="font-size:14px;font-weight:800;line-height:1.3;">
                            JABATAN PEMBANGUNAN KEMAHIRAN<br>
                            KEMENTERIAN SUMBER MANUSIA
                        </div>
                        <div style="font-size:10.5px;line-height:1.35;margin-top:3px;">
                            ARAS 7 &amp; 8 BLOK D4, KOMPLEKS D<br>
                            PUSAT PENTADBIRAN KERAJAAN PERSEKUTUAN<br>
                            62530 PUTRAJAYA
                        </div>
                    </td>
                </tr>
                <tr>
                    <td colspan="2" style="text-align:center;background:#f3f4f6;padding:8px;">
                        <div style="font-size:15.5px;font-weight:900;letter-spacing:0.5px;">KERTAS TUGASAN</div>
                        <div style="font-size:12.5px;font-weight:700;">(ASSIGNMENT SHEET)</div>
                    </td>
                </tr>
            </table>

            <table class="jpk-tbl" style="margin-bottom:14px;">
                <tr>
                    <td style="width:36%;font-weight:700;">
                        KOD DAN NAMA PROGRAM /<br>
                        <span style="font-weight:400;font-style:italic;font-size:11px;">PROGRAM'S CODE &amp; NAME</span>
                    </td>
                    <td style="font-weight:700;">${esc(progNoss)}</td>
                </tr>
                <tr>
                    <td style="font-weight:700;">
                        TAHAP / <span style="font-weight:400;font-style:italic;">LEVEL</span>
                    </td>
                    <td style="font-weight:700;">${esc(tahapVal)}</td>
                </tr>
                <tr>
                    <td style="font-weight:700;">
                        NO. DAN TAJUK KEBOLEHAN TERAS /<br>
                        <span style="font-weight:400;font-style:italic;font-size:11px;">CORE ABILITY NO. &amp; TITLE</span>
                    </td>
                    <td style="font-weight:700;">${esc(caTitle)}</td>
                </tr>
                <tr>
                    <td style="font-weight:700;">
                        NO. DAN PENYATAAN KEBOLEHAN /<br>
                        <span style="font-weight:400;font-style:italic;font-size:11px;">ABILITY NO. &amp; STATEMENT</span>
                    </td>
                    <td style="font-weight:600;line-height:1.45;">${abilityHtml}</td>
                </tr>
                <tr>
                    <td style="font-weight:700;">
                        NO. KOD / <span style="font-weight:400;font-style:italic;">CODE NO.</span>
                    </td>
                    <td style="font-weight:800;">${esc(paperCode)}</td>
                </tr>
            </table>

            <table class="jpk-tbl" style="margin-bottom:14px;">
                <tr>
                    <td style="width:26%;font-weight:700;">TAJUK / <span style="font-weight:400;font-style:italic;">TITLE</span></td>
                    <td style="font-weight:800;font-size:13px;">${esc(titleVal)}</td>
                </tr>
                <tr>
                    <td style="font-weight:700;">TUJUAN / <span style="font-weight:400;font-style:italic;">PURPOSE</span></td>
                    <td style="white-space:pre-line;line-height:1.45;">${esc(purposeTxt)}</td>
                </tr>
                <tr>
                    <td style="font-weight:700;">ARAHAN / <span style="font-weight:400;font-style:italic;">INSTRUCTION</span></td>
                    <td style="white-space:pre-line;line-height:1.45;">${esc(instructionTxt)}</td>
                </tr>
            </table>

            <table class="jpk-tbl">
                <tr>
                    <td style="width:26%;font-weight:700;">NAMA PELATIH</td>
                    <td style="font-weight:800;color:#1e3a8a;">${esc(candidateName)}</td>
                    <td style="width:24%;text-align:center;" rowspan="3">
                        <div style="font-weight:700;font-size:11.5px;">MARKAH / KEPUTUSAN</div>
                        <div style="margin-top:14px;font-weight:800;">
                            ${isGraded
                                ? `<div style="color:#dc2626;font-size:17px;">${pct} %</div><div style="margin-top:4px;">${wrapRedHandOval(passed ? 'TERAMPIL / LULUS' : 'BELUM TERAMPIL')}</div>`
                                : `________ / ${esc(exam.total_marks || 20)}<div style="margin-top:8px;font-size:11px;font-weight:600;">Tempoh: ${esc(exam.duration_minutes || 45)} Minit</div>`
                            }
                        </div>
                    </td>
                </tr>
                <tr>
                    <td style="font-weight:700;">NO. KAD PENGENALAN</td>
                    <td style="font-weight:800;font-family:monospace;color:#1e3a8a;">${esc(candidateIc)}</td>
                </tr>
                <tr>
                    <td style="font-weight:700;">KOD PROGRAM / TARIKH</td>
                    <td style="font-weight:700;color:#1e3a8a;">${esc(progCode)} &nbsp;|&nbsp; ${esc(dateStr)}</td>
                </tr>
            </table>

            ${renderFooter('', exam)}
        `;
    }

    function renderFrontCoverHtml(opts = {}) {
        injectPaperStyles();
        const exam = opts.exam || {};
        if (isJpkCoreAbilities(exam)) {
            return renderJpkFrontCoverHtml(opts);
        }

        const student = opts.student || {};
        const sub = opts.submission || null;
        const totalPages = opts.totalPages || 2;

        const up = (v) => String(v ?? '').trim().toUpperCase();

        const paperCode = up(exam.paper_code || '-');
        const titleVal = up(exam.title || 'UJIAN TEORI 1');
        const engSub = up(getEnglishSubtitle(titleVal));
        const semNum = String(exam.semester || student.semester || '1').replace(/[^0-9]/g, '') || '1';
        const attemptNo = Number(opts.attemptNumber || sub?.attempt_number || exam.next_attempt || 1);

        const subModsRaw = up(exam.sub_modules || '');
        const subModsHtml = subModsRaw
            ? subModsRaw.split(/\r?\n/).map((l) => `<div>${esc(l)}</div>`).join('')
            : '-';

        const candidateName = up(student.full_name || sub?.student_name || '[AUTO: NAMA PELAJAR LOG MASUK]');
        const candidateIc = (student.ic_number || sub?.student_ic)
            ? formatMyKad(student.ic_number || sub?.student_ic)
            : '[AUTO: NO. MYKAD PELAJAR]';
        const progCode = up(student.course_code || sub?.course_code || opts.programCode || '-');
        const dateStr = formatDateMY(sub?.submitted_at || opts.assessmentDate || new Date());
        const isGraded = Boolean(sub && sub.percentage !== undefined && sub.percentage !== null && opts.showMarks);
        const pct = isGraded ? Number(sub.percentage) : null;
        const passed = isGraded ? Boolean(sub.is_passed) : null;

        const lulusFrontTxt = `<strong>LULUS /</strong><br><span style="font-size:11px;font-weight:400;">PASSED</span>`;
        const gagalFrontTxt = `<strong>GAGAL /</strong><br><span style="font-size:11px;font-weight:400;">FAILED</span>`;

        return `
            ${renderRunningHeader(paperCode, 1, totalPages, false)}

            <div style="text-align:center;margin:10px 0 18px;">
                <img src="${KBS_LOGO_URL}" style="height:80px;width:auto;object-fit:contain;margin-bottom:8px;" onerror="this.style.display='none'">
                <div style="font-size:15.5px;font-weight:800;line-height:1.28;letter-spacing:0.2px;">
                    INSTITUSI LATIHAN<br>KEMAHIRAN BELIA DAN SUKAN
                </div>
                <div style="margin-top:14px;font-size:16px;font-weight:800;text-transform:uppercase;line-height:1.25;">
                    ${esc(titleVal)}
                </div>
                ${engSub ? `<div style="font-size:14.5px;font-weight:400;margin-top:2px;">${esc(engSub)}</div>` : ''}
            </div>

            <table class="ilkbs-tbl">
                <tr>
                    <td style="width:28%;">
                        <strong>KOD DAN NAMA SUBJEK /</strong><br>
                        <span style="font-size:11.5px;">SUBJECT'S CODE AND NAME</span>
                    </td>
                    <td colspan="5" style="text-align:center;">
                        <div>${esc(exam.subject_code || '-')}</div>
                        <div>${esc(exam.subject_name || '-')}</div>
                    </td>
                </tr>
                <tr>
                    <td><strong>TAHAP /</strong> LEVEL</td>
                    <td colspan="2" style="text-align:center;">${esc(exam.level || '1')}</td>
                    <td style="text-align:center;font-weight:700;">SEMESTER</td>
                    <td colspan="2" style="text-align:center;">${esc(semNum)}</td>
                </tr>
                <tr>
                    <td>
                        <strong>NOMBOR DAN TAJUK MODUL /</strong><br>
                        <span style="font-size:11.5px;">MODULE TITLE AND NUMBER</span>
                    </td>
                    <td colspan="5">${esc(exam.module_title || '-')}</td>
                </tr>
                <tr>
                    <td>
                        <strong>NOMBOR DAN NAMA SUB MODUL /</strong><br>
                        <span style="font-size:11.5px;">SUB MODULE NUMBER AND NAME</span>
                    </td>
                    <td colspan="5" style="font-weight:700;line-height:1.5;">${subModsHtml}</td>
                </tr>
                <tr>
                    <td>
                        <strong>NAMA CALON /</strong><br>
                        <span style="font-size:11.5px;">CANDIDATE'S NAME</span>
                    </td>
                    <td colspan="3" style="font-weight:800;color:#1e3a8a;text-transform:uppercase;">${esc(candidateName)}</td>
                    <td colspan="2" rowspan="2" style="width:25%;text-align:center;">
                        <strong>TEMPOH /</strong><br>
                        <span style="font-size:11.5px;">DURATION :</span>
                        <div style="margin-top:12px;font-weight:800;">${esc(exam.duration_minutes || 30)} MINIT</div>
                    </td>
                </tr>
                <tr>
                    <td>
                        <strong>NO. KAD PENGENALAN /</strong><br>
                        <span style="font-size:11.5px;">IC NUMBER</span>
                    </td>
                    <td colspan="3" style="font-weight:800;font-family:monospace;font-size:13.5px;color:#1e3a8a;">${esc(candidateIc)}</td>
                </tr>
                <tr>
                    <td>
                        <strong>KOD PROGRAM /</strong><br>
                        <span style="font-size:11.5px;">PROGRAMME CODE</span>
                    </td>
                    <td colspan="3" style="font-weight:700;color:#1e3a8a;text-transform:uppercase;">${esc(progCode)}</td>
                    <td colspan="2" rowspan="3" style="text-align:center;">
                        <strong>MARKAH /</strong><br>
                        <span style="font-size:11.5px;">SCORE :</span>
                        <div style="margin-top:20px;font-weight:800;">
                            ${isGraded
                                ? `<span style="color:#dc2626;font-size:17px;border-bottom:2px solid #dc2626;padding:0 6px;">${pct} %</span>`
                                : `_______________ %`
                            }
                        </div>
                    </td>
                </tr>
                <tr>
                    <td rowspan="2">
                        <strong>* PENILAIAN /</strong><br>
                        <span style="font-size:11.5px;">ASSESSMENT</span>
                    </td>
                    <td rowspan="2" style="width:13%;text-align:center;font-size:11px;">
                        ${attemptNo === 1 ? '<span class="ilkbs-pill-blue">KALI<br>PERTAMA</span>' : 'KALI<br>PERTAMA'}
                    </td>
                    <td colspan="2" style="text-align:center;padding:4px 6px;">
                        <strong>ULANGAN /</strong> REPEAT
                    </td>
                </tr>
                <tr>
                    <td colspan="2" style="padding:0;">
                        <table style="width:100%;border-collapse:collapse;border:none;text-align:center;">
                            <tr>
                                ${[1, 2, 3].map((n, idx) => `
                                    <td style="border:none;${idx < 2 ? 'border-right:1.2px solid #000;' : ''}width:33.3%;padding:5px 0;">
                                        ${attemptNo - 1 === n ? `<span class="ilkbs-circle-blue">${n}</span>` : n}
                                    </td>
                                `).join('')}
                            </tr>
                        </table>
                    </td>
                </tr>
                <tr>
                    <td>
                        <strong>TARIKH PENILAIAN /</strong><br>
                        <span style="font-size:11.5px;">ASSESSMENT DATE</span>
                    </td>
                    <td colspan="2" style="text-align:center;font-weight:800;color:#1e3a8a;">${esc(dateStr)}</td>
                    <td style="width:17%;text-align:center;">
                        <strong>* KEPUTUSAN</strong><br>
                        <span style="font-size:11.5px;">/ RESULT</span>
                    </td>
                    <td style="width:12.5%;text-align:center;">
                        ${isGraded && passed ? wrapRedHandOval(lulusFrontTxt) : lulusFrontTxt}
                    </td>
                    <td style="width:12.5%;text-align:center;">
                        ${isGraded && !passed ? wrapRedHandOval(gagalFrontTxt) : gagalFrontTxt}
                    </td>
                </tr>
            </table>
            <div style="font-size:11px;font-weight:700;margin-top:8px;">Bulatkan pada yang bertanda (*)</div>
            ${renderFooter()}
        `;
    }

    function renderSectionHeaderHtml(q) {
        const lines = String(q.question_text || '').trim().split(/\r?\n/);
        const headTitle = lines[0] || '';
        const bodyDesc = lines.slice(1).join('\n');
        return `
            <div>
                <table style="width:100%;border-collapse:collapse;border:1.5px solid #000;background:#fff;font-size:13px;color:#000;">
                    <tr>
                        <td style="width:105px;border:1.2px solid #000;background:#d1d5db;font-weight:800;text-align:center;padding:5px;">SECTION</td>
                        <td rowspan="2" style="border:1.2px solid #000;padding:9px 14px;vertical-align:top;">
                            <div style="font-weight:800;text-transform:uppercase;margin-bottom:3px;">${esc(headTitle)}</div>
                            <div style="white-space:pre-line;line-height:1.45;">${esc(bodyDesc)}</div>
                            ${q.rubric ? `<div style="margin-top:8px;padding:6px 10px;border:1.2px solid #000;background:#f8fafc;font-weight:700;text-align:center;">${esc(q.rubric)}</div>` : ''}
                        </td>
                    </tr>
                    <tr>
                        <td style="border:1.2px solid #000;font-weight:900;font-size:15px;text-align:center;padding:10px;">${esc(q.section_label || 'A')}</td>
                    </tr>
                </table>
                ${q.image_url ? `<div style="margin-top:10px;text-align:center;"><img src="${esc(q.image_url)}" style="max-height:200px;max-width:100%;border:1px solid #ccc;padding:4px;background:#fff;"></div>` : ''}
            </div>
        `;
    }

    function renderEndOfPaperMarker() {
        return `<div style="text-align:center;font-weight:800;font-size:12.5px;letter-spacing:1.2px;margin-top:26px;padding-top:10px;color:#000;">- KERTAS SOALAN TAMAT -</div>`;
    }

    function renderBackCoverHtml(opts = {}) {
        injectPaperStyles();
        const exam = opts.exam || {};
        if (!hasBackCover(exam)) return '';

        const sub = opts.submission || null;
        const ps = opts.ps || null;
        const pvs = opts.pvs || null;
        const totalPages = opts.totalPages || 2;
        const pageNo = opts.pageNo || totalPages;

        const isGraded = Boolean(sub && opts.showMarks);
        const pct = isGraded ? Number(sub.percentage || 0) : null;
        const passed = isGraded ? Boolean(sub.is_passed) : null;
        const att = Number(sub?.attempt_number || 1);
        const isUlang = isGraded && !passed;
        const isMin = isGraded && passed && att > 1;

        return `
            ${renderRunningHeader(exam.paper_code || '-', pageNo, totalPages, true)}

            <table class="ilkbs-tbl" style="margin-top:8px;">
                <tr>
                    <td style="width:38%;padding:12px 10px;">
                        <strong>MARKAH KESELURUHAN /</strong><br>TOTAL MARK
                    </td>
                    <td colspan="2" style="text-align:center;padding:12px 10px;font-size:15px;">
                        ${isGraded
                            ? `<strong style="color:#dc2626;font-size:18px;border-bottom:2px solid #dc2626;padding:0 10px;">${pct} %</strong>`
                            : `_______________________ <strong style="font-size:17px;">%</strong>`
                        }
                    </td>
                </tr>
                <tr>
                    <td><strong>* KEPUTUSAN /</strong> RESULT</td>
                    <td style="width:31%;text-align:center;font-weight:700;">
                        ${isGraded && passed ? wrapRedHandOval('LULUS') : 'LULUS'}
                    </td>
                    <td style="width:31%;text-align:center;font-weight:700;">
                        ${isGraded && !passed ? wrapRedHandOval('GAGAL') : 'GAGAL'}
                    </td>
                </tr>
                <tr>
                    <td style="height:135px;vertical-align:middle;">
                        <span style="text-decoration:underline;">PENGAJAR SUBJEK (PS)</span> <strong>:</strong><br><br>
                        <strong>NAMA DAN TANDATANGAN /</strong><br>NAME AND SIGNATURE
                    </td>
                    <td colspan="2" style="vertical-align:bottom;padding:12px;">
                        ${ps?.signature_url ? `<img src="${esc(ps.signature_url)}" style="max-height:54px;object-fit:contain;margin-bottom:4px;">` : ''}
                        ${ps?.full_name ? `<div style="font-size:12px;font-weight:800;color:#1e3a8a;text-transform:uppercase;">${esc(ps.full_name)}<br><span style="font-size:11px;font-weight:600;">${esc(ps.job_title || 'PENGAJAR SUBJEK (PS)')}</span></div>` : ''}
                    </td>
                </tr>
                <tr>
                    <td>
                        <strong>TARIKH SEMAKAN /</strong><br>MARKING DATE
                    </td>
                    <td colspan="2" style="font-weight:700;">${sub?.ps_verified_at ? esc(formatDateMY(sub.ps_verified_at)) : ''}</td>
                </tr>
                <tr>
                    <td><strong>* ULASAN PS /</strong> PS's COMMENT</td>
                    <td colspan="2" style="text-align:center;font-weight:700;">
                        ${isUlang ? wrapRedHandOval('ULANG NILAI') : 'ULANG NILAI'}
                        <span style="margin:0 8px;">/</span>
                        ${isMin ? wrapRedHandOval('MINIMUM LULUS') : 'MINIMUM LULUS'}
                    </td>
                </tr>
                <tr>
                    <td style="height:135px;vertical-align:middle;">
                        <span style="text-decoration:underline;">PEGAWAI VERIFIKASI SUBJEK (PVS)</span> <strong>:</strong><br><br>
                        <strong>NAMA DAN TANDATANGAN /</strong><br>NAME AND SIGNATURE
                    </td>
                    <td colspan="2" style="vertical-align:bottom;padding:12px;">
                        ${pvs?.signature_url ? `<img src="${esc(pvs.signature_url)}" style="max-height:54px;object-fit:contain;margin-bottom:4px;">` : ''}
                        ${pvs?.full_name ? `<div style="font-size:12px;font-weight:800;color:#065f46;text-transform:uppercase;">${esc(pvs.full_name)}<br><span style="font-size:11px;font-weight:600;">${esc(pvs.job_title || 'PEGAWAI VERIFIKASI SUBJEK (PVS)')}</span></div>` : ''}
                    </td>
                </tr>
                <tr>
                    <td>
                        <strong>TARIKH PENGESAHAN /</strong><br>VALIDATION DATE
                    </td>
                    <td colspan="2" style="font-weight:700;">${sub?.pvs_verified_at ? esc(formatDateMY(sub.pvs_verified_at)) : ''}</td>
                </tr>
            </table>
            <div style="font-size:11px;font-weight:700;margin-top:10px;">Bulatkan pada yang bertanda (*)</div>
            ${renderFooter()}
        `;
    }

    return {
        TEMPLATE_LIST,
        isJpkCoreAbilities,
        hasBackCover,
        injectPaperStyles,
        wrapRedHandOval,
        renderRunningHeader,
        renderFooter,
        renderEndOfPaperMarker,
        renderFrontCoverHtml,
        renderSectionHeaderHtml,
        renderBackCoverHtml
    };
})();
