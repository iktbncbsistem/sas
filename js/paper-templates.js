// js/paper-templates.js (v16 - Format Rasmi JPK TPL-D-TUGASAN-T1 & Kertas Kerja Sebiji Pustaka Templat)
window.SAS_PAPER_TEMPLATES = (function () {
    const VERSION = 16;
    const KBS_LOGO_URL = 'https://zschpplwautgiwdfwkau.supabase.co/storage/v1/object/public/logo/kbs-logo.png';
    const ILKBS_LOGO_URL = 'https://zschpplwautgiwdfwkau.supabase.co/storage/v1/object/public/logo/ilkbs_1.png';
    const JPK_META_DELIM = '---JPK_META---';

    const TEMPLATE_LIST = [
        { id: 'UMUM_UJIAN_V31', label: 'Subjek Umum / Teknikal ILKBS (v3.1)' },
        { id: 'JPK_CA_TUGASAN', label: 'Kertas Tugasan (Core Abilities) — Format JPK' },
        { id: 'JPK_CA_KERJA', label: 'Kertas Kerja (Core Abilities) — Format JPK' }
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

    function encodeJpkSubModules(abilityText, metaObj = {}) {
        const cleanAbility = String(abilityText || '').split(JPK_META_DELIM)[0].trim();
        const safeMeta = {
            jpk_type: metaObj.jpk_type || 'TUGASAN',
            custom_title: metaObj.custom_title || '',
            program_noss: metaObj.program_noss || '',
            tahap: metaObj.tahap || '',
            ca_title: metaObj.ca_title || '',
            purpose: metaObj.purpose || '',
            instruction: metaObj.instruction || '',
            force_ilkbs: Boolean(metaObj.force_ilkbs)
        };
        return `${cleanAbility}\n${JPK_META_DELIM}\n${JSON.stringify(safeMeta)}`;
    }

    function extractJpkMeta(exam = {}) {
        const rawSub = String(exam.sub_modules || '');
        let abilityFromSub = rawSub;
        let embedded = {};
        if (rawSub.includes(JPK_META_DELIM)) {
            const parts = rawSub.split(JPK_META_DELIM);
            abilityFromSub = (parts[0] || '').trim();
            try {
                embedded = JSON.parse((parts[1] || '').trim()) || {};
            } catch (_) {
                embedded = {};
            }
        }
        const pm = (exam.paper_meta && typeof exam.paper_meta === 'object') ? exam.paper_meta : {};
        const merged = { ...embedded, ...pm };
        merged.ability_statement = String(pm.ability_statement || abilityFromSub || '').split(JPK_META_DELIM)[0].trim();
        return merged;
    }

    function getJpkPaperType(exam) {
        if (!exam) return null;
        const meta = extractJpkMeta(exam);
        if (meta.force_ilkbs) return null;

        const coverTpl = String(exam.cover_template || '').trim().toUpperCase();
        const aType = String(exam.assessment_type || meta.assessment_type || '').trim().toUpperCase();
        const titleUp = String(exam.title || '').trim().toUpperCase();
        const pCode = String(exam.paper_code || '').trim().toUpperCase();
        const sCode = String(exam.subject_code || '').trim().toUpperCase();

        if (
            coverTpl === 'JPK_CA_KERJA' ||
            coverTpl.startsWith('TPL-D-KERJA') ||
            meta.jpk_type === 'KERJA' ||
            aType === 'KERTAS KERJA (CORE ABILITIES)' ||
            aType === 'KERJA' ||
            titleUp === 'KERTAS KERJA (CORE ABILITIES)'
        ) {
            return 'KERJA';
        }

        if (
            coverTpl === 'JPK_CA_TUGASAN' ||
            coverTpl.startsWith('TPL-D-') ||
            meta.jpk_type === 'TUGASAN' ||
            aType === 'KERTAS TUGASAN (CORE ABILITIES)' ||
            titleUp === 'KERTAS TUGASAN (CORE ABILITIES)'
        ) {
            return 'TUGASAN';
        }

        if (
            meta.program_noss ||
            meta.ca_title ||
            String(exam.sub_modules || '').includes(JPK_META_DELIM) ||
            pCode.startsWith('Z-009') ||
            sCode.startsWith('NCS')
        ) {
            if (/\/K\s*\(/i.test(pCode) || aType.includes('KERJA')) return 'KERJA';
            return 'TUGASAN';
        }

        return null;
    }

    function isJpkCoreAbilities(exam) {
        return Boolean(getJpkPaperType(exam));
    }

    function hasBackCover(exam) {
        const jpkType = getJpkPaperType(exam);
        if (jpkType === 'TUGASAN') return false;
        if (jpkType === 'KERJA') return true;
        return true;
    }

    // Logo Vektor Asli JPK Malaysia (#201b5b - Bulatan + Lambang M + JPK) sebiji TPL-D-TUGASAN-T1
    function renderJpkLogoImgHtml(heightPx = 112) {
        return `
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 146" style="height:${heightPx}px;width:auto;display:block;margin:0 auto;" aria-label="Logo JPK">
                <circle cx="60" cy="22" r="14.5" fill="#201b5b"/>
                <polygon points="37.5,31 60,71 82.5,31 102.5,81.5 93.8,96.5 82.5,76.5 60,115 37.5,76.5 26.2,96.5 17.5,81.5" fill="#201b5b"/>
                <text x="60" y="139" text-anchor="middle" font-family="Arial, Tahoma, sans-serif" font-weight="800" font-size="18.5" letter-spacing="0.8" fill="#111111">JPK</text>
            </svg>
        `;
    }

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
        if (document.getElementById('sas-ilkbs-paper-styles-v16')) return;
        ['sas-ilkbs-paper-styles', 'sas-ilkbs-paper-styles-v15'].forEach((id) => document.getElementById(id)?.remove());
        const st = document.createElement('style');
        st.id = 'sas-ilkbs-paper-styles-v16';
        st.textContent = `
            .ilkbs-a4-sheet {
                width: 100%;
                max-width: 820px;
                min-height: 1080px;
                background: #ffffff;
                color: #000000;
                font-family: Arial, Tahoma, Helvetica, sans-serif;
                margin: 0 auto;
                padding: 32px 44px 26px 92px;
                border-radius: 2px;
                box-shadow: 0 6px 20px rgba(0, 0, 0, 0.25);
                box-sizing: border-box;
                display: flex;
                flex-direction: column;
            }
            /* Margin simetri standard A4 apabila helaian mengandungi jadual JPK */
            .ilkbs-a4-sheet:has(.jpk-running-hdr) {
                padding: 34px 54px 30px 54px;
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
            .jpk-running-hdr {
                width: 100%;
                border-collapse: collapse;
                border: 1px solid #cbd5e1;
                font-size: 11px;
                color: #64748b;
                margin-bottom: 6px;
            }
            .jpk-running-hdr td {
                border: 1px solid #cbd5e1;
                padding: 4px 10px;
                vertical-align: middle;
            }
            .jpk-tbl {
                width: 100%;
                border-collapse: collapse;
                border: 1.2px solid #000;
                font-size: 12px;
                line-height: 1.42;
                color: #000;
            }
            .jpk-tbl td, .jpk-tbl th {
                border: 1px solid #000;
                padding: 8px 11px;
                vertical-align: middle;
            }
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
            @media print {
                body { background: #fff !important; }
                .ilkbs-a4-sheet {
                    box-shadow: none !important;
                    margin: 0 auto !important;
                    page-break-after: always;
                    min-height: 275mm;
                    padding: 14mm 16mm 12mm 16mm !important;
                }
                .ilkbs-a4-sheet:last-child { page-break-after: auto; }
            }
            @media (max-width: 640px) {
                .ilkbs-a4-sheet, .ilkbs-a4-sheet:has(.jpk-running-hdr) { padding: 18px 14px 20px 14px; min-height: auto; }
                .ilkbs-tbl, .jpk-tbl { font-size: 11px; }
                .ilkbs-tbl td, .jpk-tbl td { padding: 5px 6px; }
            }
        `;
        document.head.appendChild(st);
    }

    function renderJpkTopRunningBar(paperCode, pageNo, totalPages, blankPageOnCover = false) {
        return `
            <table class="jpk-running-hdr">
                <tr>
                    <td style="width:27%;"><strong>NO. KOD /</strong> <em>CODE NO.</em></td>
                    <td style="width:45%;text-align:center;font-weight:700;">${esc(paperCode || '-')}</td>
                    <td style="width:28%;line-height:1.35;">
                        <div style="display:flex;justify-content:space-between;">
                            <span><strong>Muka Surat /</strong> <em>Page :</em></span>
                            <span>${blankPageOnCover ? '' : esc(pageNo)}</span>
                        </div>
                        <div style="display:flex;justify-content:space-between;">
                            <span><strong>Drpd /</strong> <em>of</em></span>
                            <span>: ${esc(totalPages)}</span>
                        </div>
                    </td>
                </tr>
            </table>
        `;
    }

    function renderRunningHeader(paperCode, pageNo, totalPages, showShieldLogo, exam = null) {
        if (exam && isJpkCoreAbilities(exam)) {
            return `<div style="margin-bottom:14px;">${renderJpkTopRunningBar(paperCode, pageNo, totalPages, false)}</div>`;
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
            return `<div style="margin-top:auto;padding-top:16px;"></div>`;
        }
        return `
            <div class="ilkbs-sheet-footer">
                <span>Cawangan Teknikal &amp; Kualiti Latihan</span>
                <span>${esc(versionText)}</span>
            </div>
        `;
    }

    function formatJpkAbilityLines(rawText) {
        const lines = String(rawText || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
        if (!lines.length) return '-';
        const items = [];
        lines.forEach((line) => {
            const m = line.match(/^(\d{2}\.\d{2})\s+(.*)$/);
            if (m) {
                items.push({ code: m[1], text: m[2] });
            } else if (items.length) {
                items[items.length - 1].text += '\n' + line;
            } else {
                items.push({ code: '', text: line });
            }
        });
        return items.map((it, idx) => {
            const weight = idx === 0 ? 'font-weight:800;' : 'font-weight:400;';
            if (!it.code) return `<div style="${weight}margin-bottom:5px;white-space:pre-line;">${esc(it.text)}</div>`;
            return `
                <div style="display:flex;gap:10px;${weight}margin-bottom:${idx < items.length - 1 ? '6px' : '0'};line-height:1.42;">
                    <span style="flex-shrink:0;">${esc(it.code)}</span>
                    <span style="white-space:pre-line;">${esc(it.text)}</span>
                </div>
            `;
        }).join('');
    }

    function renderJpkFrontCoverHtml(opts = {}) {
        const exam = opts.exam || {};
        const student = opts.student || {};
        const sub = opts.submission || null;
        const totalPages = opts.totalPages || 2;
        const jpkType = getJpkPaperType(exam) || 'TUGASAN';
        const isKerja = jpkType === 'KERJA';
        const pm = extractJpkMeta(exam);
        const up = (v) => String(v ?? '').trim().toUpperCase();

        const defaultCode = isKerja ? 'Z-009-1:2015-M01/K(1/1)' : 'Z-009-1:2015-M01/T(1/3)';
        const paperCode = up(exam.paper_code || defaultCode);

        const rawTitle = up(pm.custom_title || exam.title || '');
        const cleanTitle = (rawTitle && !['KERTAS TUGASAN (CORE ABILITIES)', 'KERTAS KERJA (CORE ABILITIES)', 'TUGASAN'].includes(rawTitle))
            ? rawTitle
            : 'BAHASA DI TEMPAT KERJA';

        const progNoss = up(pm.program_noss || 'Z-009-1: 2015 KEBOLEHAN TERAS');
        const tahapVal = up(pm.tahap || (exam.level === '2' ? 'DUA (2)' : (exam.level === '3' ? 'TIGA (3)' : (exam.level === '4' ? 'EMPAT (4)' : 'SATU (1)'))));
        const caTitle = up(pm.ca_title || exam.module_title || 'CA01 ASAS KOMUNIKASI PEKERJAAN');
        const abilityHtml = formatJpkAbilityLines(pm.ability_statement || '');

        const purposeLabelBm = isKerja ? 'OBJEKTIF PRESTASI AKHIRAN (TPO)' : 'TUJUAN';
        const purposeLabelEn = isKerja ? 'TERMINAL PERFORMANCE OBJECTIVE' : 'PURPOSE';
        const purposeTxt = pm.purpose || (isKerja
            ? 'Pelatih yang berjaya menamatkan modul ini boleh melaksanakan komunikasi di tempat kerja dengan menggunakan bahasa dan saluran komunikasi yang bersesuaian mengikut prosedur organisasi.'
            : 'Kertas Tugasan ini bertujuan untuk memantapkan pengetahuan dan pemahaman pelatih mengenai penggunaan bahasa yang bersesuaian ditempat kerja.');
        const instructionTxt = pm.instruction || (isKerja
            ? 'Pelatih dikehendaki melaksanakan langkah kerja yang ditetapkan dengan mematuhi aspek keselamatan, kualiti kerja, serta etika komunikasi di tempat kerja.'
            : 'Pelatih hendaklah menjawab semua soalan dan dibenarkan merujuk Kertas Penerangan yang berkaitan.');

        const sheetBannerBm = isKerja ? 'KERTAS KERJA' : 'KERTAS TUGASAN';
        const sheetBannerEn = isKerja ? '(WORK SHEET)' : '(ASSIGNMENT SHEET)';

        const candidateName = up(student.full_name || sub?.student_name || '[AUTO: NAMA PELATIH LOG MASUK]');
        const candidateIc = (student.ic_number || sub?.student_ic)
            ? formatMyKad(student.ic_number || sub?.student_ic)
            : '[AUTO: NO. MYKAD PELATIH]';
        const dateStr = formatDateMY(sub?.submitted_at || opts.assessmentDate || new Date());

        const isGraded = Boolean(sub && sub.percentage !== undefined && sub.percentage !== null && opts.showMarks);
        const pct = isGraded ? Number(sub.percentage) : null;
        const passed = isGraded ? Boolean(sub.is_passed) : null;

        return `
            ${renderJpkTopRunningBar(paperCode, 1, totalPages, true)}

            <table class="jpk-tbl" style="margin-bottom:16px;">
                <tr>
                    <td colspan="3" style="padding:16px 18px 14px;background:#fff;">
                        <div style="display:flex;align-items:flex-start;">
                            <div style="width:31.5%;display:flex;justify-content:center;align-items:center;padding-top:2px;flex-shrink:0;">
                                ${renderJpkLogoImgHtml(112)}
                            </div>
                            <div style="flex:1;padding-left:6px;text-align:left;color:#000;">
                                <div style="font-size:11.8px;font-weight:800;line-height:1.38;letter-spacing:0.1px;">
                                    JABATAN PEMBANGUNAN KEMAHIRAN<br>
                                    KEMENTERIAN SUMBER MANUSIA<br>
                                    ARAS 7 &amp; 8 BLOK D4, KOMPLEK D<br>
                                    PUSAT PENTADBIRAN KERAJAAN PERSEKUTUAN<br>
                                    62530 PUTRAJAYA
                                </div>
                                <div style="margin-top:14px;">
                                    <div style="font-size:19px;font-weight:900;letter-spacing:0.3px;line-height:1.18;color:#000;">${sheetBannerBm}</div>
                                    <div style="font-size:13px;font-style:italic;font-weight:400;margin-top:2px;color:#000;">${sheetBannerEn}</div>
                                </div>
                            </div>
                        </div>
                    </td>
                </tr>
                <tr>
                    <td style="width:31.5%;">
                        <strong>KOD DAN NAMA<br>PROGRAM /</strong><br>
                        <em style="font-size:11.5px;">PROGRAM'S CODE AND<br>NAME</em>
                    </td>
                    <td colspan="2" style="font-weight:800;">${esc(progNoss)}</td>
                </tr>
                <tr>
                    <td>
                        <strong>TAHAP /</strong> <em>LEVEL</em>
                    </td>
                    <td colspan="2" style="font-weight:800;">${esc(tahapVal)}</td>
                </tr>
                <tr>
                    <td>
                        <strong>NO. DAN TAJUK<br>KEBOLEHAN TERAS /</strong><br>
                        <em style="font-size:11.5px;">CORE ABILITY NO. AND<br>TITLE</em>
                    </td>
                    <td colspan="2" style="font-weight:800;">${esc(caTitle)}</td>
                </tr>
                <tr>
                    <td>
                        <strong>NO. DAN PENYATAAN<br>KEBOLEHAN /</strong><br>
                        <em style="font-size:11.5px;">ABILITY NO. AND<br>STATEMENT</em>
                    </td>
                    <td colspan="2" style="padding:10px 11px;">${abilityHtml}</td>
                </tr>
                <tr>
                    <td>
                        <strong>NO. KOD /</strong> <em>CODE NO.</em>
                    </td>
                    <td style="width:38.5%;font-weight:800;">${esc(paperCode)}</td>
                    <td style="width:30%;line-height:1.45;">
                        <div style="display:flex;justify-content:space-between;">
                            <span><strong>Muka Surat /</strong> <em>Page:</em></span>
                            <strong>1</strong>
                        </div>
                        <div style="display:flex;justify-content:space-between;">
                            <span><strong>Drpd /</strong> <em>Of</em></span>
                            <strong>${esc(totalPages)}</strong>
                        </div>
                    </td>
                </tr>
            </table>

            <table class="jpk-tbl" style="margin-bottom:18px;">
                <tr>
                    <td style="width:31.5%;"><strong>NAMA PELATIH /</strong><br><em style="font-size:11px;">TRAINEE'S NAME</em></td>
                    <td style="font-weight:800;color:#1e3a8a;">${esc(candidateName)}</td>
                    <td style="width:24%;text-align:center;" rowspan="2">
                        <div style="font-weight:800;font-size:11px;">${isKerja ? 'KEPUTUSAN' : 'MARKAH'}</div>
                        <div style="margin-top:8px;font-weight:800;">
                            ${isGraded
                                ? `<div style="color:#dc2626;font-size:16px;">${pct} %</div><div style="margin-top:2px;">${wrapRedHandOval(passed ? 'TERAMPIL' : 'BELUM TERAMPIL')}</div>`
                                : (isKerja ? '[ &nbsp; ] TERAMPIL<br>[ &nbsp; ] BELUM' : `_______ / ${esc(exam.total_marks || 20)}`)
                            }
                        </div>
                    </td>
                </tr>
                <tr>
                    <td><strong>NO. KP &amp; TARIKH /</strong><br><em style="font-size:11px;">NRIC &amp; DATE</em></td>
                    <td style="font-weight:700;color:#1e3a8a;"><span style="font-family:monospace;">${esc(candidateIc)}</span> &nbsp;|&nbsp; ${esc(dateStr)}</td>
                </tr>
            </table>

            <div style="font-size:12.5px;line-height:1.55;color:#000;padding:0 2px;">
                <div style="margin-bottom:12px;">
                    <strong>TAJUK /</strong> <em>TITLE</em> : &nbsp;<strong style="font-size:13px;">${esc(cleanTitle)}</strong>
                </div>
                <div style="margin-bottom:12px;">
                    <div><strong>${purposeLabelBm} /</strong> <em>${purposeLabelEn}</em> :</div>
                    <div style="margin-top:4px;white-space:pre-line;text-align:justify;">${esc(purposeTxt)}</div>
                </div>
                <div>
                    <div><strong>ARAHAN /</strong> <em>INSTRUCTION</em> :</div>
                    <div style="margin-top:4px;white-space:pre-line;text-align:justify;">${esc(instructionTxt)}</div>
                </div>
            </div>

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

        const subModsRaw = up(String(exam.sub_modules || '').split(JPK_META_DELIM)[0]);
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

    function renderJpkKerjaBackCoverHtml(opts = {}) {
        const exam = opts.exam || {};
        const sub = opts.submission || null;
        const ps = opts.ps || null;
        const totalPages = opts.totalPages || 2;
        const pageNo = opts.pageNo || totalPages;
        const isGraded = Boolean(sub && opts.showMarks);
        const passed = isGraded ? Boolean(sub.is_passed) : null;

        return `
            ${renderRunningHeader(exam.paper_code || '-', pageNo, totalPages, false, exam)}

            <div style="font-weight:900;font-size:13.5px;margin-bottom:8px;text-transform:uppercase;">
                SENARAI SEMAK KERJA / <span style="font-style:italic;font-weight:700;">WORK CHECKLIST</span>
            </div>
            <div style="font-size:11.5px;margin-bottom:10px;">
                Tandakan (✓) pada ruang <strong>Terima</strong> atau <strong>Tidak Terima</strong> bagi setiap kriteria penilaian di bawah:
            </div>

            <table class="jpk-tbl" style="margin-bottom:16px;">
                <thead>
                    <tr style="background:#f3f4f6;text-align:center;font-weight:800;">
                        <th style="width:7%;">BIL.</th>
                        <th style="width:51%;">TAHAP PENCAPAIAN / KRITERIA SEMAKAN</th>
                        <th style="width:12%;">TERIMA</th>
                        <th style="width:14%;">TIDAK TERIMA</th>
                        <th style="width:16%;">CATATAN</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td style="text-align:center;font-weight:700;">A.</td>
                        <td><strong>PROSES KERJA</strong><br><span style="font-size:11px;">Kaedah pelaksanaan langkah kerja dan penggunaan bahasa/komunikasi mengikut prosedur.</span></td>
                        <td style="text-align:center;font-weight:800;color:#1a7f37;">${isGraded && passed ? '✓' : ''}</td>
                        <td style="text-align:center;font-weight:800;color:#dc2626;">${isGraded && !passed ? '✓' : ''}</td>
                        <td></td>
                    </tr>
                    <tr>
                        <td style="text-align:center;font-weight:700;">B.</td>
                        <td><strong>HASIL KERJA</strong><br><span style="font-size:11px;">Ketepatan maklumat, kekemasan penyampaian dan pencapaian objektif kerja.</span></td>
                        <td style="text-align:center;font-weight:800;color:#1a7f37;">${isGraded && passed ? '✓' : ''}</td>
                        <td style="text-align:center;font-weight:800;color:#dc2626;">${isGraded && !passed ? '✓' : ''}</td>
                        <td></td>
                    </tr>
                    <tr>
                        <td style="text-align:center;font-weight:700;">C.</td>
                        <td><strong>SIKAP &amp; KESELAMATAN</strong><br><span style="font-size:11px;">Etika komunikasi, disiplin diri serta pematuhan keselamatan di tempat kerja.</span></td>
                        <td style="text-align:center;font-weight:800;color:#1a7f37;">${isGraded && passed ? '✓' : ''}</td>
                        <td style="text-align:center;font-weight:800;color:#dc2626;">${isGraded && !passed ? '✓' : ''}</td>
                        <td></td>
                    </tr>
                </tbody>
            </table>

            <table class="jpk-tbl" style="margin-bottom:16px;">
                <tr>
                    <td style="width:34%;font-weight:800;">KEPUTUSAN PENILAIAN / <span style="font-weight:400;font-style:italic;">RESULT</span></td>
                    <td style="width:33%;text-align:center;font-weight:800;">
                        ${isGraded && passed ? wrapRedHandOval('TERAMPIL') : '[ &nbsp; ] TERAMPIL'}
                    </td>
                    <td style="width:33%;text-align:center;font-weight:800;">
                        ${isGraded && !passed ? wrapRedHandOval('BELUM TERAMPIL') : '[ &nbsp; ] BELUM TERAMPIL'}
                    </td>
                </tr>
                <tr>
                    <td style="font-weight:700;">ULASAN PEGAWAI PENILAI</td>
                    <td colspan="2" style="height:48px;">${sub?.ps_comment ? esc(sub.ps_comment) : ''}</td>
                </tr>
            </table>

            <table class="jpk-tbl">
                <tr style="background:#f3f4f6;font-weight:800;text-align:center;">
                    <td style="width:50%;">TANDATANGAN PELATIH</td>
                    <td style="width:50%;">TANDATANGAN PENGAJAR / PEGAWAI PENILAI</td>
                </tr>
                <tr>
                    <td style="height:105px;vertical-align:bottom;padding:10px;">
                        <div style="font-size:11.5px;">Tarikh: ${sub?.submitted_at ? esc(formatDateMY(sub.submitted_at)) : '____________________'}</div>
                    </td>
                    <td style="height:105px;vertical-align:bottom;padding:10px;">
                        ${ps?.signature_url ? `<img src="${esc(ps.signature_url)}" style="max-height:48px;object-fit:contain;margin-bottom:4px;">` : ''}
                        ${ps?.full_name ? `<div style="font-size:11.5px;font-weight:800;">${esc(ps.full_name)}</div>` : '<div style="font-size:11.5px;">Nama: ____________________</div>'}
                        <div style="font-size:11.5px;margin-top:3px;">Tarikh: ${sub?.ps_verified_at ? esc(formatDateMY(sub.ps_verified_at)) : '____________________'}</div>
                    </td>
                </tr>
            </table>

            ${renderFooter('', exam)}
        `;
    }

    function renderBackCoverHtml(opts = {}) {
        injectPaperStyles();
        const exam = opts.exam || {};
        const jpkType = getJpkPaperType(exam);
        if (jpkType === 'TUGASAN') return '';
        if (jpkType === 'KERJA') return renderJpkKerjaBackCoverHtml(opts);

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
        VERSION,
        JPK_META_DELIM,
        TEMPLATE_LIST,
        encodeJpkSubModules,
        extractJpkMeta,
        getJpkPaperType,
        isJpkCoreAbilities,
        hasBackCover,
        renderJpkLogoImgHtml,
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
