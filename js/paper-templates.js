// js/paper-templates.js (v34 - Enjin Multi-Peranan PS/PP/PVS/PPD/PPL & Penugasan Kumpulan Pelajar + MS Word Picture Format)
window.SAS_PAPER_TEMPLATES = (function () {
    const VERSION = 34;
    const KBS_LOGO_URL = 'https://zschpplwautgiwdfwkau.supabase.co/storage/v1/object/public/logo/kbs-logo.png';
    const ILKBS_LOGO_URL = 'https://zschpplwautgiwdfwkau.supabase.co/storage/v1/object/public/logo/ilkbs_1.png';
    const JPK_LOGO_URL = 'https://zschpplwautgiwdfwkau.supabase.co/storage/v1/object/public/logo/logo-jpk.png';
    const JPK_LOGO_DATA_URI = 'data:image/jpeg;base64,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';
    const JPK_META_DELIM = '---JPK_META---';

    const TEMPLATE_LIST = [
        { id: 'UMUM_KUIZ_V31', label: '1. Kuiz — Subjek Umum ILKBS v3.1 (2026)' },
        { id: 'UMUM_TUGASAN_V31', label: '2. Tugasan — Subjek Umum ILKBS v3.1 (2026)' },
        { id: 'UMUM_UJIAN_V31', label: '3. Ujian Teori — Subjek Umum ILKBS v3.1 (2026)' },
        { id: 'UMUM_OA_V31', label: '4. Other Assessments (OA) — Subjek Umum ILKBS v3.1 (2026)' },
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
        if (t.includes('UJIAN TEORI')) return '(THEORY TEST)';
        if (t.includes('KUIZ 1')) return '(QUIZ 1)';
        if (t.includes('KUIZ 2')) return '(QUIZ 2)';
        if (t.includes('KUIZ 3')) return '(QUIZ 3)';
        if (t.includes('KUIZ')) return '(QUIZ)';
        if (t.includes('KERTAS TUGASAN AKHIR')) return '(FINAL ASSIGNMENT SHEET)';
        if (t.includes('TUGASAN AKHIR')) return '(FINAL ASSIGNMENT SHEET)';
        if (t.includes('KERTAS TUGASAN 1')) return '(ASSIGNMENT SHEET 1)';
        if (t.includes('KERTAS TUGASAN 2')) return '(ASSIGNMENT SHEET 2)';
        if (t.includes('KERTAS TUGASAN')) return '(ASSIGNMENT SHEET)';
        if (t.includes('TUGASAN 1')) return '(ASSIGNMENT 1)';
        if (t.includes('TUGASAN 2')) return '(ASSIGNMENT 2)';
        if (t.includes('OTHER ASSIGNMENT')) return '(FINAL ASSIGNMENT SHEET)';
        if (t.includes('OTHER ASSESSMENT')) return '(OTHER ASSESSMENT)';
        if (t.includes('TUGASAN')) return '(ASSIGNMENT SHEET)';
        if (t.includes('PEPERIKSAAN AKHIR')) return '(FINAL THEORY EXAMINATION)';
        return '';
    }

    function getIlkbsUmumSubtype(exam = {}) {
        if (!exam || isJpkCoreAbilities(exam)) return null;
        const tpl = String(exam.cover_template || '').toUpperCase().trim();
        const aType = String(exam.assessment_type || '').toUpperCase().trim();
        const titleUp = String(exam.title || '').toUpperCase().trim();
        const pCode = String(exam.paper_code || '').toUpperCase().trim();

        if (
            tpl === 'UMUM_KUIZ_V31' ||
            tpl.includes('TPL-E-KUIZ') ||
            aType.startsWith('KUIZ') ||
            titleUp.startsWith('KUIZ') ||
            /\/QZ\s*\(/i.test(pCode)
        ) {
            return 'KUIZ';
        }

        if (
            tpl === 'UMUM_OA_V31' ||
            tpl === 'UMUM_TUGASAN_V31' ||
            tpl.includes('TPL-E-OA') ||
            tpl.includes('TPL-E-TUGASAN') ||
            aType.includes('OTHER ASSESSMENT') ||
            aType.includes('OTHER ASSIGNMENT') ||
            aType === 'TUGASAN AKHIR' ||
            aType === 'TUGASAN' ||
            titleUp.includes('KERTAS TUGASAN AKHIR') ||
            titleUp.includes('OTHER ASSESSMENT') ||
            titleUp.includes('OTHER ASSIGNMENT') ||
            titleUp === 'TUGASAN' ||
            /\/(FA|OA)\s*\(/i.test(pCode)
        ) {
            return 'OA';
        }

        return 'UJIAN_TEORI';
    }

    // =====================================================================
    // UTILITI SOALAN ISI TEMPAT KOSONG (TAIP TERUS DI ATAS GARISAN JAWAPAN)
    // =====================================================================
    function stripInlineImgTokens(text) {
        return String(text ?? '').replace(/\[IMG(?:\|[^\]]+)?\]\([^)\s]+\)/gi, ' ');
    }

    function getBlankRegex() {
        // Padankan 3+ underscore; gabungkan jika garisan panjang terputus baris baru tanpa perkataan/koma di tengah
        return /_{3,}(?:[ \t]*\r?\n[ \t]*_{3,})*/g;
    }

    function countInlineBlanks(text) {
        const matches = stripInlineImgTokens(text).match(getBlankRegex());
        return matches ? matches.length : 0;
    }

    function hasInlineBlanks(q) {
        if (!q || (q.question_type || 'MCQ') !== 'STRUKTUR_TEKS') return false;
        return countInlineBlanks(q.question_text) > 0;
    }

    // Pemformat Teks Kaya Selamat: Menyokong [KOTAK]...[/KOTAK], [IMG|h=32](url), **tebal**, __garis bawah__, [i]condong[/i]
    function renderRichTextSegment(rawStr) {
        let s = esc(rawStr);

        // 1. Imej sebaris atau rajah penuh ala MS Word: [IMG|h=120,a=center,b=1](https://...) atau [IMG|h=32](https://...)
        s = s.replace(/\[IMG(?:\|([^\]]+))?\]\((https?:\/\/[^)\s&]+(?:&amp;[^)\s&]+)*)\)/gi, (_, paramStr, escapedUrl) => {
            let hNum = 32;
            let align = '';
            let border = '';
            if (paramStr) {
                const mh = paramStr.match(/(?:^|[,|])h=(\d+)/i);
                if (mh) hNum = parseInt(mh[1], 10) || 32;
                const ma = paramStr.match(/(?:^|[,|])a=(inline|left|center|right)/i);
                if (ma) align = ma[1].toLowerCase();
                const mb = paramStr.match(/(?:^|[,|])b=([01])/i);
                if (mb) border = mb[1];
            }
            const safeH = Math.max(16, Math.min(hNum, 680));
            const effAlign = align || (safeH >= 140 ? 'center' : 'inline');
            const hasBorder = border !== '' ? border === '1' : (safeH >= 140);
            const borderCls = hasBorder ? ' sas-img-bordered' : '';
            if (effAlign !== 'inline') {
                const alignCls = effAlign === 'left' ? ' sas-align-left' : (effAlign === 'right' ? ' sas-align-right' : ' sas-align-center');
                return `<img src="${escapedUrl}" alt="Rajah" class="sas-inline-img sas-block-img${alignCls}${borderCls}" style="max-height:${safeH}px;">`;
            }
            return `<img src="${escapedUrl}" alt="Ikon" class="sas-inline-img${borderCls}" style="height:${safeH}px;">`;
        });

        // 2. Kotak Pernyataan bersempadan hitam: [KOTAK]...[/KOTAK] (buang satu newline sejurus selepas/sebelum tag supaya tiada ruang kosong berlebihan)
        s = s.replace(/\[KOTAK\]\r?\n?([\s\S]*?)\r?\n?\[\/KOTAK\]\r?\n?/gi, (_, inner) => {
            return `<div class="sas-stmt-box">${inner}</div>`;
        });

        // 3. Teks Tebal (**teks** atau [b]teks[/b])
        s = s.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
        s = s.replace(/\[b\]([\s\S]*?)\[\/b\]/gi, '<strong>$1</strong>');

        // 4. Garis Bawah (__teks__ hanya jika ada huruf/nombor di dalamnya, atau [u]teks[/u])
        s = s.replace(/__([^_\n]*[a-zA-Z0-9][^_\n]*)__/g, '<u>$1</u>');
        s = s.replace(/\[u\]([\s\S]*?)\[\/u\]/gi, '<u>$1</u>');

        // 5. Condong / Italic ([i]teks[/i]), Subskrip ([sub]2[/sub]) & Superskrip ([sup]2[/sup])
        s = s.replace(/\[i\]([\s\S]*?)\[\/i\]/gi, '<em>$1</em>');
        s = s.replace(/\[sub\]([\s\S]*?)\[\/sub\]/gi, '<sub>$1</sub>');
        s = s.replace(/\[sup\]([\s\S]*?)\[\/sup\]/gi, '<sup>$1</sup>');

        return s;
    }

    function renderRichTextHtml(rawText) {
        return renderRichTextSegment(String(rawText ?? ''));
    }

    function hasRichMedia(rawText) {
        const t = String(rawText ?? '');
        return /\[IMG(?:\|[^\]]+)?\]\(https?:\/\//i.test(t) || /\[KOTAK\]/i.test(t);
    }

    function parseSavedBlanks(savedAns, numBlanks) {
        const out = Array(Math.max(0, numBlanks)).fill('');
        if (!savedAns || numBlanks <= 0) return out;
        if (Array.isArray(savedAns.blanks)) {
            for (let i = 0; i < numBlanks; i++) {
                out[i] = String(savedAns.blanks[i] ?? '');
            }
            return out;
        }
        if (typeof savedAns.answer_text === 'string' && savedAns.answer_text.trim()) {
            const parts = numBlanks === 1
                ? [savedAns.answer_text]
                : savedAns.answer_text.split(/\s*,\s*/);
            for (let i = 0; i < numBlanks; i++) {
                const p = String(parts[i] ?? '').trim();
                out[i] = p === '-' ? '' : p;
            }
        }
        return out;
    }

    function renderInlineBlanksHtml(questionText, valuesArr = [], opts = {}) {
        const raw = String(questionText ?? '');
        // Lindungi token [IMG...](...) dahulu supaya underscore di dalam URL gambar tidak dianggap garisan kosong
        const imgPlaceholders = [];
        const safeRaw = raw.replace(/\[IMG(?:\|[^\]]+)?\]\([^)\s]+\)/gi, (m) => {
            const key = `@@SASIMG${imgPlaceholders.length}@@`;
            imgPlaceholders.push(m);
            return key;
        });
        const restoreImgs = (seg) => seg.replace(/@@SASIMG(\d+)@@/g, (_, idx) => imgPlaceholders[Number(idx)] || '');

        const re = getBlankRegex();
        let lastIdx = 0;
        let bIdx = 0;
        let html = '';
        let match;

        while ((match = re.exec(safeRaw)) !== null) {
            html += renderRichTextSegment(restoreImgs(safeRaw.slice(lastIdx, match.index)));
            const token = match[0].replace(/\s+/g, '');
            const val = String(valuesArr[bIdx] ?? '');
            if (opts.mode === 'print') {
                const minPx = Math.min(220, Math.max(85, token.length * 8));
                html += `<span class="sas-print-blank-line" style="display:inline-block;min-width:${minPx}px;border-bottom:1.2px solid #000;height:1.05em;vertical-align:baseline;margin:0 2px;text-align:center;font-weight:700;color:#1e3a8a;">${val ? esc(val) : '&nbsp;'}</span>`;
            } else {
                const minCh = Math.min(26, Math.max(12, Math.round(token.length * 1.1)));
                const widthCh = Math.max(minCh, val.length + 3);
                html += `<input type="text" class="allow-input sas-inline-blank-inp" data-blank-idx="${bIdx}" data-min-ch="${minCh}" value="${esc(val)}" aria-label="Ruang jawapan ${bIdx + 1}" autocomplete="off" spellcheck="false" style="width:${widthCh}ch;">`;
            }
            bIdx++;
            lastIdx = re.lastIndex;
        }
        html += renderRichTextSegment(restoreImgs(safeRaw.slice(lastIdx)));
        return html;
    }

    // =====================================================================
    // PENGESANAN & METADATA TEMPLAT JPK CORE ABILITIES
    // =====================================================================
    function encodeJpkSubModules(abilityText, metaObj = {}) {
        const cleanAbility = String(abilityText || '').split(JPK_META_DELIM)[0].trim();
        const safeMeta = {
            jpk_type: metaObj.jpk_type || '',
            assessment_type: metaObj.assessment_type || '',
            custom_title: metaObj.custom_title || '',
            program_noss: metaObj.program_noss || '',
            tahap: metaObj.tahap || '',
            ca_title: metaObj.ca_title || '',
            purpose: metaObj.purpose || '',
            instruction: metaObj.instruction || '',
            drawing_data: metaObj.drawing_data || '',
            tem_noss: metaObj.tem_noss || '',
            work_steps: metaObj.work_steps || '',
            work_question: metaObj.work_question || '',
            gdrive_mode: metaObj.gdrive_mode || 'OPTIONAL',
            checklist_group: metaObj.checklist_group || '',
            target_group_ids: Array.isArray(metaObj.target_group_ids) ? metaObj.target_group_ids.filter(Boolean) : [],
            target_group_labels: Array.isArray(metaObj.target_group_labels) ? metaObj.target_group_labels.filter(Boolean) : [],
            duration_unit: ['MINIT', 'JAM', 'HARI'].includes(String(metaObj.duration_unit || '').toUpperCase())
                ? String(metaObj.duration_unit).toUpperCase()
                : '',
            duration_value: Number(metaObj.duration_value) > 0 ? Number(metaObj.duration_value) : null,
            auto_ai_marking: metaObj.auto_ai_marking !== false,
            rubric_items: Array.isArray(metaObj.rubric_items) ? metaObj.rubric_items : [],
            anti_cheat: Boolean(metaObj.anti_cheat),
            force_ilkbs: Boolean(metaObj.force_ilkbs)
        };
        return `${cleanAbility}\n${JPK_META_DELIM}\n${JSON.stringify(safeMeta)}`;
    }

    // Tukar duration_minutes + metadata unit kepada nilai & unit borang ('MINIT' | 'JAM' | 'HARI')
    function parseExamDurationFields(exam = {}, defaultMinutes = 30) {
        const pm = extractJpkMeta(exam);
        const totalMins = Number(exam?.duration_minutes) > 0 ? Number(exam.duration_minutes) : defaultMinutes;
        const savedUnit = String(pm?.duration_unit || '').toUpperCase();
        if (savedUnit === 'HARI') {
            const val = Number(pm.duration_value) > 0 ? Number(pm.duration_value) : Number((totalMins / 1440).toFixed(2));
            return { value: val, unit: 'HARI', totalMinutes: Math.round(val * 1440) };
        }
        if (savedUnit === 'JAM') {
            const val = Number(pm.duration_value) > 0 ? Number(pm.duration_value) : Number((totalMins / 60).toFixed(2));
            return { value: val, unit: 'JAM', totalMinutes: Math.round(val * 60) };
        }
        if (savedUnit === 'MINIT') {
            return { value: totalMins, unit: 'MINIT', totalMinutes: totalMins };
        }
        // Auto-infer jika kertas lama mempunyai minit besar (>= 1440 dan boleh bahagi 1440 -> HARI; >= 120 dan boleh bahagi 60 -> JAM)
        if (totalMins >= 1440 && totalMins % 1440 === 0) {
            return { value: totalMins / 1440, unit: 'HARI', totalMinutes: totalMins };
        }
        if (totalMins >= 180 && totalMins % 60 === 0) {
            return { value: totalMins / 60, unit: 'JAM', totalMinutes: totalMins };
        }
        return { value: totalMins, unit: 'MINIT', totalMinutes: totalMins };
    }

    // Format paparan tempoh menjawab secara kemas (cth: "45 MINIT", "2 JAM", "7 HARI", atau "1 Jam 30 Minit")
    function formatExamDurationLabel(examOrMins, opts = {}) {
        const upper = opts.uppercase !== false;
        let parsed = null;
        if (examOrMins && typeof examOrMins === 'object') {
            parsed = parseExamDurationFields(examOrMins, opts.defaultMinutes || 30);
        } else {
            const mins = Number(examOrMins) > 0 ? Number(examOrMins) : (opts.defaultMinutes || 30);
            parsed = parseExamDurationFields({ duration_minutes: mins }, opts.defaultMinutes || 30);
        }
        const uMapUpper = { MINIT: 'MINIT', JAM: 'JAM', HARI: 'HARI' };
        const uMapTitle = { MINIT: 'Minit', JAM: 'Jam', HARI: 'Hari' };
        const unitLbl = upper ? (uMapUpper[parsed.unit] || 'MINIT') : (uMapTitle[parsed.unit] || 'Minit');
        return `${parsed.value} ${unitLbl}`;
    }

    function extractTargetGroupIds(exam = {}) {
        if (!exam) return [];
        const pm = extractJpkMeta(exam);
        const set = new Set();
        if (exam.group_id) set.add(String(exam.group_id));
        if (Array.isArray(exam.target_group_ids)) {
            exam.target_group_ids.forEach((id) => { if (id) set.add(String(id)); });
        }
        if (Array.isArray(pm.target_group_ids)) {
            pm.target_group_ids.forEach((id) => { if (id) set.add(String(id)); });
        }
        return Array.from(set);
    }

    function extractTargetGroupLabels(exam = {}) {
        if (!exam) return [];
        const pm = extractJpkMeta(exam);
        if (Array.isArray(pm.target_group_labels) && pm.target_group_labels.length) {
            return pm.target_group_labels.filter(Boolean);
        }
        return [];
    }

    function isExamTargetedAtGroup(exam = {}, groupId) {
        if (!exam || !groupId) return false;
        const gStr = String(groupId);
        return extractTargetGroupIds(exam).includes(gStr);
    }

    // Semak status fungsi Anti-Curang (Default: FALSE / Untick supaya pelajar dibenarkan buat rujukan melainkan ditanda PP/PS)
    function isAntiCheatEnabled(exam = {}) {
        if (!exam) return false;
        if (typeof exam.anti_cheat === 'boolean') return exam.anti_cheat;
        if (typeof exam.anti_cheat_enabled === 'boolean') return exam.anti_cheat_enabled;
        const pm = extractJpkMeta(exam);
        return Boolean(pm.anti_cheat);
    }

    // Bina payload kemas kini exams (sub_modules + paper_meta) apabila PP/PS menanda atau nyah-tanda kotak Anti-Curang
    function buildUpdatedAntiCheatPayload(exam = {}, enabled = false) {
        const flag = Boolean(enabled);
        const cleanSub = String(exam.sub_modules || '').split(JPK_META_DELIM)[0].trim();
        const existingMeta = extractJpkMeta(exam);
        const isJpk = isJpkCoreAbilities(exam);
        const nextMeta = {
            ...existingMeta,
            anti_cheat: flag
        };
        if (!isJpk && existingMeta.force_ilkbs === undefined) {
            nextMeta.force_ilkbs = true;
        }
        return {
            sub_modules: encodeJpkSubModules(cleanSub, nextMeta),
            paper_meta: {
                ...(exam.paper_meta && typeof exam.paper_meta === 'object' ? exam.paper_meta : {}),
                ...nextMeta,
                anti_cheat: flag
            }
        };
    }

    // Semak status Auto-Marking AI semasa pelajar Hantar (Default: TRUE / Aktif melainkan dinyah-tanda oleh PS)
    function isAutoAiMarkingEnabled(exam = {}) {
        if (!exam) return true;
        if (typeof exam.auto_ai_marking === 'boolean') return exam.auto_ai_marking;
        const pm = extractJpkMeta(exam);
        if (typeof pm.auto_ai_marking === 'boolean') return pm.auto_ai_marking;
        return true;
    }

    // Bina payload kemas kini exams apabila PS menanda atau nyah-tanda kotak Auto-Semak AI
    function buildUpdatedAutoAiMarkingPayload(exam = {}, enabled = true) {
        const flag = Boolean(enabled);
        const cleanSub = String(exam.sub_modules || '').split(JPK_META_DELIM)[0].trim();
        const existingMeta = extractJpkMeta(exam);
        const isJpk = isJpkCoreAbilities(exam);
        const nextMeta = {
            ...existingMeta,
            auto_ai_marking: flag
        };
        if (!isJpk && existingMeta.force_ilkbs === undefined) {
            nextMeta.force_ilkbs = true;
        }
        return {
            sub_modules: encodeJpkSubModules(cleanSub, nextMeta),
            paper_meta: {
                ...(exam.paper_meta && typeof exam.paper_meta === 'object' ? exam.paper_meta : {}),
                ...nextMeta,
                auto_ai_marking: flag
            }
        };
    }

    // Kesan Mod Jadual Rubrik: 'WIM_03_RATIO' (Lalai Rasmi: Skala 0-3 x Nisbah 1-3) atau 'ILKBS_05' (Opsyen Skala 0-5 Tanpa Nisbah)
    function getRubricScaleMode(q = {}) {
        if (!q) return 'WIM_03_RATIO';
        if (q.rubric_mode === 'ILKBS_05') return 'ILKBS_05';
        if (q.rubric_mode === 'WIM_03_RATIO') return 'WIM_03_RATIO';
        const pairs = Array.isArray(q.matching_pairs) ? q.matching_pairs : [];
        if (pairs.length > 0) {
            if (pairs.some((p) => p && (p.mode === 'ILKBS_05' || String(p.right || '') === '5' || Number(p.max) === 5) && !p.ratio && !String(p.right || '').startsWith('R:'))) {
                return 'ILKBS_05';
            }
        }
        if (String(q.rubric || '').includes('[[MODE:ILKBS_05]]')) return 'ILKBS_05';
        return 'WIM_03_RATIO';
    }

    // Senarai 10 Kriteria Lalai Rasmi Dwibahasa WIM (Mengikut Dokumen Rasmi Skema Pemarkahan Penilaian OA ILKBS/JPK)
    function getDefaultWim10Items() {
        return [
            { item: 'Tugasan boleh disiapkan dalam tempoh tertentu.\nAssignments can be completed within a given period.', ratio: 3 },
            { item: 'Tafsiran elemen reka bentuk.\nInterpretation of design elements.', ratio: 3 },
            { item: 'Tafsiran prinsip reka bentuk.\nInterpretation of design principles.', ratio: 3 },
            { item: 'Ketepatan fakta dan maklumat yang diberikan.\nAccuracy of facts and information given.', ratio: 3 },
            { item: 'Format laporan.\nReport format.', ratio: 3 },
            { item: 'Kepadatan dan kekemasan laporan.\nCompleteness and neatness of report.', ratio: 3 },
            { item: 'Kesahihan dan keaslian tugasan.\nThe authenticity of the assignment.', ratio: 3 },
            { item: 'Terdapat lampiran gambar / rajah sokongan.\nThere is a picture / diagram attachment.', ratio: 3 },
            { item: 'Keupayaan untuk membentangkan / menerangkan dengan jelas.\nAbility to present / explain clearly.', ratio: 3 },
            { item: 'Soalan / permasalahan dapat dijawab dengan tepat.\nQuestions can be answered accurately.', ratio: 3 }
        ];
    }

    // Ekstrak senarai item rubrik beserta Nisbah/Pemberat (1..3) daripada objek soalan RUBRIK_SKALA
    function extractRubricScaleItems(q = {}) {
        const mode = getRubricScaleMode(q);
        const isWim = mode === 'WIM_03_RATIO';
        if (q && Array.isArray(q.matching_pairs) && q.matching_pairs.length > 0 && q.matching_pairs.some((p) => p && (p.item || p.left))) {
            return q.matching_pairs
                .map((p) => {
                    const txt = String(p.item || p.left || '').trim();
                    let ratio = 3;
                    const rawRight = String(p.ratio ?? p.right ?? '').trim();
                    if (/^R:[1-3]$/i.test(rawRight)) {
                        ratio = parseInt(rawRight.slice(2), 10);
                    } else if (/^[1-3]$/.test(rawRight)) {
                        ratio = parseInt(rawRight, 10);
                    }
                    ratio = Math.min(3, Math.max(1, ratio || 3));
                    return {
                        item: txt,
                        ratio: isWim ? ratio : 1,
                        max: isWim ? (3 * ratio) : (Number(p.max || p.right) || 5)
                    };
                })
                .filter((x) => x.item.length > 0);
        }

        const cleanRubric = String(q?.rubric || '').replace(/\[\[MODE:[A-Z0-9_]+\]\]/g, '').trim();
        const rawLines = cleanRubric
            .split(/\r?\n/)
            .map((l) => l.replace(/^\s*\d+[\.)]\s*/, '').trim())
            .filter(Boolean);
        if (rawLines.length > 0 && !q?.matching_pairs?.length) {
            return rawLines.map((line) => ({
                item: line,
                ratio: isWim ? 3 : 1,
                max: isWim ? 9 : 5
            }));
        }

        if (isWim) {
            return getDefaultWim10Items().map((x) => ({ item: x.item, ratio: x.ratio, max: 3 * x.ratio }));
        }
        return [
            { item: 'Report can be completed within a given period.', ratio: 1, max: 5 },
            { item: 'Written with suitable pen / clear formatting.', ratio: 1, max: 5 },
            { item: 'Neatness, organization, and clarity.', ratio: 1, max: 5 },
            { item: 'Accuracy of calculations, units, and technical analysis.', ratio: 1, max: 5 },
            { item: 'Summary & diagrams support explanation clearly.', ratio: 1, max: 5 }
        ];
    }

    // Kira jumlah markah pemberat & penukaran automatik kepada skala markah penuh soalan (cth: / 100 dengan 1 titik perpuluhan seperti 73.3)
    function computeRubricScaleSummary(q = {}, scoresArr = []) {
        const mode = getRubricScaleMode(q);
        const isWim = mode === 'WIM_03_RATIO';
        const maxScale = isWim ? 3 : 5;
        const items = extractRubricScaleItems(q);
        const targetMax = Number(q?.marks) || (isWim ? 100 : (items.length * 5 || 100));

        let rawEarned = 0;
        let rawMax = 0;
        let hasAnyScore = false;

        items.forEach((it, idx) => {
            const r = isWim ? (Number(it.ratio) || 3) : 1;
            rawMax += maxScale * r;
            const sc = scoresArr[idx];
            if (sc !== null && sc !== undefined && sc !== '' && !Number.isNaN(Number(sc))) {
                const clamped = Math.min(maxScale, Math.max(0, Math.round(Number(sc))));
                rawEarned += clamped * r;
                hasAnyScore = true;
            }
        });

        let scaledEarned = 0;
        if (hasAnyScore && rawMax > 0) {
            if (isWim) {
                scaledEarned = Number(((rawEarned / rawMax) * targetMax).toFixed(1));
            } else {
                scaledEarned = rawMax === targetMax ? rawEarned : Number(((rawEarned / rawMax) * targetMax).toFixed(1));
            }
        }

        return {
            mode,
            isWim,
            maxScale,
            items,
            rawEarned,
            rawMax,
            scaledEarned,
            targetMax,
            hasAnyScore
        };
    }

    // Baca skor skala (0..3 atau 0..5) per item yang tersimpan dalam ps_remark / ai_feedback / JSON
    function parseRubricScaleScores(ans = {}, numItems = 0, maxScaleOverride = null) {
        const clampTop = maxScaleOverride || 5;
        const scores = Array(Math.max(0, numItems)).fill(null);
        let note = '';
        let aiSummary = '';
        let fileList = [];

        if (ans && Array.isArray(ans._rubric_scores)) {
            for (let i = 0; i < numItems; i++) {
                const v = ans._rubric_scores[i];
                scores[i] = (v !== null && v !== undefined && v !== '' && !Number.isNaN(Number(v)))
                    ? Math.min(clampTop, Math.max(0, Math.round(Number(v))))
                    : null;
            }
        }

        const rawRem = String(ans?.ps_remark || '');
        const rawAi = String(ans?.ai_feedback || '');
        const tryParseMeta = (str) => {
            if (!str) return null;
            for (const tag of ['[[RUBRIK_WIM]]:', '[[RUBRIK_05]]:']) {
                const idx = str.indexOf(tag);
                if (idx !== -1) {
                    const humanTxt = str.slice(0, idx).trim();
                    try {
                        const obj = JSON.parse(str.slice(idx + tag.length).trim());
                        return { humanTxt, obj };
                    } catch (_) {}
                }
            }
            if (str.trim().startsWith('{') && str.includes('"scores"')) {
                try {
                    const obj = JSON.parse(str.trim());
                    return { humanTxt: obj.note || obj.summary || '', obj };
                } catch (_) {}
            }
            return null;
        };

        const pRem = tryParseMeta(rawRem);
        const pAi = tryParseMeta(rawAi);
        const chosen = pRem || pAi;
        if (chosen?.obj && Array.isArray(chosen.obj.scores)) {
            for (let i = 0; i < numItems; i++) {
                if (scores[i] === null && chosen.obj.scores[i] !== undefined && chosen.obj.scores[i] !== null) {
                    const n = Number(chosen.obj.scores[i]);
                    if (!Number.isNaN(n)) scores[i] = Math.min(clampTop, Math.max(0, Math.round(n)));
                }
            }
        }
        const stripTags = (s) => String(s || '').split('[[RUBRIK_WIM]]:')[0].split('[[RUBRIK_05]]:')[0].trim();
        note = pRem ? pRem.humanTxt : stripTags(rawRem);
        aiSummary = pAi ? pAi.humanTxt : stripTags(rawAi);

        const aTxt = String(ans?.answer_text || '').trim();
        let studentPlainNote = aTxt;
        if (aTxt.startsWith('{') && aTxt.includes('"_oa_rubric_submission"')) {
            try {
                const parsedAns = JSON.parse(aTxt);
                studentPlainNote = String(parsedAns.student_note || '');
                if (Array.isArray(parsedAns.files)) fileList = parsedAns.files;
            } catch (_) {}
        }

        return { scores, note, aiSummary, studentPlainNote, fileList };
    }

    function encodeRubricScaleRemark(humanNote, scoresArr = []) {
        const clean = String(humanNote || '').split('[[RUBRIK_WIM]]:')[0].split('[[RUBRIK_05]]:')[0].trim();
        const payload = JSON.stringify({ scores: scoresArr });
        return clean ? `${clean} [[RUBRIK_WIM]]:${payload}` : `[[RUBRIK_WIM]]:${payload}`;
    }

    function formatBilingualRubricItemHtml(rawItemText) {
        const lines = String(rawItemText || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
        if (lines.length >= 2) {
            return `<div>${esc(lines[0])}</div><div style="font-style:italic;color:#1e293b;font-size:11.5px;margin-top:1px;">${esc(lines.slice(1).join(' '))}</div>`;
        }
        return esc(rawItemText || '');
    }

    // Render Jadual Rasmi SKEMA PEMARKAHAN PENILAIAN (Mod Lalai: WIM Skala 0-3 x Nisbah 1-3 -> /100; Mod Opsyen: Skala 0-5)
    function renderOaRubricMatrixHtml(opts = {}) {
        injectPaperStyles();
        const q = opts.question || {};
        const ans = opts.answer || {};
        const interactivePs = Boolean(opts.interactivePs);
        const showMarks = opts.showMarks !== false;

        const mode = getRubricScaleMode(q);
        const isWim = mode === 'WIM_03_RATIO';
        const maxScale = isWim ? 3 : 5;
        const scaleNums = isWim ? [0, 1, 2, 3] : [0, 1, 2, 3, 4, 5];

        const items = extractRubricScaleItems(q);
        const parsed = parseRubricScaleScores(ans, items.length, maxScale);
        const scores = parsed.scores;
        const summary = computeRubricScaleSummary(q, scores);
        const ansId = ans?.id || q?.id || 'rubric_q';

        const displayScaled = summary.hasAnyScore
            ? summary.scaledEarned
            : (ans?.marks_awarded !== undefined && ans?.marks_awarded !== null && showMarks && (ans.graded_by_ps || ans.ai_suggested_marks !== null)
                ? Number(ans.marks_awarded)
                : null);

        if (isWim) {
            const legendHtml = `
                <div class="wim-rubric-legend">
                    <div class="wim-rubric-main-hdr">SKEMA PEMARKAHAN PENILAIAN / <em style="font-weight:700;">ASSESSMENT MARKING SCHEME</em> :</div>
                    <div style="font-weight:700;font-size:12px;margin:6px 0 4px;">Markah diberi / <em style="font-weight:400;">Mark given</em> :</div>
                    <table class="wim-legend-grid">
                        <tr>
                            <td class="wim-leg-num"><strong>3</strong> =</td>
                            <td>Boleh menggunakan/berfungsi/menghasilkan dan tiada ralat dan kelemahan.<br><em>Can use/function/produce and no errors and weaknesses.</em></td>
                        </tr>
                        <tr>
                            <td class="wim-leg-num"><strong>2</strong> =</td>
                            <td>Boleh menggunakan/bekerja/menghasilkan dan sedikit kesilapan dan kelemahan.<br><em>Can use/work/produce and few errors and weaknesses.</em></td>
                        </tr>
                        <tr>
                            <td class="wim-leg-num"><strong>1</strong> =</td>
                            <td>Boleh menggunakan/berfungsi/menghasilkan dan banyak kesilapan dan kelemahan.<br><em>Can use/function/produce and many errors and weaknesses.</em></td>
                        </tr>
                        <tr>
                            <td class="wim-leg-num"><strong>0</strong> =</td>
                            <td>Tidak boleh menggunakan/berfungsi/menghasilkan.<br><em>Cannot use/function/produce.</em></td>
                        </tr>
                    </table>
                </div>
            `;

            const rowsHtml = items.map((it, idx) => {
                const sc = showMarks ? scores[idx] : null;
                const ratio = Number(it.ratio) || 3;
                const obtainedRow = (sc !== null && sc !== undefined) ? (Number(sc) * ratio) : '';
                const scaleCells = scaleNums.map((val) => {
                    const isPicked = sc === val;
                    return `
                        <td class="oa-rubric-score-cell ${interactivePs ? 'is-clickable' : ''} ${isPicked ? 'is-picked' : ''}"
                            data-ans-id="${esc(ansId)}" data-item-idx="${idx}" data-score-val="${val}" data-ratio="${ratio}"
                            title="${interactivePs ? `Klik untuk tanda skor ${val} (× Nisbah ${ratio} = ${val * ratio} markah)` : ''}">
                            ${isPicked ? '<span class="oa-rubric-tick">✓</span>' : ''}
                        </td>
                    `;
                }).join('');

                return `
                    <tr class="oa-rubric-item-row" data-item-idx="${idx}" data-ratio="${ratio}">
                        <td style="text-align:center;font-weight:600;">${idx + 1}</td>
                        <td style="text-align:left;padding:6px 10px;line-height:1.36;">${formatBilingualRubricItemHtml(it.item)}</td>
                        ${scaleCells}
                        <td style="text-align:center;font-weight:700;font-size:12.5px;">${ratio}</td>
                        <td class="oa-rubric-obt-cell" data-item-idx="${idx}" style="text-align:center;font-weight:800;color:#dc2626;font-size:13px;">
                            ${obtainedRow}
                        </td>
                    </tr>
                `;
            }).join('');

            return `
                <div class="oa-rubric-matrix-wrap" data-ans-id="${esc(ansId)}" data-rubric-mode="WIM_03_RATIO" data-max-scale="3" data-raw-max="${summary.rawMax}" data-target-max="${summary.targetMax}">
                    ${legendHtml}
                    ${interactivePs ? `
                    <div class="no-print" style="margin:8px 0 10px;padding:8px 12px;background:#faf5ff;border:1.5px solid #d8b9ff;border-radius:8px;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;font-size:12px;">
                        <span style="color:#6b21a8;font-weight:700;">✍️ Penandaan Interaktif (PP / PS): Klik petak skor <strong>0 – 3</strong> untuk menanda atau membetulkan cadangan AI (automatik &times; Nisbah &rarr; /${summary.targetMax}).</span>
                        <div style="display:flex;gap:6px;flex-wrap:wrap;">
                            <button type="button" class="btn btn-sm btn-outline btn-oa-fill-max" data-ans-id="${esc(ansId)}" style="padding:2px 9px;font-size:11.5px;background:#fff;">☑️ Semua 3 (Penuh)</button>
                            <button type="button" class="btn btn-sm btn-outline btn-oa-clear-scores" data-ans-id="${esc(ansId)}" style="padding:2px 9px;font-size:11.5px;background:#fff;">↺ Kosongkan</button>
                        </div>
                    </div>
                    ` : ''}

                    <table class="oa-rubric-tbl">
                        <thead>
                            <tr>
                                <th rowspan="2" style="width:6%;">No.</th>
                                <th rowspan="2" style="width:48%;">Item dinilai<br><em style="font-weight:400;">Item assessed</em></th>
                                <th colspan="4" style="width:20%;">Markah diberi<br><em style="font-weight:400;">Marks given</em></th>
                                <th rowspan="2" style="width:11%;">Nisbah<br><em style="font-weight:400;">Ratio</em><br>(1-3)</th>
                                <th rowspan="2" style="width:15%;">Markah diperolehi<br><em style="font-weight:400;">Marks obtained</em></th>
                            </tr>
                            <tr>
                                <th style="width:5%;">0</th>
                                <th style="width:5%;">1</th>
                                <th style="width:5%;">2</th>
                                <th style="width:5%;">3</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${rowsHtml}
                            <tr class="oa-rubric-total-row">
                                <td colspan="7" style="text-align:right;font-weight:800;padding:8px 12px;letter-spacing:0.2px;">
                                    JUMLAH MARKAH / <em style="font-weight:700;">TOTAL MARK</em>
                                    <div style="font-size:10.5px;font-weight:600;color:#475569;">(Jumlah Diperolehi / Maksimum ${summary.rawMax} &times; ${summary.targetMax})</div>
                                </td>
                                <td style="text-align:center;padding:8px 6px;white-space:nowrap;">
                                    <div style="font-size:11.5px;font-weight:700;color:#334155;border-bottom:1px dashed #cbd5e1;padding-bottom:3px;margin-bottom:3px;">
                                        <span class="oa-rubric-raw-val" style="color:#dc2626;font-weight:800;">${summary.hasAnyScore && showMarks ? summary.rawEarned : ''}</span> / ${summary.rawMax}
                                    </div>
                                    <div style="font-weight:900;font-size:14px;">
                                        <span class="oa-rubric-total-val" style="color:#dc2626;">${displayScaled !== null && showMarks ? displayScaled : ''}</span> / ${summary.targetMax}
                                    </div>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            `;
        }

        // MOD OPSYEN KEDUA: ILKBS Skala 0-5 Tanpa Nisbah
        const rows05Html = items.map((it, idx) => {
            const sc = showMarks ? scores[idx] : null;
            const scaleCells = scaleNums.map((val) => {
                const isPicked = sc === val;
                return `
                    <td class="oa-rubric-score-cell ${interactivePs ? 'is-clickable' : ''} ${isPicked ? 'is-picked' : ''}"
                        data-ans-id="${esc(ansId)}" data-item-idx="${idx}" data-score-val="${val}" data-ratio="1"
                        title="${interactivePs ? `Klik untuk beri ${val} markah pada item #${idx + 1}` : ''}">
                        ${isPicked ? '<span class="oa-rubric-tick">✓</span>' : ''}
                    </td>
                `;
            }).join('');

            return `
                <tr class="oa-rubric-item-row" data-item-idx="${idx}" data-ratio="1">
                    <td style="text-align:center;font-weight:600;">${idx + 1}.</td>
                    <td style="text-align:left;padding:6px 10px;line-height:1.38;">${formatBilingualRubricItemHtml(it.item)}</td>
                    ${scaleCells}
                    <td class="oa-rubric-obt-cell" data-item-idx="${idx}" style="text-align:center;font-weight:800;color:#dc2626;font-size:13px;">
                        ${sc !== null && sc !== undefined ? sc : ''}
                    </td>
                </tr>
            `;
        }).join('');

        return `
            <div class="oa-rubric-matrix-wrap" data-ans-id="${esc(ansId)}" data-rubric-mode="ILKBS_05" data-max-scale="5" data-raw-max="${summary.rawMax}" data-target-max="${summary.targetMax}">
                ${interactivePs ? `
                <div class="no-print" style="margin:6px 0 10px;padding:8px 12px;background:#faf5ff;border:1.5px solid #d8b9ff;border-radius:8px;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;font-size:12px;">
                    <span style="color:#6b21a8;font-weight:700;">✍️ Petak Skala Interaktif (PS): Klik mana-mana petak angka <strong>0 – 5</strong> di bawah untuk memberi atau membetulkan markah AI.</span>
                    <div style="display:flex;gap:6px;flex-wrap:wrap;">
                        <button type="button" class="btn btn-sm btn-outline btn-oa-fill-max" data-ans-id="${esc(ansId)}" style="padding:2px 9px;font-size:11.5px;background:#fff;">☑️ Semua 5 (Penuh)</button>
                        <button type="button" class="btn btn-sm btn-outline btn-oa-clear-scores" data-ans-id="${esc(ansId)}" style="padding:2px 9px;font-size:11.5px;background:#fff;">↺ Kosongkan</button>
                    </div>
                </div>
                ` : ''}

                <table class="oa-rubric-tbl">
                    <thead>
                        <tr>
                            <th rowspan="2" style="width:7%;">No.</th>
                            <th rowspan="2" style="width:53%;">Item assessed</th>
                            <th colspan="6" style="width:27%;">Marks given</th>
                            <th rowspan="2" style="width:13%;">Marks<br>obtained</th>
                        </tr>
                        <tr>
                            <th style="width:4.5%;">0</th>
                            <th style="width:4.5%;">1</th>
                            <th style="width:4.5%;">2</th>
                            <th style="width:4.5%;">3</th>
                            <th style="width:4.5%;">4</th>
                            <th style="width:4.5%;">5</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${rows05Html}
                        <tr class="oa-rubric-total-row">
                            <td></td>
                            <td style="font-weight:800;padding:10px 10px;letter-spacing:0.2px;">TOTAL MARKS</td>
                            <td></td><td></td><td></td><td></td><td></td><td></td>
                            <td style="text-align:center;font-weight:900;font-size:13.5px;padding:10px 6px;white-space:nowrap;">
                                <span class="oa-rubric-total-val" style="color:#dc2626;">${displayScaled !== null && showMarks ? displayScaled : ''}</span>/${summary.targetMax}
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        `;
    }

    function parseGoogleDriveUrl(rawInput) {
        const raw = String(rawInput || '').trim();
        if (!raw) return { isValidUrl: false, isGoogleDrive: false, kind: 'EMPTY', openUrl: '', embedUrl: '', label: '' };
        const urlMatch = raw.match(/https?:\/\/[^\s"'<>]+/i);
        const cleanUrl = urlMatch ? urlMatch[0] : (/^(drive|docs)\.google\.com/i.test(raw) ? 'https://' + raw : '');
        if (!cleanUrl) return { isValidUrl: false, isGoogleDrive: false, kind: 'INVALID', openUrl: raw, embedUrl: '', label: 'Pautan Tidak Sah' };

        let m = cleanUrl.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i)
             || cleanUrl.match(/drive\.google\.com\/open\?[^#]*id=([a-zA-Z0-9_-]+)/i)
             || cleanUrl.match(/drive\.google\.com\/uc\?[^#]*id=([a-zA-Z0-9_-]+)/i);
        if (m) {
            return {
                isValidUrl: true, isGoogleDrive: true, kind: 'FILE', id: m[1],
                openUrl: cleanUrl,
                embedUrl: `https://drive.google.com/file/d/${m[1]}/preview`,
                label: 'Fail Google Drive (PDF / Dokumen / Media)'
            };
        }

        m = cleanUrl.match(/docs\.google\.com\/(document|presentation|spreadsheets)\/d\/([a-zA-Z0-9_-]+)/i);
        if (m) {
            const docType = m[1].toLowerCase();
            const id = m[2];
            const lblMap = { document: 'Google Docs', presentation: 'Google Slides', spreadsheets: 'Google Sheets' };
            return {
                isValidUrl: true, isGoogleDrive: true, kind: docType.toUpperCase(), id,
                openUrl: cleanUrl,
                embedUrl: `https://docs.google.com/${docType}/d/${id}/preview`,
                label: lblMap[docType] || 'Dokumen Google'
            };
        }

        m = cleanUrl.match(/drive\.google\.com\/(?:drive\/(?:u\/\d+\/)?)?folders\/([a-zA-Z0-9_-]+)/i);
        if (m) {
            return {
                isValidUrl: true, isGoogleDrive: true, kind: 'FOLDER', id: m[1],
                openUrl: cleanUrl,
                embedUrl: `https://drive.google.com/embeddedfolderview?id=${m[1]}#list`,
                label: 'Folder Google Drive'
            };
        }

        return {
            isValidUrl: true,
            isGoogleDrive: /google\.com/i.test(cleanUrl),
            kind: 'WEB',
            id: '',
            openUrl: cleanUrl,
            embedUrl: cleanUrl,
            label: 'Pautan Laporan Luar'
        };
    }

    function extractKerjaReportFromAnswers(ansRowsOrMap) {
        let list = [];
        if (Array.isArray(ansRowsOrMap)) list = ansRowsOrMap;
        else if (ansRowsOrMap && typeof ansRowsOrMap === 'object') list = Object.values(ansRowsOrMap);

        let gdriveUrl = '';
        let studentNote = '';
        let traineeAck = false;
        let ackAt = '';

        for (const item of list) {
            if (!item) continue;
            const fUrl = String(item.answer_file_url || item.uploadedUrl || item.gdriveUrl || '').trim();
            const aTxt = String(item.answer_text || '').trim();
            if (aTxt.startsWith('{') && aTxt.includes('_kerja_report')) {
                try {
                    const obj = JSON.parse(aTxt);
                    if (obj.gdrive_url && !gdriveUrl) gdriveUrl = String(obj.gdrive_url).trim();
                    if (obj.student_note && !studentNote) studentNote = String(obj.student_note).trim();
                    if (obj.trainee_ack) traineeAck = true;
                    if (obj.ack_at && !ackAt) ackAt = obj.ack_at;
                } catch (_) {}
            } else if (!gdriveUrl && /^https?:\/\//i.test(aTxt)) {
                gdriveUrl = aTxt;
            }
            if (!gdriveUrl && /^https?:\/\//i.test(fUrl)) {
                gdriveUrl = fUrl;
            }
        }

        return {
            gdriveUrl,
            studentNote,
            traineeAck,
            ackAt,
            parsedDrive: parseGoogleDriveUrl(gdriveUrl)
        };
    }

    function deriveDefaultChecklistGroup(exam = {}) {
        const pm = extractJpkMeta(exam);
        if (pm.checklist_group && String(pm.checklist_group).trim()) return String(pm.checklist_group).trim();
        const stmt = String(pm.ability_statement || '');
        const m = stmt.match(/(\d{1,2})\.(\d{1,2})/);
        if (m) return `Kebolehan ${parseInt(m[1], 10)}.${parseInt(m[2], 10)}`;
        return 'Kebolehan 1.1';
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

        const nonJpkTypes = [
            'UJIAN TEORI', 'UJIAN TEORI 1', 'UJIAN TEORI 2',
            'KUIZ', 'KUIZ 1', 'KUIZ 2',
            'OTHER ASSESSMENT (OA)', 'PEPERIKSAAN AKHIR', 'PEPERIKSAAN AKHIR TEORI'
        ];
        if (nonJpkTypes.includes(aType) || nonJpkTypes.includes(titleUp)) {
            return null;
        }

        if (
            coverTpl === 'JPK_CA_KERJA' ||
            coverTpl.startsWith('TPL-D-KERJA') ||
            meta.jpk_type === 'KERJA' ||
            aType === 'KERTAS KERJA (CORE ABILITIES)' ||
            titleUp === 'KERTAS KERJA (CORE ABILITIES)'
        ) {
            return 'KERJA';
        }

        if (
            coverTpl === 'JPK_CA_TUGASAN' ||
            coverTpl.startsWith('TPL-D-TUGASAN') ||
            meta.jpk_type === 'TUGASAN' ||
            aType === 'KERTAS TUGASAN (CORE ABILITIES)' ||
            titleUp === 'KERTAS TUGASAN (CORE ABILITIES)'
        ) {
            return 'TUGASAN';
        }

        const isCoreAbilitiesSubj = sCode.startsWith('NCS') || pCode.startsWith('Z-009') || Boolean(meta.program_noss || meta.ca_title);
        if (isCoreAbilitiesSubj) {
            if (aType === 'KERTAS KERJA' || aType === 'KERJA' || /\/K\s*\(/i.test(pCode)) {
                return 'KERJA';
            }
            if (aType === 'TUGASAN' || /\/T\s*\(/i.test(pCode) || Boolean(meta.program_noss || meta.ca_title)) {
                return 'TUGASAN';
            }
        }

        return null;
    }

    function isJpkCoreAbilities(exam) {
        return Boolean(getJpkPaperType(exam));
    }

    function shouldSkipJpkAutoSection(q, exam) {
        if (!q || (q.question_type || 'MCQ') !== 'ARAHAN') return false;
        if (!isJpkCoreAbilities(exam)) return false;
        const txt = String(q.question_text || '').trim();
        return /^BAHAGIAN\s+[A-Z]\s*:/i.test(txt);
    }

    function hasBackCover(exam) {
        const jpkType = getJpkPaperType(exam);
        if (jpkType === 'TUGASAN') return false;
        if (jpkType === 'KERJA') return true;
        return true;
    }

    function renderJpkLogoImgHtml() {
        return `<img src="${JPK_LOGO_URL}" alt="Logo JPK" class="jpk-logo-img" onerror="this.onerror=null;this.src='${JPK_LOGO_DATA_URI}';">`;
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
        if (document.getElementById('sas-ilkbs-paper-styles-v30')) return;
        ['sas-ilkbs-paper-styles', 'sas-ilkbs-paper-styles-v15', 'sas-ilkbs-paper-styles-v16', 'sas-ilkbs-paper-styles-v17', 'sas-ilkbs-paper-styles-v18', 'sas-ilkbs-paper-styles-v19', 'sas-ilkbs-paper-styles-v20', 'sas-ilkbs-paper-styles-v21', 'sas-ilkbs-paper-styles-v22', 'sas-ilkbs-paper-styles-v23', 'sas-ilkbs-paper-styles-v24', 'sas-ilkbs-paper-styles-v30', 'sas-ilkbs-paper-styles-v26'].forEach((id) => document.getElementById(id)?.remove());
        const st = document.createElement('style');
        st.id = 'sas-ilkbs-paper-styles-v30';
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
            .ilkbs-a4-sheet:has(.jpk-hdr-table),
            .ilkbs-a4-sheet:has(.jpk-top-running-hdr) {
                padding: 42px 58px 36px 58px;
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
            /* Gaya Standard Rasmi JPK (Sebiji Dokumen Standard JPK) */
            .jpk-en { font-style: italic; font-weight: 400; }
            .jpk-top-running-hdr {
                width: 100%;
                margin: 0 0 14px 0;
                border-collapse: collapse;
                font-size: 12px;
                color: #000;
            }
            .jpk-top-running-hdr td {
                border: 1px solid #000;
                padding: 5px 10px;
                vertical-align: middle;
            }
            .jpk-hdr-table {
                width: 100%;
                border-collapse: collapse;
                margin-bottom: 18px;
                font-size: 12.5px;
                color: #000;
            }
            .jpk-hdr-table td, .jpk-hdr-table th {
                border: 1px solid #000;
                padding: 8px 11px;
                vertical-align: middle;
            }
            .jpk-top-banner { padding: 16px 14px !important; }
            .jpk-banner-flex { display: flex; align-items: center; }
            .jpk-logo-col { width: 31.6%; display: flex; justify-content: center; align-items: center; flex-shrink: 0; }
            .jpk-logo-img { width: 155px; max-width: 92%; height: auto; object-fit: contain; display: block; }
            .jpk-agency-text { width: 68.4%; text-align: left; padding-left: 8px; }
            .jpk-agency-lines { font-size: 12px; font-weight: 700; line-height: 1.32; color: #000; }
            .jpk-doc-title { font-size: 20px; font-weight: 800; margin-top: 14px; letter-spacing: 0.2px; line-height: 1.15; color: #000; }
            .jpk-doc-subtitle { font-size: 13px; font-weight: 400; margin-top: 2px; color: #000; }
            .jpk-lbl-col { width: 31.6%; line-height: 1.35; }
            .jpk-val-col { font-weight: 700; line-height: 1.42; }
            .jpk-intro-block { margin-top: 18px; font-size: 13px; color: #000; }
            .jpk-field-line { margin-bottom: 24px; }
            .jpk-field-block { margin-bottom: 22px; }
            .jpk-purpose-text { margin-top: 6px; line-height: 1.55; text-align: justify; white-space: pre-line; }
            .jpk-instr-text { margin-top: 5px; line-height: 1.55; text-align: left; white-space: pre-line; }

            /* Gaya Khas Kertas Kerja JPK (Muka Surat 2 & Senarai Semak Muka Surat 3) */
            .jpk-kerja-sec-title { font-weight: 700; font-size: 12.5px; margin: 18px 0 6px; color: #000; }
            .jpk-kerja-tbl { width: 100%; border-collapse: collapse; border: 1px solid #000; font-size: 12px; color: #000; margin-top: 8px; }
            .jpk-kerja-tbl th, .jpk-kerja-tbl td { border: 1px solid #000; padding: 8px 10px; vertical-align: middle; }
            .jpk-chk-hdr-tbl { width: 100%; border-collapse: collapse; border: 1px solid #000; font-size: 12px; color: #000; text-align: center; margin-top: 12px; }
            .jpk-chk-hdr-tbl td { border: 1px solid #000; padding: 7px 6px; vertical-align: middle; line-height: 1.3; }
            .jpk-chk-group-lbl { margin: 14px 0 8px 8%; font-size: 12.5px; color: #000; text-decoration: underline; font-weight: 400; }
            .jpk-chk-row { display: flex; align-items: center; padding: 7px 0; font-size: 12.5px; color: #000; border-radius: 4px; }
            .jpk-chk-row.chk-missing-err { background: #fff5f5; outline: 1.8px dashed #cf222e; }
            .jpk-chk-box {
                width: 52px; height: 28px; border: 1.2px solid #000; background: #fff;
                display: inline-flex; align-items: center; justify-content: center;
                font-size: 18px; font-weight: 900; line-height: 1; user-select: none;
            }
            .jpk-chk-box.interactive { cursor: pointer; transition: background-color 0.12s, border-color 0.12s, transform 0.08s; }
            .jpk-chk-box.interactive:hover { background: #eff6ff; border-color: #1d4ed8; }
            .jpk-chk-box.checked-patuh { color: #15803d; }
            .jpk-chk-box.checked-tidak { color: #dc2626; }
            .jpk-chk-rem-line {
                width: 100%; border-bottom: 1.2px solid #000; min-height: 24px;
                display: flex; align-items: flex-end; padding: 0 3px 1px; font-size: 11.5px; color: #1e3a8a; font-weight: 600;
            }
            .jpk-chk-rem-inp {
                width: 100%; border: none; border-bottom: 1.2px solid #000; background: rgba(239, 246, 255, 0.5);
                font-family: inherit; font-size: 11.5px; font-weight: 600; color: #1e3a8a;
                padding: 3px 4px 2px; outline: none;
            }
            .jpk-chk-rem-inp:focus { background: #dbeafe; border-bottom: 2px solid #1d4ed8; }
            @media print { .jpk-chk-rem-inp { background: transparent !important; } }

            /* Gaya Imej Sebaris (Inline Icons), Kotak Pernyataan & Format Teks Soalan */
            .sas-stmt-box {
                border: 1.8px solid #000000;
                padding: 9px 14px;
                margin: 4px 0 10px;
                background: #ffffff;
                color: #000000;
                line-height: 1.5;
                white-space: pre-line;
            }
            .sas-inline-img {
                display: inline-block;
                vertical-align: middle;
                max-width: 100%;
                width: auto;
                object-fit: contain;
                margin: 2px 4px;
                border-radius: 2px;
            }
            .sas-inline-img.sas-img-bordered {
                border: 1.2px solid #94a3b8;
                padding: 3px;
                background: #ffffff;
            }
            .sas-inline-img.sas-block-img {
                display: block;
                margin: 8px auto;
            }
            .sas-inline-img.sas-block-img.sas-align-left {
                margin-left: 0;
                margin-right: auto;
            }
            .sas-inline-img.sas-block-img.sas-align-center {
                margin-left: auto;
                margin-right: auto;
            }
            .sas-inline-img.sas-block-img.sas-align-right {
                margin-left: auto;
                margin-right: 0;
            }

            /* Input Jawapan Pelajar Tepat Di Atas Garisan Tempat Kosong */
            .sas-inline-blank-inp {
                display: inline-block;
                vertical-align: baseline;
                max-width: 100%;
                box-sizing: border-box;
                padding: 1px 6px 1px;
                margin: 0 3px 2px;
                border: none;
                border-bottom: 1.6px solid #000000;
                border-radius: 3px 3px 0 0;
                background: rgba(239, 246, 255, 0.65);
                font-family: inherit;
                font-size: 13.5px;
                font-weight: 700;
                color: #1e3a8a;
                text-align: center;
                outline: none;
                transition: border-color 0.15s, background-color 0.15s, box-shadow 0.15s;
            }
            .sas-inline-blank-inp:focus {
                border-bottom: 2.2px solid #1d4ed8;
                background: #dbeafe;
                box-shadow: 0 2px 0 rgba(29, 78, 216, 0.15);
            }
            .sas-inline-blank-inp.blank-missing {
                border-bottom: 2.2px solid #cf222e !important;
                background: #ffebe9 !important;
            }

            /* Petunjuk & Jadual Skema Pemarkahan Rasmi WIM (Skala 0-3 x Nisbah 1-3 & Skala 0-5) */
            .wim-rubric-legend {
                margin: 8px 0 10px;
                font-size: 11.8px;
                color: #000;
                line-height: 1.38;
            }
            .wim-rubric-main-hdr {
                font-size: 13px;
                font-weight: 800;
                text-decoration: underline;
                letter-spacing: 0.15px;
                color: #000;
            }
            .wim-legend-grid {
                width: 100%;
                border-collapse: collapse;
                border: none !important;
                font-size: 11.5px;
                color: #000;
            }
            .wim-legend-grid td {
                border: none !important;
                padding: 2px 4px;
                vertical-align: top;
            }
            .wim-legend-grid td.wim-leg-num {
                width: 34px;
                white-space: nowrap;
                text-align: right;
                padding-right: 8px;
            }
            .oa-rubric-tbl {
                width: 100%;
                border-collapse: collapse;
                border: 1.4px solid #000;
                font-size: 12.2px;
                color: #000;
                margin-top: 6px;
                background: #fff;
            }
            .oa-rubric-tbl th, .oa-rubric-tbl td {
                border: 1.1px solid #000 !important;
                padding: 5px 6px;
                vertical-align: middle;
            }
            .oa-rubric-tbl thead th {
                font-weight: 800;
                text-align: center;
                background: #ffffff;
                color: #000;
                line-height: 1.25;
            }
            .oa-rubric-score-cell {
                text-align: center;
                width: 4.5%;
                height: 26px;
                position: relative;
                user-select: none;
            }
            .oa-rubric-score-cell.is-clickable {
                cursor: pointer;
                transition: background-color 0.12s;
            }
            .oa-rubric-score-cell.is-clickable:hover {
                background: #eff6ff !important;
            }
            .oa-rubric-score-cell.is-picked {
                background: #fff5f5;
            }
            .oa-rubric-tick {
                color: #dc2626;
                font-weight: 900;
                font-size: 15px;
                line-height: 1;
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
                    padding: 14mm 18mm 14mm 18mm !important;
                }
                .ilkbs-a4-sheet:last-child { page-break-after: auto; }
                .sas-inline-blank-inp {
                    background: transparent !important;
                    border-bottom: 1.2px solid #000 !important;
                }
            }
            @media (max-width: 640px) {
                .ilkbs-a4-sheet,
                .ilkbs-a4-sheet:has(.jpk-hdr-table),
                .ilkbs-a4-sheet:has(.jpk-top-running-hdr) { padding: 18px 14px 20px 14px; min-height: auto; }
                .ilkbs-tbl, .jpk-hdr-table { font-size: 11px; }
                .ilkbs-tbl td, .jpk-hdr-table td { padding: 5px 6px; }
                .sas-inline-blank-inp { font-size: 13px; }
            }
        `;
        document.head.appendChild(st);
    }

    function renderJpkPageGrid(pageNo, totalPages, capOf = false, blankPage = false, boldTotal = false) {
        return `
            <div style="display:grid;grid-template-columns:1fr auto 22px;gap:2px 4px;font-size:11.5px;line-height:1.35;color:#000;">
                <span><strong>Muka Surat /</strong> <em class="jpk-en">Page</em></span><span>:</span><span style="text-align:right;">${blankPage ? '' : esc(pageNo)}</span>
                <span><strong>Drpd /</strong> <em class="jpk-en">${capOf ? 'Of' : 'of'}</em></span><span>:</span><span style="text-align:right;${boldTotal ? 'font-weight:700;' : ''}">${esc(totalPages)}</span>
            </div>
        `;
    }

    function renderJpkTopRunningBar(paperCode, pageNo, totalPages, blankPageOnCover = false) {
        return `
            <table class="jpk-top-running-hdr">
                <tr>
                    <td style="width:28%;"><strong>NO. KOD /</strong> <em class="jpk-en">CODE NO.</em></td>
                    <td style="width:44%;text-align:left;font-weight:700;">${esc(paperCode || '-')}</td>
                    <td style="width:28%;">${renderJpkPageGrid(pageNo, totalPages, false, blankPageOnCover, false)}</td>
                </tr>
            </table>
        `;
    }

    function renderRunningHeader(paperCode, pageNo, totalPages, showShieldLogo, exam = null) {
        if (exam && isJpkCoreAbilities(exam)) {
            return renderJpkTopRunningBar(paperCode, pageNo, totalPages);
        }
        const umumType = getIlkbsUmumSubtype(exam);
        const isOa = umumType === 'OA';
        const codeLbl = isOa ? 'Kod Kertas' : 'Code';
        const pageLbl = isOa ? 'Muka Surat' : 'Page';
        const showDualLogos = pageNo === 1;

        return `
            <div style="display:flex;align-items:center;gap:12px;margin-bottom:18px;">
                ${showDualLogos
                    ? `<div style="display:flex;align-items:center;gap:5px;flex-shrink:0;">
                           <img src="${KBS_LOGO_URL}" style="height:26px;width:26px;object-fit:contain;" onerror="this.style.display='none'">
                           <img src="${ILKBS_LOGO_URL}" style="height:26px;width:26px;object-fit:contain;" onerror="this.style.display='none'">
                       </div>`
                    : (showShieldLogo
                        ? `<img src="${ILKBS_LOGO_URL}" style="height:28px;width:28px;object-fit:contain;flex-shrink:0;" onerror="this.style.display='none'">`
                        : `<div style="width:28px;height:28px;flex-shrink:0;"></div>`)
                }
                <table style="flex:1;border-collapse:collapse;border:1px solid #777;font-size:11px;color:#555;">
                    <tr>
                        <td style="border:1px solid #777;padding:3px 8px;text-align:center;width:16%;">${codeLbl}</td>
                        <td style="border:1px solid #777;padding:3px 10px;text-align:center;font-weight:700;color:#444;">${esc(paperCode || '-')}</td>
                        <td style="border:1px solid #777;padding:3px 8px;text-align:center;width:25%;">${pageLbl} : <strong style="color:#222;">${pageNo} of ${totalPages}</strong></td>
                    </tr>
                </table>
            </div>
        `;
    }

    // Blok ARAHAN & SOALAN pada bahagian atas Muka Surat 2 (mengikut format standard JPK)
    function renderJpkPage2IntroHtml(exam = {}) {
        if (!isJpkCoreAbilities(exam)) return '';
        const jpkType = getJpkPaperType(exam) || 'TUGASAN';
        const isKerja = jpkType === 'KERJA';
        const pm = extractJpkMeta(exam);
        const instructionTxt = pm.instruction || (isKerja
            ? 'Pelatih dikehendaki melaksanakan langkah kerja yang ditetapkan dengan mematuhi aspek keselamatan, kualiti kerja, serta etika komunikasi di tempat kerja.'
            : 'Pelatih hendaklah menjawab semua soalan dan dibenarkan merujuk Kertas Penerangan yang berkaitan.');
        const qHeading = isKerja
            ? '<strong>LANGKAH KERJA / SOALAN /</strong> <em class="jpk-en">WORK STEPS / QUESTION</em> <strong>:</strong>'
            : '<strong>SOALAN /</strong> <em class="jpk-en">QUESTION</em> <strong>:</strong>';

        return `
            <div class="jpk-page2-intro" style="margin:4px 0 16px;padding:0 10px;font-size:13px;color:#000;line-height:1.5;">
                <div style="margin-bottom:18px;">
                    <div><strong>ARAHAN /</strong> <em class="jpk-en">INSTRUCTION</em> <strong>:</strong></div>
                    <div class="jpk-instr-text">${esc(instructionTxt)}</div>
                </div>
                <div>${qHeading}</div>
            </div>
        `;
    }

    function renderFooter(versionText = 'Versi 3.1 (2026)', exam = null) {
        if (exam && isJpkCoreAbilities(exam)) {
            return `<div style="margin-top:auto;padding-top:12px;"></div>`;
        }
        return `
            <div class="ilkbs-sheet-footer">
                <span>Cawangan Teknikal &amp; Kualiti Latihan</span>
                <span>${esc(versionText)}</span>
            </div>
        `;
    }

    function formatCaStatementsHtml(rawText) {
        const lines = String(rawText || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
        if (!lines.length) return '-';
        let firstCodeBold = true;
        return lines.map((line, idx) => {
            const isCodeLine = /^\d{2}\.\d{2}\b/.test(line);
            if (isCodeLine && idx > 0) firstCodeBold = false;
            const weightStyle = firstCodeBold ? 'font-weight:700;' : 'font-weight:400;';
            if (isCodeLine) {
                const m = line.match(/^(\d{2}\.\d{2})\s+(.*)$/);
                if (m) {
                    return `<div style="display:flex;gap:8px;margin-bottom:4px;${weightStyle}"><span style="min-width:34px;">${esc(m[1])}</span><span style="flex:1;">${esc(m[2])}</span></div>`;
                }
            }
            // Baris sambungan atau kurungan (cth: "(INGGERIS / BAHASA KEBANGSAAN dll)" atau "MENGIKUT KESESUAIAN") diinden tepat di bawah teks penyataan
            return `<div style="padding-left:42px;margin-bottom:4px;${weightStyle}">${esc(line)}</div>`;
        }).join('');
    }

    function formatJpkPurposeHtml(rawPurpose, isKerja) {
        const txt = String(rawPurpose || '').trim();
        if (!isKerja) {
            return esc(txt).replace(/^(Kertas Tugasan ini bertujuan[^.]*?pelatih mengenai)/i, '<strong>$1</strong>');
        }
        const lines = txt.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
        return lines.map((line) => {
            if (/^Pelatih berketerampilan untuk/i.test(line)) {
                const formatted = esc(line).replace(/^(Pelatih berketerampilan untuk)/i, '<strong>$1</strong>');
                return `<div style="padding-left:6px;margin-bottom:6px;">${formatted}</div>`;
            }
            const numMatch = line.match(/^(\d+\.|[a-z]\)|[•\-])\s+(.*)$/i);
            if (numMatch) {
                return `<div style="padding-left:44px;margin-bottom:5px;display:flex;gap:6px;"><span style="min-width:18px;">${esc(numMatch[1])}</span><span style="flex:1;">${esc(numMatch[2])}</span></div>`;
            }
            return `<div style="margin-bottom:5px;">${esc(line)}</div>`;
        }).join('');
    }

    function renderJpkFrontCoverHtml(opts = {}) {
        const exam = opts.exam || {};
        const student = opts.student || {};
        const sub = opts.submission || null;
        const totalPages = opts.totalPages || 3;
        const jpkType = getJpkPaperType(exam) || 'TUGASAN';
        const isKerja = jpkType === 'KERJA';
        const pm = extractJpkMeta(exam);
        const up = (v) => String(v ?? '').trim().toUpperCase();

        const defaultCode = isKerja ? 'Z-009-1:2015-M01/K(1/3)' : 'Z-009-1:2015-M01/T(1/3)';
        const paperCode = up(exam.paper_code || defaultCode);

        const rawTitle = up(pm.custom_title || exam.title || '');
        const cleanTitle = (rawTitle && !['KERTAS TUGASAN (CORE ABILITIES)', 'KERTAS KERJA (CORE ABILITIES)', 'TUGASAN', 'KERTAS KERJA'].includes(rawTitle))
            ? rawTitle
            : (isKerja ? 'GUNA BAHASA BERSESUAIAN DI TEMPAT KERJA' : 'BAHASA DI TEMPAT KERJA');

        const progNoss = up(pm.program_noss || 'Z-009-1: 2015 KEBOLEHAN TERAS');
        const tahapVal = up(pm.tahap || (exam.level === '2' ? 'DUA (2)' : (exam.level === '3' ? 'TIGA (3)' : (exam.level === '4' ? 'EMPAT (4)' : 'SATU (1)'))));
        const caTitle = up(pm.ca_title || exam.module_title || 'CA01 ASAS KOMUNIKASI PEKERJAAN');
        const abilityHtml = formatCaStatementsHtml(pm.ability_statement || '');

        const rawPurpose = pm.purpose || (isKerja
            ? 'Pelatih berketerampilan untuk:-\n1. Terapkan bahasa kerja sewajarnya.\n2. Kenalpasti perkataan atau jargon yang berkenaan.\n3. Kenalpasti tanggungjawab pekerjaan.\n4. Kenalpasti prosedur kerja.'
            : 'Kertas Tugasan ini bertujuan untuk memantapkan pengetahuan dan pemahaman pelatih mengenai penggunaan bahasa yang bersesuaian ditempat kerja.');
        const purposeHtml = formatJpkPurposeHtml(rawPurpose, isKerja);

        const purposeHeadingHtml = isKerja
            ? `<div><strong>TUJUAN PEMBELAJARAN</strong> / INSTRUCTIONAL AIMS</div>`
            : `<div><strong>TUJUAN /</strong> <em class="jpk-en">PURPOSE</em> :</div>`;

        const sheetBannerBm = isKerja ? 'KERTAS KERJA' : 'KERTAS TUGASAN';
        const sheetBannerEn = isKerja ? 'WORKSHEET' : 'ASSIGNMENT SHEET';

        const hasStudent = Boolean(student.full_name || sub?.student_name);
        const candidateName = up(student.full_name || sub?.student_name || '');
        const candidateIc = (student.ic_number || sub?.student_ic)
            ? formatMyKad(student.ic_number || sub?.student_ic)
            : '-';
        const dateStr = formatDateMY(sub?.submitted_at || opts.assessmentDate || new Date());

        const isGraded = Boolean(sub && sub.percentage !== undefined && sub.percentage !== null && opts.showMarks);
        const pct = isGraded ? Number(sub.percentage) : null;
        const passed = isGraded ? Boolean(sub.is_passed) : null;

        // Kertas Kerja mempunyai bar NO. KOD di atas kotak Muka Depan; Kertas Tugasan bermula terus dengan kotak utama
        return `
            ${isKerja ? renderJpkTopRunningBar(paperCode, 1, totalPages, true) : ''}
            <table class="jpk-hdr-table">
                <tr>
                    <td colspan="3" class="jpk-top-banner">
                        <div class="jpk-banner-flex">
                            <div class="jpk-logo-col">
                                ${renderJpkLogoImgHtml()}
                            </div>
                            <div class="jpk-agency-text">
                                <div class="jpk-agency-lines">
                                    JABATAN PEMBANGUNAN KEMAHIRAN<br>
                                    KEMENTERIAN SUMBER MANUSIA<br>
                                    ARAS 7 &amp; 8 BLOK D4, KOMPLEK D<br>
                                    PUSAT PENTADBIRAN KERAJAAN PERSEKUTUAN<br>
                                    62530 PUTRAJAYA
                                </div>
                                <div class="jpk-doc-title">${sheetBannerBm}</div>
                                <div class="jpk-doc-subtitle">(<em class="jpk-en">${sheetBannerEn}</em>)</div>
                            </div>
                        </div>
                    </td>
                </tr>
                <tr>
                    <td class="jpk-lbl-col"><strong>KOD DAN NAMA<br>PROGRAM /</strong><br><em class="jpk-en">PROGRAM’S CODE AND<br>NAME</em></td>
                    <td colspan="2" class="jpk-val-col">${esc(progNoss)}</td>
                </tr>
                <tr>
                    <td class="jpk-lbl-col"><strong>TAHAP /</strong> <em class="jpk-en">LEVEL</em></td>
                    <td colspan="2" class="jpk-val-col">${esc(tahapVal)}</td>
                </tr>
                <tr>
                    <td class="jpk-lbl-col"><strong>NO. DAN TAJUK<br>KEBOLEHAN TERAS /</strong><br><em class="jpk-en">CORE ABILITY NO. AND<br>TITLE</em></td>
                    <td colspan="2" class="jpk-val-col">${esc(caTitle)}</td>
                </tr>
                <tr>
                    <td class="jpk-lbl-col"><strong>NO. DAN PENYATAAN<br>KEBOLEHAN /</strong><br><em class="jpk-en">ABILITY NO. AND<br>STATEMENT</em></td>
                    <td colspan="2" class="jpk-val-col" style="font-weight:400;">${abilityHtml}</td>
                </tr>
                <tr>
                    <td class="jpk-lbl-col"><strong>NO. KOD /</strong> <em class="jpk-en">CODE NO.</em></td>
                    <td class="jpk-val-col" style="width:40.4%;">${esc(paperCode)}</td>
                    <td style="width:28%;">${renderJpkPageGrid(1, totalPages, true, false, isKerja)}</td>
                </tr>
            </table>

            <div class="jpk-intro-block">
                <div class="jpk-field-line"><strong>TAJUK /</strong> <em class="jpk-en">TITLE</em> <strong>: ${esc(cleanTitle)}</strong></div>
                <div class="jpk-field-block">
                    ${purposeHeadingHtml}
                    <div class="jpk-purpose-text" style="${isKerja ? 'text-align:left;white-space:normal;' : ''}">${purposeHtml}</div>
                </div>
            </div>

            ${(!isKerja && (hasStudent || isGraded)) ? `
            <table class="jpk-hdr-table" style="margin-top:auto;">
                <tr>
                    <td class="jpk-lbl-col"><strong>NAMA PELATIH /</strong><br><em class="jpk-en">TRAINEE'S NAME</em></td>
                    <td style="font-weight:800;color:#1e3a8a;">${esc(candidateName)}</td>
                    <td style="width:24%;text-align:center;" rowspan="2">
                        <div style="font-weight:700;font-size:11px;">${isKerja ? 'KEPUTUSAN' : 'MARKAH'}</div>
                        <div style="margin-top:6px;font-weight:800;">
                            ${isGraded
                                ? `<div style="color:#dc2626;font-size:16px;">${pct} %</div><div style="margin-top:2px;">${wrapRedHandOval(passed ? 'TERAMPIL' : 'BELUM TERAMPIL')}</div>`
                                : (isKerja ? '[ &nbsp; ] TERAMPIL<br>[ &nbsp; ] BELUM' : `_______ / ${esc(exam.total_marks || 20)}`)
                            }
                        </div>
                    </td>
                </tr>
                <tr>
                    <td class="jpk-lbl-col"><strong>NO. KP &amp; TARIKH /</strong><br><em class="jpk-en">NRIC &amp; DATE</em></td>
                    <td style="font-weight:700;color:#1e3a8a;"><span style="font-family:monospace;">${esc(candidateIc)}</span> &nbsp;|&nbsp; ${esc(dateStr)}</td>
                </tr>
            </table>
            ` : renderFooter('', exam)}
        `;
    }

    function renderFrontCoverHtml(opts = {}) {
        injectPaperStyles();
        const exam = opts.exam || {};
        if (isJpkCoreAbilities(exam)) {
            return renderJpkFrontCoverHtml(opts);
        }

        const umumType = getIlkbsUmumSubtype(exam); // 'UJIAN_TEORI' | 'KUIZ' | 'OA'
        const student = opts.student || {};
        const sub = opts.submission || null;
        const totalPages = opts.totalPages || 2;
        const up = (v) => String(v ?? '').trim().toUpperCase();

        const paperCode = up(exam.paper_code || '-');
        const tplUp = up(exam.cover_template || '');
        const aTypeUp = up(exam.assessment_type || '');
        const isTugasanBiasa = tplUp === 'UMUM_TUGASAN_V31' || tplUp.includes('TPL-E-TUGASAN') || aTypeUp === 'TUGASAN';
        let rawTitle = up(exam.title || (umumType === 'KUIZ' ? 'KUIZ 1' : (umumType === 'OA' ? (isTugasanBiasa ? 'KERTAS TUGASAN' : 'KERTAS TUGASAN AKHIR') : 'UJIAN TEORI 1')));
        if (umumType === 'OA') {
            if (rawTitle === 'TUGASAN' || rawTitle === 'TUGASAN (ILKBS)') rawTitle = 'KERTAS TUGASAN';
            else if (rawTitle === 'OTHER ASSESSMENT (OA)' || rawTitle === 'OTHER ASSESSMENTS') rawTitle = 'KERTAS TUGASAN AKHIR';
        }
        const engSub = up(getEnglishSubtitle(rawTitle));
        const semNum = String(exam.semester || student.semester || '1').replace(/[^0-9]/g, '') || '1';
        const attemptNo = Number(opts.attemptNumber || sub?.attempt_number || exam.next_attempt || 1);

        const modRaw = up(exam.module_title || '-');
        const modHtml = modRaw.split(/\r?\n/).filter(Boolean).map((l) => `<div>${esc(l)}</div>`).join('') || '-';

        const subModsRaw = up(String(exam.sub_modules || '').split(JPK_META_DELIM)[0]);
        const subModsHtml = subModsRaw
            ? subModsRaw.split(/\r?\n/).filter(Boolean).map((l) => `<div>${esc(l)}</div>`).join('')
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

        const topHeaderBlock = `
            ${renderRunningHeader(paperCode, 1, totalPages, false, exam)}

            <div style="text-align:center;margin:8px 0 16px;">
                <img src="${KBS_LOGO_URL}" style="height:82px;width:auto;object-fit:contain;margin-bottom:8px;" onerror="this.style.display='none'">
                <div style="font-size:15px;font-weight:800;line-height:1.28;letter-spacing:0.2px;">
                    ${umumType === 'OA' ? 'INSTITUSI LATIHAN KEMAHIRAN BELIA DAN SUKAN' : 'INSTITUSI LATIHAN<br>KEMAHIRAN BELIA DAN SUKAN'}
                </div>
                <div style="margin-top:12px;font-size:16px;font-weight:800;text-transform:uppercase;line-height:1.25;">
                    ${esc(rawTitle)}
                </div>
                ${engSub ? `<div style="font-size:14px;font-weight:400;font-style:italic;margin-top:2px;">${esc(engSub)}</div>` : ''}
            </div>
        `;

        // =================================================================
        // FORMAT 2: KUIZ SUBJEK UMUM (QZ 1 - Versi 3.1 2026)
        // Tiada baris *PENILAIAN (Kali Pertama/Ulangan) & tiada baris *KEPUTUSAN (Lulus/Gagal)
        // =================================================================
        if (umumType === 'KUIZ') {
            return `
                ${topHeaderBlock}

                <table class="ilkbs-tbl">
                    <tr>
                        <td style="width:30%;">
                            <strong>KOD DAN NAMA SUBJEK /</strong><br>
                            <em style="font-size:11.5px;font-weight:400;">SUBJECT’S CODE AND NAME</em>
                        </td>
                        <td colspan="3" style="text-align:center;font-weight:700;">
                            <div>${esc(exam.subject_code || '-')}</div>
                            <div>${esc(exam.subject_name || '-')}</div>
                        </td>
                    </tr>
                    <tr>
                        <td><strong>TAHAP /</strong> <em style="font-weight:400;">LEVEL</em></td>
                        <td style="width:22%;text-align:center;font-weight:700;">${esc(exam.level || '')}</td>
                        <td style="width:22%;text-align:center;"><strong>SEMESTER</strong></td>
                        <td style="width:26%;text-align:center;font-weight:700;">${esc(semNum)}</td>
                    </tr>
                    <tr>
                        <td>
                            <strong>NOMBOR DAN TAJUK MODUL /</strong><br>
                            <em style="font-size:11.5px;font-weight:400;">MODULE TITLE AND NUMBER</em>
                        </td>
                        <td colspan="3" style="font-weight:700;line-height:1.45;">${modHtml}</td>
                    </tr>
                    <tr>
                        <td>
                            <strong>NOMBOR DAN NAMA SUB MODUL /</strong><br>
                            <em style="font-size:11.5px;font-weight:400;">SUB MODULE NUMBER AND NAME</em>
                        </td>
                        <td colspan="3" style="font-weight:700;line-height:1.48;">${subModsHtml}</td>
                    </tr>
                    <tr>
                        <td>
                            <strong>NAMA CALON /</strong> <em style="font-size:11.5px;font-weight:400;">CANDIDATE’S NAME</em>
                        </td>
                        <td colspan="2" style="font-weight:800;color:#1e3a8a;text-transform:uppercase;">${esc(candidateName)}</td>
                        <td style="text-align:center;">
                            <strong>TEMPOH /</strong><br>
                            <em style="font-size:11.5px;font-weight:400;">DURATION :</em>
                        </td>
                    </tr>
                    <tr>
                        <td>
                            <strong>NO. KAD PENGENALAN /</strong><br>
                            <em style="font-size:11.5px;font-weight:400;">IC NUMBER</em>
                        </td>
                        <td colspan="2" style="font-weight:800;font-family:monospace;font-size:13.5px;color:#1e3a8a;">${esc(candidateIc)}</td>
                        <td style="text-align:center;font-weight:800;">${esc(formatExamDurationLabel(exam, { defaultMinutes: 15, uppercase: true }))}</td>
                    </tr>
                    <tr>
                        <td>
                            <strong>KOD PROGRAM /</strong> <em style="font-size:11.5px;font-weight:400;">PROGRAMME CODE</em>
                        </td>
                        <td colspan="2" style="font-weight:700;color:#1e3a8a;text-transform:uppercase;">${esc(progCode)}</td>
                        <td style="text-align:center;">
                            <strong>MARKAH /</strong><br>
                            <em style="font-size:11.5px;font-weight:400;">SCORE :</em>
                        </td>
                    </tr>
                    <tr>
                        <td>
                            <strong>TARIKH PENILAIAN /</strong><br>
                            <em style="font-size:11.5px;font-weight:400;">ASSESSMENT DATE</em>
                        </td>
                        <td colspan="2" style="font-weight:800;color:#1e3a8a;">${esc(dateStr)}</td>
                        <td style="text-align:center;font-weight:800;">
                            ${isGraded
                                ? `<span style="color:#dc2626;font-size:17px;border-bottom:2px solid #dc2626;padding:0 6px;">${pct} %</span>`
                                : `_____________ %`
                            }
                        </td>
                    </tr>
                </table>

                <div style="text-align:center;font-weight:800;font-size:12px;margin-top:16px;">
                    JAWAB SEMUA SOALAN / <em style="font-weight:700;">ANSWER ALL QUESTIONS</em>
                </div>
                ${renderFooter('Versi 3.1 (2026)', exam)}
            `;
        }

        // =================================================================
        // FORMAT 3: KERTAS TUGASAN AKHIR / OA (OA - Versi 3.1 2026)
        // Tiada Kod Program & Tempoh dalam kotak; ada *PENILAIAN KALI KE | 1 | 2 | 3 | MARKAH/SCORE: | %
        // =================================================================
        if (umumType === 'OA') {
            return `
                ${topHeaderBlock}

                <table class="ilkbs-tbl">
                    <tr>
                        <td style="width:28%;">
                            <strong>KOD DAN NAMA SUBJEK</strong><br>
                            <em style="font-size:11.5px;font-weight:400;">/ SUBJECT’S CODE &amp; NAME</em>
                        </td>
                        <td colspan="7" style="text-align:center;font-weight:700;">
                            <div>${esc(exam.subject_code || '-')}</div>
                            <div>${esc(exam.subject_name || '-')}</div>
                        </td>
                    </tr>
                    <tr>
                        <td><strong>TAHAP /</strong> <em style="font-weight:400;">LEVEL</em></td>
                        <td colspan="3" style="text-align:center;font-weight:700;">${esc(exam.level || '')}</td>
                        <td colspan="2" style="text-align:center;"><strong>SEMESTER</strong></td>
                        <td colspan="2" style="text-align:center;font-weight:700;">${esc(semNum)}</td>
                    </tr>
                    <tr>
                        <td>
                            <strong>NO DAN TAJUK MODUL /</strong><br>
                            <em style="font-size:11.5px;font-weight:400;">MODULE TITLE AND NO.</em>
                        </td>
                        <td colspan="7" style="font-weight:700;line-height:1.45;">${modHtml}</td>
                    </tr>
                    <tr>
                        <td>
                            <strong>NO. DAN NAMA SUB MODUL /</strong><br>
                            <em style="font-size:11.5px;font-weight:400;">SUB MODULE NO. AND NAME</em>
                        </td>
                        <td colspan="7" style="font-weight:700;line-height:1.48;">${subModsHtml}</td>
                    </tr>
                    <tr>
                        <td>
                            <strong>NAMA CALON/</strong><em style="font-size:11.5px;font-weight:400;">CANDIDATE’S NAME</em>
                        </td>
                        <td colspan="7" style="font-weight:800;color:#1e3a8a;text-transform:uppercase;">${esc(candidateName)}</td>
                    </tr>
                    <tr>
                        <td>
                            <strong>NO. KAD PENGENALAN/</strong><em style="font-size:11.5px;font-weight:400;">NRIC NUMBER</em>
                        </td>
                        <td colspan="7" style="font-weight:800;font-family:monospace;font-size:13.5px;color:#1e3a8a;">${esc(candidateIc)}</td>
                    </tr>
                    <tr>
                        <td><strong>*PENILAIAN KALI KE</strong></td>
                        ${[1, 2, 3].map((n) => `
                            <td style="width:7%;text-align:center;font-weight:700;">
                                ${attemptNo === n ? `<span class="ilkbs-circle-blue">${n}</span>` : n}
                            </td>
                        `).join('')}
                        <td colspan="2" style="width:19%;text-align:center;">
                            <strong>MARKAH/</strong><em style="font-size:11.5px;font-weight:400;">SCORE:</em>
                        </td>
                        <td colspan="2" style="width:25%;text-align:center;font-weight:800;">
                            ${isGraded
                                ? `<span style="color:#dc2626;font-size:17px;border-bottom:2px solid #dc2626;padding:0 6px;">${pct} %</span>`
                                : `_____________ %`
                            }
                        </td>
                    </tr>
                    <tr>
                        <td>
                            <strong>TARIKH/</strong><em style="font-size:11.5px;font-weight:400;">DATE</em>
                        </td>
                        <td colspan="3" style="text-align:center;font-weight:800;color:#1e3a8a;">${esc(dateStr)}</td>
                        <td colspan="2" style="text-align:center;">
                            <strong>*KEPUTUSAN/</strong><br><em style="font-size:11.5px;font-weight:400;">RESULT</em>
                        </td>
                        <td style="width:12.5%;text-align:center;font-weight:700;">
                            ${isGraded && passed ? wrapRedHandOval('LULUS') : 'LULUS'}
                        </td>
                        <td style="width:12.5%;text-align:center;font-weight:700;">
                            ${isGraded && !passed ? wrapRedHandOval('GAGAL') : 'GAGAL'}
                        </td>
                    </tr>
                </table>
                <div style="font-size:11.5px;font-style:italic;margin-top:8px;">Mesti dihantar selewat-lewatnya pada tarikh tersebut (*)</div>
                ${renderFooter('Versi 3.1 (2026)', exam)}
            `;
        }

        // =================================================================
        // FORMAT 1 (LALAI): UJIAN TEORI / PEPERIKSAAN AKHIR (TT 1 - Versi 3.1 2026)
        // =================================================================
        const lulusFrontTxt = `<strong>LULUS /</strong><br><em style="font-size:11px;font-weight:400;">PASSED</em>`;
        const gagalFrontTxt = `<strong>GAGAL /</strong><br><em style="font-size:11px;font-weight:400;">FAILED</em>`;

        return `
            ${topHeaderBlock}

            <table class="ilkbs-tbl">
                <tr>
                    <td style="width:28%;">
                        <strong>KOD DAN NAMA SUBJEK /</strong><br>
                        <em style="font-size:11.5px;font-weight:400;">SUBJECT’S CODE AND NAME</em>
                    </td>
                    <td colspan="5" style="text-align:center;font-weight:700;">
                        <div>${esc(exam.subject_code || '-')}</div>
                        <div>${esc(exam.subject_name || '-')}</div>
                    </td>
                </tr>
                <tr>
                    <td><strong>TAHAP /</strong> <em style="font-weight:400;">LEVEL</em></td>
                    <td colspan="2" style="text-align:center;font-weight:700;">${esc(exam.level || '')}</td>
                    <td style="text-align:center;font-weight:700;">SEMESTER</td>
                    <td colspan="2" style="text-align:center;font-weight:700;">${esc(semNum)}</td>
                </tr>
                <tr>
                    <td>
                        <strong>NOMBOR DAN TAJUK MODUL /</strong><br>
                        <em style="font-size:11.5px;font-weight:400;">MODULE TITLE AND NUMBER</em>
                    </td>
                    <td colspan="5" style="font-weight:700;line-height:1.45;">${modHtml}</td>
                </tr>
                <tr>
                    <td>
                        <strong>NOMBOR DAN NAMA SUB MODUL /</strong><br>
                        <em style="font-size:11.5px;font-weight:400;">SUB MODULE NUMBER AND NAME</em>
                    </td>
                    <td colspan="5" style="font-weight:700;line-height:1.5;">${subModsHtml}</td>
                </tr>
                <tr>
                    <td>
                        <strong>NAMA CALON /</strong> <em style="font-size:11.5px;font-weight:400;">CANDIDATE’S NAME</em>
                    </td>
                    <td colspan="3" style="font-weight:800;color:#1e3a8a;text-transform:uppercase;">${esc(candidateName)}</td>
                    <td colspan="2" style="width:25%;text-align:center;">
                        <strong>TEMPOH /</strong><br>
                        <em style="font-size:11.5px;font-weight:400;">DURATION :</em>
                    </td>
                </tr>
                <tr>
                    <td>
                        <strong>NO. KAD PENGENALAN /</strong><br>
                        <em style="font-size:11.5px;font-weight:400;">IC NUMBER</em>
                    </td>
                    <td colspan="3" style="font-weight:800;font-family:monospace;font-size:13.5px;color:#1e3a8a;">${esc(candidateIc)}</td>
                    <td colspan="2" style="text-align:center;font-weight:800;">${esc(formatExamDurationLabel(exam, { defaultMinutes: 45, uppercase: true }))}</td>
                </tr>
                <tr>
                    <td>
                        <strong>KOD PROGRAM /</strong> <em style="font-size:11.5px;font-weight:400;">PROGRAMME CODE</em>
                    </td>
                    <td colspan="3" style="font-weight:700;color:#1e3a8a;text-transform:uppercase;">${esc(progCode)}</td>
                    <td colspan="2" style="text-align:center;">
                        <strong>MARKAH /</strong><br>
                        <em style="font-size:11.5px;font-weight:400;">SCORE :</em>
                    </td>
                </tr>
                <tr>
                    <td rowspan="2">
                        <strong>* PENILAIAN /</strong><br>
                        <em style="font-size:11.5px;font-weight:400;">ASSESSMENT</em>
                    </td>
                    <td rowspan="2" style="width:13%;text-align:center;font-size:11px;font-weight:700;">
                        ${attemptNo === 1 ? '<span class="ilkbs-pill-blue">KALI<br>PERTAMA</span>' : 'KALI<br>PERTAMA'}
                    </td>
                    <td colspan="2" style="text-align:center;padding:4px 6px;">
                        <strong>ULANGAN /</strong> <em style="font-weight:400;">REPEAT</em>
                    </td>
                    <td colspan="2" rowspan="2" style="text-align:center;font-weight:800;">
                        ${isGraded
                            ? `<span style="color:#dc2626;font-size:17px;border-bottom:2px solid #dc2626;padding:0 6px;">${pct} %</span>`
                            : `_____________ %`
                        }
                    </td>
                </tr>
                <tr>
                    <td colspan="2" style="padding:0;">
                        <table style="width:100%;border-collapse:collapse;border:none;text-align:center;">
                            <tr>
                                ${[1, 2, 3].map((n, idx) => `
                                    <td style="border:none;${idx < 2 ? 'border-right:1.2px solid #000;' : ''}width:33.3%;padding:5px 0;font-weight:700;">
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
                        <em style="font-size:11.5px;font-weight:400;">ASSESSMENT DATE</em>
                    </td>
                    <td colspan="2" style="text-align:center;font-weight:800;color:#1e3a8a;">${esc(dateStr)}</td>
                    <td style="width:17%;text-align:center;">
                        <strong>* KEPUTUSAN /</strong><br>
                        <em style="font-size:11.5px;font-weight:400;">RESULT</em>
                    </td>
                    <td style="width:12.5%;text-align:center;">
                        ${isGraded && passed ? wrapRedHandOval(lulusFrontTxt) : lulusFrontTxt}
                    </td>
                    <td style="width:12.5%;text-align:center;">
                        ${isGraded && !passed ? wrapRedHandOval(gagalFrontTxt) : gagalFrontTxt}
                    </td>
                </tr>
                <tr>
                    <td colspan="6" style="font-size:11px;font-style:italic;padding:5px 10px;">Bulatkan pada yang bertanda (*)</td>
                </tr>
            </table>
            <div style="text-align:center;font-weight:800;font-size:12px;margin-top:14px;">
                JAWAB SEMUA SOALAN / <em style="font-weight:700;">ANSWER ALL QUESTIONS</em>
            </div>
            ${renderFooter('Versi 3.1 (2026)', exam)}
        `;
    }

    function renderSectionHeaderHtml(q, exam = null) {
        if (exam && isJpkCoreAbilities(exam)) {
            if (shouldSkipJpkAutoSection(q, exam)) return '';
            return `
                <div style="margin:8px 0 12px;padding:0 10px;font-size:13px;color:#000;line-height:1.45;">
                    <div style="font-weight:700;white-space:pre-line;">${renderRichTextHtml(q.question_text || '')}</div>
                    ${q.rubric ? `<div style="margin-top:6px;padding:6px 10px;border:1px solid #000;font-weight:700;text-align:center;">${esc(q.rubric)}</div>` : ''}
                    ${q.image_url ? `<div style="margin-top:8px;text-align:center;"><img src="${esc(q.image_url)}" style="max-height:200px;max-width:100%;border:1px solid #ccc;padding:4px;background:#fff;"></div>` : ''}
                </div>
            `;
        }
        const lines = String(q.question_text || '').trim().split(/\r?\n/);
        const headTitle = lines[0] || '';
        const bodyDesc = lines.slice(1).join('\n');
        return `
            <div>
                <table style="width:100%;border-collapse:collapse;border:1.5px solid #000;background:#fff;font-size:13px;color:#000;">
                    <tr>
                        <td style="width:105px;border:1.2px solid #000;background:#e5e7eb;font-weight:800;text-align:center;padding:5px;">BAHAGIAN</td>
                        <td rowspan="2" style="border:1.2px solid #000;padding:9px 14px;vertical-align:top;">
                            <div style="font-weight:800;text-transform:uppercase;margin-bottom:3px;">${esc(headTitle)}</div>
                            <div style="white-space:pre-line;line-height:1.45;">${renderRichTextHtml(bodyDesc)}</div>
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
        return `<div style="text-align:center;font-weight:700;font-size:12px;letter-spacing:1px;margin-top:28px;padding-top:10px;color:#000;">- KERTAS SOALAN TAMAT -</div>`;
    }

    function formatRichNossText(txt, defaultHtml) {
        const clean = String(txt || '').trim();
        if (!clean) return defaultHtml;
        return esc(clean)
            .replace(/\bTEM NOSS\b/g, '<em class="jpk-en">TEM NOSS</em>')
            .replace(/\bNOSS\b/g, '<em class="jpk-en">NOSS</em>');
    }

    // MUKA SURAT 2 KERTAS KERJA JPK (Sebiji image_79dd46.png: ARAHAN + LUKISAN + TEM + LANGKAH KERJA + SOALAN)
    function renderJpkKerjaPage2Html(opts = {}) {
        injectPaperStyles();
        const exam = opts.exam || {};
        const pm = extractJpkMeta(exam);
        const pageNo = opts.pageNo || 2;
        const totalPages = opts.totalPages || 3;
        const paperCode = String(exam.paper_code || 'Z-009-1:2015-M01/K(1/3)').trim().toUpperCase();

        const instructionTxt = String(pm.instruction || '').trim()
            || 'Pelatih dikehendaki menerapkan kebolehan teras dalam bidang NOSS yang berkaitan mengikut tahap.';
        const drawingTxt = String(pm.drawing_data || '').trim() || 'TIADA';
        const temHtml = formatRichNossText(pm.tem_noss, 'Rujuk <em class="jpk-en">TEM NOSS</em> yang berkaitan');
        const stepsHtml = formatRichNossText(pm.work_steps, 'Rujuk kertas kerja <em class="jpk-en">NOSS</em> yang berkaitan');
        const questionTxt = String(pm.work_question || '').trim() || 'TIADA';

        return `
            ${renderJpkTopRunningBar(paperCode, pageNo, totalPages, false)}

            <div style="padding:4px 4px 0;font-size:12.5px;color:#000;line-height:1.55;">
                <div style="margin-top:8px;margin-bottom:24px;">
                    <div><strong>ARAHAN /</strong> <em class="jpk-en">INSTRUCTION</em></div>
                    <div style="margin-top:4px;white-space:pre-line;">${esc(instructionTxt)}</div>
                </div>

                <div style="margin-bottom:24px;">
                    <div><strong>LUKISAN, DATA DAN JADUAL /</strong> <em class="jpk-en">DRAWING, DATA AND TABLE</em> <strong>:</strong></div>
                    <div style="margin-top:4px;white-space:pre-line;">${esc(drawingTxt)}</div>
                </div>

                <div style="margin-bottom:28px;">
                    <div style="margin-bottom:10px;"><strong>PERALATAN, PERKAKASAN DAN BAHAN /</strong> <em class="jpk-en">TOOLS, EQUIPMENT AND MATERIAL</em></div>
                    <table class="jpk-kerja-tbl">
                        <tr style="text-align:center;">
                            <td style="width:8%;font-weight:700;">BIL.</td>
                            <td style="width:24%;"><strong>BAHAN /</strong> <em class="jpk-en">Material</em></td>
                            <td style="width:20%;"><strong>UKURAN/</strong><br><em class="jpk-en">Measurement</em></td>
                            <td style="width:48%;"><strong>KUANTITI /</strong> <em class="jpk-en">Quantity</em><br><strong>(Bahan : Calon) /</strong> <em class="jpk-en">(Material : Candidate)</em></td>
                        </tr>
                        <tr>
                            <td colspan="4" style="text-align:center;padding:14px 10px;">${temHtml}</td>
                        </tr>
                    </table>
                </div>

                <div style="margin-bottom:32px;">
                    <table class="jpk-kerja-tbl">
                        <tr style="text-align:center;">
                            <td style="width:36%;padding:12px 10px;"><strong>LANGKAH KERJA /</strong> <em class="jpk-en">STEPS</em></td>
                            <td style="width:64%;padding:12px 10px;"><strong>BUTIRAN KERJA /</strong> <em class="jpk-en">DETAILS</em></td>
                        </tr>
                        <tr>
                            <td colspan="2" style="text-align:center;padding:22px 10px;">${stepsHtml}</td>
                        </tr>
                    </table>
                </div>

                <div style="margin-bottom:16px;">
                    <div><strong>SOALAN /</strong> <em class="jpk-en">QUESTION</em> :</div>
                    <div style="margin-top:4px;white-space:pre-line;">${esc(questionTxt)}</div>
                </div>

                ${opts.extraSlotHtml || ''}
            </div>

            ${renderFooter('', exam)}
        `;
    }

    function normalizeIndicatorEntries(questions = [], exam = {}) {
        const defaultGrp = deriveDefaultChecklistGroup(exam);
        const entries = [];
        let activeGrp = '';
        let num = 0;

        (questions || []).forEach((item) => {
            const q = item?.q ? item.q : item;
            const ans = item?.ans ? item.ans : (item?._ans || null);
            if (!q) return;
            const qType = q.question_type || 'STRUKTUR_TEKS';
            if (qType === 'ARAHAN') {
                if (shouldSkipJpkAutoSection(q, exam)) return;
                const h = String(q.question_text || '').trim();
                if (h) activeGrp = h;
                return;
            }
            let grp = String(q.subtopic || '').trim();
            if (!grp && q.rubric && /^(kebolehan|\d{1,2}\.\d{1,2})/i.test(String(q.rubric).trim())) {
                grp = String(q.rubric).trim();
                if (/^\d{1,2}\.\d{1,2}$/.test(grp)) grp = `Kebolehan ${grp}`;
            }
            if (grp) activeGrp = grp;
            if (!activeGrp) activeGrp = defaultGrp;

            num++;
            entries.push({ no: num, groupLabel: activeGrp, q, ans });
        });

        if (!entries.length) {
            // Contoh lalai jika tiada indikator dimasukkan lagi (cth: pratonton templat kosong)
            [
                'Prosedur kerja dikenalpasti.',
                'Prosedur tugasan diikuti.',
                'Garis panduan tanggungjawab pekerjaan ditakrifkan.',
                'Bahasa kerja yang sesuai diterapkan.',
                'Perkataan atau jargon yang bersesuaian untuk komunikasi digunakan.'
            ].forEach((txt, idx) => {
                entries.push({
                    no: idx + 1,
                    groupLabel: defaultGrp,
                    q: { id: `sample_${idx + 1}`, question_type: 'STRUKTUR_TEKS', question_text: txt, marks: 1 },
                    ans: null
                });
            });
        }
        return entries;
    }

    function paginateKerjaIndicators(questions = [], exam = {}) {
        const entries = normalizeIndicatorEntries(questions, exam);
        const pages = [];
        const PER_PAGE = 8;
        for (let i = 0; i < entries.length; i += PER_PAGE) {
            pages.push(entries.slice(i, i + PER_PAGE));
        }
        return pages.length ? pages : [[]];
    }

    // MUKA SURAT 3+ KERTAS KERJA JPK (Sebiji image_79ddf9.png: SENARAI SEMAK PENUNJUK KEBOLEHAN TERAS)
    function renderJpkKerjaChecklistSheetHtml(opts = {}) {
        injectPaperStyles();
        const exam = opts.exam || {};
        const student = opts.student || {};
        const sub = opts.submission || null;
        const ps = opts.ps || null;
        const pvs = opts.pvs || null;
        const pageNo = opts.pageNo || 3;
        const totalPages = opts.totalPages || 3;
        const isLastChecklistPage = opts.isLastPage !== false;
        const interactivePs = Boolean(opts.interactivePs);
        const showMarks = Boolean(opts.showMarks);
        const paperCode = String(exam.paper_code || 'Z-009-1:2015-M01/K(1/3)').trim().toUpperCase();

        const entries = Array.isArray(opts.entries) ? opts.entries : normalizeIndicatorEntries(opts.questions || [], exam);
        let prevGroup = opts.prevGroupLabel || '';

        const traineeName = String(student.full_name || sub?.students_master?.full_name || sub?.student_name || '').trim().toUpperCase();
        const traineeIc = (student.ic_number || sub?.student_ic) ? formatMyKad(student.ic_number || sub?.student_ic) : '';
        const traineeSigned = Boolean(opts.traineeSigned || sub?.submitted_at || traineeName);
        const traineeDate = sub?.submitted_at
            ? formatDateMY(sub.submitted_at)
            : (opts.traineeSigned ? formatDateMY(new Date()) : '');

        const ppSigned = Boolean(ps?.full_name && (sub?.ps_verified_at || interactivePs || showMarks));
        const ppDate = sub?.ps_verified_at
            ? formatDateMY(sub.ps_verified_at)
            : (interactivePs ? formatDateMY(new Date()) : '');

        const rowsHtml = entries.map((entry) => {
            const { no, groupLabel, q, ans } = entry;
            let groupHdr = '';
            if (groupLabel && groupLabel !== prevGroup) {
                prevGroup = groupLabel;
                groupHdr = `<div class="jpk-chk-group-lbl">${esc(groupLabel)}</div>`;
            }

            let compState = 'UNMARKED';
            if (ans) {
                if (ans._compliance === 'PATUH' || ans._compliance === 'TIDAK_PATUH') {
                    compState = ans._compliance;
                } else if (ans.graded_by_ps || (sub && sub.verify_status && sub.verify_status !== 'SELESAI')) {
                    compState = (Number(ans.marks_awarded || 0) > 0 || ans.is_correct) ? 'PATUH' : 'TIDAK_PATUH';
                }
            }

            const isPatuh = compState === 'PATUH';
            const isTidak = compState === 'TIDAK_PATUH';
            const remVal = String(ans?.ps_remark || '');
            const ansId = ans?.id || q?.id || `row_${no}`;

            const remarkCellHtml = interactivePs
                ? `<input type="text" class="jpk-chk-rem-inp inp-kerja-rem" data-id="${esc(ansId)}" value="${esc(remVal)}" placeholder="Catatan PP...">`
                : `<div class="jpk-chk-rem-line">${esc(remVal)}</div>`;

            return `
                ${groupHdr}
                <div class="jpk-chk-row" data-ans-id="${esc(ansId)}">
                    <div style="width:8%;text-align:center;">${no}</div>
                    <div style="width:48%;padding-right:12px;line-height:1.38;">${esc(q.question_text || '')}</div>
                    <div style="width:13%;display:flex;justify-content:center;">
                        <div class="jpk-chk-box ${interactivePs ? 'interactive btn-kerja-chk' : ''} ${isPatuh ? 'checked-patuh' : ''}"
                             data-id="${esc(ansId)}" data-choice="PATUH" title="${interactivePs ? 'Klik untuk tanda Patuh' : 'Patuh'}">${isPatuh ? '✓' : ''}</div>
                    </div>
                    <div style="width:15%;display:flex;justify-content:center;">
                        <div class="jpk-chk-box ${interactivePs ? 'interactive btn-kerja-chk' : ''} ${isTidak ? 'checked-tidak' : ''}"
                             data-id="${esc(ansId)}" data-choice="TIDAK_PATUH" title="${interactivePs ? 'Klik untuk tanda Tidak Patuh' : 'Tidak Patuh'}">${isTidak ? '✓' : ''}</div>
                    </div>
                    <div style="width:16%;padding:0 4px;">
                        ${remarkCellHtml}
                    </div>
                </div>
            `;
        }).join('');

        const interactiveToolbarHtml = interactivePs ? `
            <div class="no-print" style="margin:10px 0 4px;padding:8px 12px;background:#f0fdf4;border:1px solid #86efac;border-radius:6px;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;font-size:12px;">
                <span style="color:#166534;font-weight:700;">✍️ Mod Penandaan Pegawai Penilai (PP): Klik kotak <strong>Patuh</strong> atau <strong>Tidak Patuh</strong> di bawah.</span>
                <div style="display:flex;gap:6px;">
                    <button type="button" class="btn btn-sm btn-primary btn-kerja-all-patuh" style="padding:3px 10px;font-size:11.5px;">☑️ Tanda Semua Patuh</button>
                    <button type="button" class="btn btn-sm btn-outline btn-kerja-clear-all" style="padding:3px 10px;font-size:11.5px;">↺ Kosongkan</button>
                </div>
            </div>
        ` : '';

        const studentHintHtml = opts.studentReadOnlyHint ? `
            <div class="no-print" style="margin:10px 0 4px;padding:8px 12px;background:#eff6ff;border:1px solid #93c5fd;border-radius:6px;font-size:12px;color:#1e3a8a;font-weight:600;">
                ℹ️ Senarai semak ini adalah untuk kegunaan &amp; penandaan <strong>Pegawai Penilai (PP)</strong> semasa/selepas menilai amali dan laporan anda.
            </div>
        ` : '';

        const isGradedDone = Boolean(showMarks && sub && sub.result_label && sub.result_label !== 'MENUNGGU SEMAKAN');
        const competencyStampHtml = isGradedDone ? `
            <div style="margin-top:16px;display:flex;justify-content:flex-end;align-items:center;gap:10px;font-size:12px;">
                <span style="font-weight:700;">KEPUTUSAN KESELURUHAN:</span>
                ${wrapRedHandOval(sub.is_passed ? 'TERAMPIL' : 'BELUM TERAMPIL')}
            </div>
        ` : '';

        const signatureBlockHtml = isLastChecklistPage ? `
            ${competencyStampHtml}
            <div style="margin-top:auto;padding-top:34px;display:grid;grid-template-columns:1fr 1fr;gap:36px;font-size:12.5px;color:#000;">
                <div>
                    <div style="min-height:58px;display:flex;flex-direction:column;justify-content:flex-end;padding-bottom:2px;">
                        ${traineeSigned && traineeName ? `
                            <div style="font-weight:800;font-size:12px;color:#1e3a8a;line-height:1.25;">${esc(traineeName)}</div>
                            ${traineeIc ? `<div style="font-size:11px;font-family:monospace;color:#334155;">(${esc(traineeIc)})</div>` : ''}
                        ` : ''}
                    </div>
                    <div style="letter-spacing:1px;overflow:hidden;white-space:nowrap;">......................................................</div>
                    <div style="margin-top:6px;">( Tandatangan dan Nama Pelatih )</div>
                    <div style="margin-top:4px;"><em class="jpk-en">Trainee’s Name and Signature</em></div>
                    <div style="margin-top:26px;display:flex;align-items:baseline;gap:6px;">
                        <span>Tarikh/Date:</span>
                        <span style="flex:1;max-width:175px;border-bottom:1.2px solid #000;padding:0 6px 1px;font-weight:700;">${esc(traineeDate)}</span>
                    </div>
                </div>

                <div>
                    ${(() => {
                        const ppStampUrl = extractOfficialStampUrl(ps);
                        const ppdStampUrl = extractOfficialStampUrl(pvs);
                        return `
                    <div style="min-height:66px;display:flex;flex-direction:column;justify-content:flex-end;padding-bottom:2px;">
                        ${ppSigned && (ps?.signature_url || ppStampUrl) ? `
                            <div style="display:flex;flex-wrap:wrap;align-items:flex-end;gap:10px;margin-bottom:3px;">
                                ${ps?.signature_url ? `<img src="${esc(ps.signature_url)}" style="max-height:44px;max-width:150px;object-fit:contain;">` : ''}
                                ${ppStampUrl ? `<img src="${esc(ppStampUrl)}" alt="Cop Rasmi" style="max-height:60px;max-width:185px;object-fit:contain;mix-blend-mode:multiply;">` : ''}
                            </div>
                        ` : ''}
                        ${(ppSigned && ps?.full_name && !ppStampUrl) ? `<div style="font-weight:800;font-size:12px;color:#1e3a8a;line-height:1.25;">${esc(ps.full_name)}</div>` : ''}
                    </div>
                    <div style="letter-spacing:1px;overflow:hidden;white-space:nowrap;">......................................................</div>
                    <div style="margin-top:6px;">( Tandatangan dan Nama Pengajar )</div>
                    <div style="margin-top:4px;"><em class="jpk-en">Instructor’s Name and Signature</em></div>
                    <div style="margin-top:26px;display:flex;align-items:baseline;gap:6px;">
                        <span>Tarikh/Date:</span>
                        <span style="flex:1;max-width:175px;border-bottom:1.2px solid #000;padding:0 6px 1px;font-weight:700;">${esc(ppDate)}</span>
                    </div>
                    ${(pvs?.full_name && sub?.pvs_verified_at) ? `
                        <div style="margin-top:10px;font-size:10.5px;color:#065f46;font-weight:700;">
                            ✓ Disahkan PPD: ${esc(pvs.full_name)} (${esc(formatDateMY(sub.pvs_verified_at))})
                            ${ppdStampUrl ? `<div style="margin-top:3px;"><img src="${esc(ppdStampUrl)}" alt="Cop PPD" style="max-height:52px;max-width:170px;object-fit:contain;mix-blend-mode:multiply;"></div>` : ''}
                        </div>
                    ` : ''}`;
                    })()}
                    ${(() => {
                        const pplM = extractPplMeta(sub);
                        const pplName = opts.ppl?.full_name || pplM.ppl_name;
                        return (pplM.verified && pplName) ? `
                        <div style="margin-top:4px;font-size:10.5px;color:#9a6700;font-weight:700;">
                            🏅 Disahkan PPL: ${esc(pplName)} (${esc(formatDateMY(pplM.ppl_verified_at))})
                        </div>` : '';
                    })()}
                </div>
            </div>
        ` : '';

        return `
            ${renderJpkTopRunningBar(paperCode, pageNo, totalPages, false)}

            <div style="text-align:center;margin:10px 0 12px;line-height:1.45;">
                <div style="font-weight:700;font-size:13.5px;">SENARAI SEMAK PENUNJUK KEBOLEHAN TERAS /</div>
                <div style="font-size:13px;"><em class="jpk-en">CORE ABILITY INDICATORS CHECKLIST</em></div>
            </div>

            ${interactiveToolbarHtml}
            ${studentHintHtml}

            <table class="jpk-chk-hdr-tbl">
                <tr>
                    <td style="width:8%;"><strong>Bil /</strong><br><em class="jpk-en">No.</em></td>
                    <td style="width:48%;"><strong>Penunjuk Pencapaian /</strong><br><em class="jpk-en">Performance Indicators</em></td>
                    <td style="width:13%;"><strong>Patuh/</strong><br><em class="jpk-en">Complied</em></td>
                    <td style="width:15%;"><strong>Tidak Patuh /</strong><br><em class="jpk-en">Not Complied</em></td>
                    <td style="width:16%;"><strong>Catatan /</strong><br><em class="jpk-en">Remark</em></td>
                </tr>
            </table>

            <div class="jpk-chk-rows-wrap" style="margin-top:4px;">
                ${rowsHtml}
            </div>

            ${signatureBlockHtml}
            ${renderFooter('', exam)}
        `;
    }


    // =====================================================================
    // ENJIN MULTI-PERANAN PEGAWAI (PS, PP, PVS, PPD, PPL, ADMIN) & PENUGASAN KUMPULAN
    // =====================================================================
    const PPL_META_REGEX = /\[\[PPL_META:(\{[\s\S]*?\})\]\]/;

    const ROLE_CATALOG = [
        { code: 'STUDENT', short: 'Pelajar', label: 'Pelajar', badgeBg: '#f1f5f9', badgeColor: '#475569', badgeBorder: '#cbd5e1' },
        { code: 'PS', short: 'PS', label: 'Pengajar Subjek (PS)', badgeBg: '#ddf4ff', badgeColor: '#0969da', badgeBorder: '#80ccff' },
        { code: 'PP', short: 'PP', label: 'Pegawai Penilai (PP)', badgeBg: '#e0f2fe', badgeColor: '#0369a1', badgeBorder: '#7dd3fc' },
        { code: 'PVS', short: 'PVS', label: 'Pegawai Verifikasi Subjek (PVS)', badgeBg: '#dafbe1', badgeColor: '#1a7f37', badgeBorder: '#82e596' },
        { code: 'PPD', short: 'PPD', label: 'Pegawai Pengesah Dalaman (PPD)', badgeBg: '#ecfdf5', badgeColor: '#047857', badgeBorder: '#6ee7b7' },
        { code: 'PPL', short: 'PPL', label: 'Pegawai Pengesah Luaran (PPL)', badgeBg: '#fff8c5', badgeColor: '#9a6700', badgeBorder: '#e3b341' },
        { code: 'ADMIN', short: 'Admin', label: 'Admin Sistem', badgeBg: '#fbefff', badgeColor: '#8250df', badgeBorder: '#d8b9ff' }
    ];

    function normalizeSingleRoleCode(raw) {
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

    function cleanAssignedSubjects(rawSubs) {
        if (!Array.isArray(rawSubs)) return [];
        return rawSubs.filter((x) => !(x && typeof x === 'object' && x._sas_meta));
    }

    function extractEmbeddedRoleMetaFromSubjects(rawSubs) {
        if (!Array.isArray(rawSubs)) return null;
        const found = rawSubs.find((x) => x && typeof x === 'object' && x._sas_meta);
        return found || null;
    }

    function normalizeVerifierAssignments(rawObj) {
        let src = rawObj;
        if (typeof src === 'string' && src.trim()) {
            try { src = JSON.parse(src); } catch (_) { src = {}; }
        }
        if (!src || typeof src !== 'object') src = {};
        const normList = (arr) => {
            if (!Array.isArray(arr)) return [];
            return [...new Set(arr.map((x) => String(x || '').trim()).filter(Boolean))];
        };
        return {
            PVS: normList(src.PVS || src.pvs),
            PPD: normList(src.PPD || src.ppd),
            PPL: normList(src.PPL || src.ppl)
        };
    }

    function extractOfficialStampUrl(profile = {}) {
        if (!profile || typeof profile !== 'object') return '';
        if (typeof profile.official_stamp_url === 'string' && profile.official_stamp_url.trim()) {
            return profile.official_stamp_url.trim();
        }
        const embedded = extractEmbeddedRoleMetaFromSubjects(profile.assigned_subjects);
        if (embedded && typeof embedded.official_stamp_url === 'string' && embedded.official_stamp_url.trim()) {
            return embedded.official_stamp_url.trim();
        }
        return '';
    }

    function packSubjectsWithRoleMeta(cleanSubjectsArr, rolesArr, verifierAssignmentsObj, extraMetaObj = {}) {
        const base = cleanAssignedSubjects(cleanSubjectsArr);
        const existingMeta = extractEmbeddedRoleMetaFromSubjects(cleanSubjectsArr) || {};
        const normRoles = [...new Set((rolesArr || []).map(normalizeSingleRoleCode).filter((r) => r && r !== 'LECTURER_LEGACY'))];
        const normAssign = normalizeVerifierAssignments(verifierAssignmentsObj);
        const nextMeta = {
            _sas_meta: true,
            roles: normRoles,
            verifier_assignments: normAssign,
            updated_at: new Date().toISOString()
        };
        const stampVal = (extraMetaObj && 'official_stamp_url' in extraMetaObj)
            ? String(extraMetaObj.official_stamp_url || '').trim()
            : String(existingMeta.official_stamp_url || '').trim();
        if (stampVal) nextMeta.official_stamp_url = stampVal;
        return [...base, nextMeta];
    }

    function deriveLegacyBaseRole(rolesArr) {
        const set = new Set((rolesArr || []).map((r) => String(r || '').toUpperCase()));
        if (set.has('ADMIN')) return 'admin';
        if (set.has('PS') || set.has('PP')) return 'lecturer';
        if (set.has('PVS') || set.has('PPD') || set.has('PPL')) return 'pvs';
        return 'student';
    }

    function unpackProfileRoles(profile = {}) {
        const embedded = extractEmbeddedRoleMetaFromSubjects(profile?.assigned_subjects);
        let rawRoles = profile?.roles;
        if (typeof rawRoles === 'string' && rawRoles.trim()) {
            try { rawRoles = JSON.parse(rawRoles); } catch (_) { rawRoles = rawRoles.split(',').map((s) => s.trim()); }
        }

        let explicitRoles = [];
        if (Array.isArray(rawRoles) && rawRoles.length > 0) {
            rawRoles.forEach((r) => {
                const c = normalizeSingleRoleCode(r);
                if (c === 'LECTURER_LEGACY') { explicitRoles.push('PS', 'PP'); }
                else if (c) explicitRoles.push(c);
            });
        } else if (Array.isArray(embedded?.roles) && embedded.roles.length > 0) {
            embedded.roles.forEach((r) => {
                const c = normalizeSingleRoleCode(r);
                if (c === 'LECTURER_LEGACY') { explicitRoles.push('PS', 'PP'); }
                else if (c) explicitRoles.push(c);
            });
        }

        let isLegacyLecturer = false;
        if (!explicitRoles.length) {
            const base = normalizeSingleRoleCode(profile?.role);
            if (base === 'LECTURER_LEGACY') {
                explicitRoles = ['PS', 'PP'];
                isLegacyLecturer = true;
            } else if (base) {
                explicitRoles = [base];
            } else {
                explicitRoles = ['STUDENT'];
            }
        }

        const roles = [...new Set(explicitRoles)];
        const hasColAssign = profile?.verifier_assignments && typeof profile.verifier_assignments === 'object'
            && Object.keys(profile.verifier_assignments).length > 0;
        const verifierAssignments = normalizeVerifierAssignments(
            hasColAssign ? profile.verifier_assignments : (embedded?.verifier_assignments || {})
        );

        const hasRole = (code) => roles.includes(String(code || '').toUpperCase());
        const isAdmin = hasRole('ADMIN');
        const isStaff = isAdmin || hasRole('PS') || hasRole('PP') || hasRole('PVS') || hasRole('PPD') || hasRole('PPL');
        const canTeach = isAdmin || hasRole('PS') || hasRole('PP');
        const canVerifyInternal = isAdmin || hasRole('PVS') || hasRole('PPD');
        const canVerifyExternal = isAdmin || hasRole('PPL');

        const displayOrder = ['ADMIN', 'PS', 'PP', 'PVS', 'PPD', 'PPL', 'STUDENT'];
        const orderedRoles = displayOrder.filter((c) => roles.includes(c));
        const badgeText = isLegacyLecturer ? 'PS/PP' : orderedRoles.map((c) => (c === 'ADMIN' ? 'Admin' : (c === 'STUDENT' ? 'Pelajar' : c))).join(' • ');

        const officialStampUrl = extractOfficialStampUrl(profile);
        return {
            roles: orderedRoles,
            isLegacyLecturer,
            verifierAssignments,
            officialStampUrl,
            isAdmin,
            isStaff,
            canTeach,
            canVerifyInternal,
            canVerifyExternal,
            hasRole,
            badgeText: badgeText || 'PS',
            legacyBaseRole: deriveLegacyBaseRole(orderedRoles)
        };
    }

    // Pemetaan Pasangan Peranan Mengikut Kategori Subjek Rasmi ILKBS / JPK:
    // - Semua Subjek Umum & Umum Teknikal (Kod bermula huruf 'U' seperti USK, UMT, ULK, UHB, UIT, UIP, UPM, dll.) -> PS & PVS
    // - Subjek Teknikal (NOSS) & Core Abilities (NCS / Z-009 / CA01..) -> PP, PPD & PPL
    function getExamRolePair(exam = {}) {
        const sCodeRaw = String(exam?.subject_code || '').trim().toUpperCase();
        const sCodeCompact = sCodeRaw.replace(/\s+/g, '');
        const sName = String(exam?.subject_name || '').trim().toUpperCase();
        const pCode = String(exam?.paper_code || '').trim().toUpperCase();
        const pPrefix = (pCode.split('/')[0] || '').replace(/\s+/g, '');
        const codeKey = sCodeCompact || pPrefix;
        const tplUp = String(exam?.cover_template || '').trim().toUpperCase();

        if (
            isJpkCoreAbilities(exam) ||
            /^NCS|^Z-?009|^CA0/i.test(codeKey) ||
            /^Z-?009/i.test(pCode) ||
            /CORE\s*ABILITIES|KEBOLEHAN\s*TERAS/i.test(sName)
        ) {
            return {
                stage1Code: 'PP',
                stage1Full: 'Pegawai Penilai (PP)',
                stage2Code: 'PPD',
                stage2Full: 'Pegawai Pengesah Dalaman (PPD)',
                stage3Code: 'PPL',
                stage3Full: 'Pegawai Pengesah Luaran (PPL)',
                category: 'Core Abilities',
                isUmumStream: false
            };
        }

        // Semua Subjek Umum (termasuk Subjek Umum Teknikal seperti USK 4621 Sains Kejuruteraan, UMT Matematik, ULK Lukisan Kejuruteraan)
        // menggunakan aliran Pengajar Subjek (PS) -> Pegawai Verifikasi Subjek (PVS) mengikut WIM Rasmi ILKBS!
        if (
            codeKey.startsWith('U') ||
            pCode.startsWith('U') ||
            (!codeKey && (
                tplUp.startsWith('UMUM_') ||
                /SAINS\s*KEJURUTERAAN|ENGINEERING\s*SCIENCE|MATEMATIK|MATHEMATICS|LUKISAN\s*KEJURUTERAAN|ENGINEERING\s*DRAWING|BAHASA\s*INGGERIS|PENDIDIKAN\s*ISLAM|PENGETAHUAN\s*ISLAM|PENDIDIKAN\s*MORAL|KEPIMPINAN|KEUSAHAWANAN|APLIKASI\s*KOMPUTER|BINA\s*INSAN|SUBJEK\s*UMUM/i.test(sName)
            ))
        ) {
            return {
                stage1Code: 'PS',
                stage1Full: 'Pengajar Subjek (PS)',
                stage2Code: 'PVS',
                stage2Full: 'Pegawai Verifikasi Subjek (PVS)',
                stage3Code: null,
                stage3Full: '',
                category: 'Subjek Umum',
                isUmumStream: true
            };
        }

        return {
            stage1Code: 'PP',
            stage1Full: 'Pegawai Penilai (PP)',
            stage2Code: 'PPD',
            stage2Full: 'Pegawai Pengesah Dalaman (PPD)',
            stage3Code: 'PPL',
            stage3Full: 'Pegawai Pengesah Luaran (PPL)',
            category: 'Subjek Teknikal',
            isUmumStream: false
        };
    }

    function isVerifierAssignedToGroup(profileOrUnpacked, verifierRoleCode, groupId) {
        if (!groupId) return false;
        const up = profileOrUnpacked?.roles ? profileOrUnpacked : unpackProfileRoles(profileOrUnpacked);
        if (up.isAdmin) return true;
        const rCode = String(verifierRoleCode || '').toUpperCase();
        if (!up.hasRole(rCode)) return false;
        const list = up.verifierAssignments?.[rCode] || [];
        if (list.includes('*') || list.includes('ALL')) return true;
        return list.some((id) => String(id) === String(groupId));
    }

    function isVerifierAssignedToExam(profileOrUnpacked, verifierRoleCode, exam) {
        const up = profileOrUnpacked?.roles ? profileOrUnpacked : unpackProfileRoles(profileOrUnpacked);
        if (up.isAdmin) return true;
        const rCode = String(verifierRoleCode || '').toUpperCase();
        if (!up.hasRole(rCode)) return false;
        const list = up.verifierAssignments?.[rCode] || [];
        if (list.includes('*') || list.includes('ALL')) return true;
        if (!list.length) return false;
        const targetIds = extractTargetGroupIds(exam);
        return targetIds.some((gid) => list.some((aid) => String(aid) === String(gid)));
    }

    function stripPplMetaFromComment(rawComment) {
        return String(rawComment || '').replace(PPL_META_REGEX, '').trim();
    }

    function extractPplMeta(sub = {}) {
        if (sub?.ppl_verified_at || sub?.ppl_id) {
            return {
                verified: Boolean(sub.ppl_verified_at),
                ppl_id: sub.ppl_id || null,
                ppl_verified_at: sub.ppl_verified_at || null,
                ppl_comment: sub.ppl_comment || '',
                ppl_name: sub.ppl_name || ''
            };
        }
        const m = String(sub?.ps_comment || '').match(PPL_META_REGEX);
        if (m) {
            try {
                const obj = JSON.parse(m[1]);
                return {
                    verified: Boolean(obj.ppl_at),
                    ppl_id: obj.ppl_id || null,
                    ppl_verified_at: obj.ppl_at || null,
                    ppl_comment: obj.ppl_comment || '',
                    ppl_name: obj.ppl_name || ''
                };
            } catch (_) {}
        }
        return { verified: false, ppl_id: null, ppl_verified_at: null, ppl_comment: '', ppl_name: '' };
    }

    function encodeCommentWithPplMeta(cleanPsComment, pplMetaObj) {
        const base = stripPplMetaFromComment(cleanPsComment);
        if (!pplMetaObj || !pplMetaObj.ppl_at) return base;
        return `${base}${base ? ' ' : ''}[[PPL_META:${JSON.stringify(pplMetaObj)}]]`;
    }

    function renderJpkKerjaBackCoverHtml(opts = {}) {
        return renderJpkKerjaChecklistSheetHtml(opts);
    }

    function renderOfficerSignAndStampHtml(officer, defaultRoleTitle, nameColor = '#1e3a8a') {
        if (!officer) return '';
        const sigUrl = String(officer.signature_url || '').trim();
        const stampUrl = extractOfficialStampUrl(officer);
        const fullName = String(officer.full_name || '').trim();
        const jobTitle = String(officer.job_title || defaultRoleTitle || '').trim();
        if (!sigUrl && !stampUrl && !fullName) return '';

        // Jika pegawai telah muat naik Imej Cop Jawatan Rasmi (auto-transparent), paparkan Tandatangan + Imej Cop Rasmi secara tulen
        // (Jika imej cop rasmi sudah mengandungi nama & jawatan, papar imej cop bersebelahan/bawah tandatangan dengan kemas; jika tiada imej cop, papar teks nama + cop jawatan seperti biasa)
        if (stampUrl) {
            return `
                <div style="display:flex;flex-wrap:wrap;align-items:center;gap:14px;">
                    ${sigUrl ? `<img src="${esc(sigUrl)}" alt="Tandatangan" style="max-height:54px;max-width:165px;object-fit:contain;">` : ''}
                    <img src="${esc(stampUrl)}" alt="Cop Jawatan Rasmi" style="max-height:78px;max-width:240px;object-fit:contain;mix-blend-mode:multiply;">
                </div>
                ${fullName ? `<div style="font-size:11px;font-weight:800;color:${nameColor};text-transform:uppercase;margin-top:3px;">${esc(fullName)}${jobTitle ? ` <span style="font-weight:600;color:#334155;">• ${esc(jobTitle)}</span>` : ''}</div>` : ''}
            `;
        }

        return `
            ${sigUrl ? `<img src="${esc(sigUrl)}" alt="Tandatangan" style="max-height:54px;max-width:180px;object-fit:contain;margin-bottom:4px;display:block;">` : ''}
            ${fullName ? `<div style="font-size:12px;font-weight:800;color:${nameColor};text-transform:uppercase;line-height:1.35;">${esc(fullName)}<br><span style="font-size:11px;font-weight:600;">${esc(jobTitle)}</span></div>` : ''}
        `;
    }

    function renderBackCoverHtml(opts = {}) {
        injectPaperStyles();
        const exam = opts.exam || {};
        const jpkType = getJpkPaperType(exam);
        if (jpkType === 'TUGASAN') return '';
        if (jpkType === 'KERJA') return renderJpkKerjaBackCoverHtml(opts);

        const umumType = getIlkbsUmumSubtype(exam); // 'UJIAN_TEORI' | 'KUIZ' | 'OA'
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

        const rolePair = getExamRolePair(exam);
        const isPpPpdStream = rolePair.stage1Code === 'PP';
        const cleanPsComment = stripPplMetaFromComment(sub?.ps_comment || '');
        const pplMeta = extractPplMeta(sub);
        const pplInfo = opts.ppl || (pplMeta.ppl_name ? { full_name: pplMeta.ppl_name, job_title: 'PEGAWAI PENGESAH LUARAN (PPL)' } : null);
        const pplStampBoxHtml = (pplMeta.verified && (pplInfo?.full_name || pplMeta.ppl_verified_at)) ? `
            <table class="ilkbs-tbl" style="margin-top:10px;border-color:#9a6700;">
                <tr>
                    <td style="width:40%;padding:8px 10px;background:#fffdf2;">
                        <strong>PEGAWAI PENGESAH LUARAN (PPL) :</strong><br>
                        <em style="font-size:11px;font-weight:400;">EXTERNAL VERIFIER</em>
                    </td>
                    <td style="padding:8px 12px;background:#fffdf2;">
                        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:12px;margin-bottom:3px;">
                            ${pplInfo?.signature_url ? `<img src="${esc(pplInfo.signature_url)}" style="max-height:42px;object-fit:contain;">` : ''}
                            ${extractOfficialStampUrl(pplInfo) ? `<img src="${esc(extractOfficialStampUrl(pplInfo))}" alt="Cop PPL" style="max-height:64px;max-width:210px;object-fit:contain;mix-blend-mode:multiply;">` : ''}
                        </div>
                        <strong style="font-size:12px;color:#9a6700;text-transform:uppercase;">🏅 ${esc(pplInfo?.full_name || 'DISAHKAN PPL')}</strong>
                        <span style="font-size:11px;color:#475569;margin-left:8px;">Tarikh: <strong>${esc(formatDateMY(pplMeta.ppl_verified_at))}</strong></span>
                        ${pplMeta.ppl_comment ? `<div style="font-size:11px;color:#334155;margin-top:2px;">Ulasan PPL: ${esc(pplMeta.ppl_comment)}</div>` : ''}
                    </td>
                </tr>
            </table>
        ` : '';

        // FORMAT RASMI BELAKANG WIM TEKNIKAL / UMUM TEKNIKAL / OA (PP & PPD):
        if (isPpPpdStream && umumType === 'OA') {
            const pctFormatted = pct !== null ? Number(pct.toFixed(1)) : null;
            return `
                ${renderRunningHeader(exam.paper_code || '-', pageNo, totalPages, true, exam)}

                <table class="ilkbs-tbl" style="margin-top:8px;">
                    <tr>
                        <td style="width:40%;padding:12px 10px;">
                            <strong>MARKAH KESELURUHAN /</strong> <em style="font-weight:400;">TOTAL MARK</em>
                        </td>
                        <td colspan="2" style="text-align:center;padding:12px 10px;font-size:15px;">
                            ${isGraded
                                ? `<strong style="color:#dc2626;font-size:18px;border-bottom:2px solid #dc2626;padding:0 10px;">${pctFormatted} %</strong>`
                                : `_____________ <strong style="font-size:16px;">%</strong>`
                            }
                        </td>
                    </tr>
                    <tr>
                        <td><strong>* KEPUTUSAN /</strong> <em style="font-weight:400;">RESULT</em></td>
                        <td style="width:30%;text-align:center;font-weight:700;">
                            ${isGraded && passed ? wrapRedHandOval('LULUS') : 'LULUS'}
                        </td>
                        <td style="width:30%;text-align:center;font-weight:700;">
                            ${isGraded && !passed ? wrapRedHandOval('GAGAL') : 'GAGAL'}
                        </td>
                    </tr>
                    <tr>
                        <td style="height:125px;vertical-align:middle;">
                            <span style="text-decoration:underline;font-weight:700;">PENGAJAR (P) / PEGAWAI PENILAI (PP)</span> <strong>:</strong><br><br>
                            <strong>NAMA DAN TANDATANGAN /</strong><br>
                            <em style="font-weight:400;">NAME AND SIGNATURE</em>
                        </td>
                        <td colspan="2" style="vertical-align:bottom;padding:12px;">
                            ${renderOfficerSignAndStampHtml(ps, 'PEGAWAI PENILAI (PP)', '#1e3a8a')}
                        </td>
                    </tr>
                    <tr>
                        <td>
                            <strong>TARIKH SEMAKAN /</strong><br>
                            <em style="font-weight:400;">MARKING DATE</em>
                        </td>
                        <td colspan="2" style="font-weight:700;">${sub?.ps_verified_at ? esc(formatDateMY(sub.ps_verified_at)) : ''}</td>
                    </tr>
                    <tr>
                        <td><strong>* ULASAN /</strong> <em style="font-weight:400;">COMMENT</em></td>
                        <td colspan="2" style="text-align:center;font-weight:700;">
                            ${isUlang ? wrapRedHandOval('ULANG NILAI') : 'ULANG NILAI'}
                            <span style="margin:0 8px;">/</span>
                            ${isMin ? wrapRedHandOval('MINIMUM LULUS') : 'MINIMUM LULUS'}
                            ${(cleanPsComment && !['LULUS', 'GAGAL', 'ULANG NILAI', 'MINIMUM LULUS'].includes(cleanPsComment.toUpperCase()))
                                ? `<div style="font-size:11.5px;color:#1e3a8a;margin-top:4px;">${esc(cleanPsComment)}</div>`
                                : ''}
                        </td>
                    </tr>
                    <tr>
                        <td style="height:125px;vertical-align:middle;">
                            <span style="text-decoration:underline;font-weight:700;">PEGAWAI PENGESAH DALAMAN (PPD)</span> <strong>:</strong><br><br>
                            <strong>NAMA DAN TANDATANGAN /</strong><br>
                            <em style="font-weight:400;">NAME AND SIGNATURE</em>
                        </td>
                        <td colspan="2" style="vertical-align:bottom;padding:12px;">
                            ${renderOfficerSignAndStampHtml(pvs, 'PEGAWAI PENGESAH DALAMAN (PPD)', '#065f46')}
                        </td>
                    </tr>
                    <tr>
                        <td>
                            <strong>TARIKH PENGESAHAN /</strong><br>
                            <em style="font-weight:400;">VALIDATION DATE</em>
                        </td>
                        <td colspan="2" style="font-weight:700;">${sub?.pvs_verified_at ? esc(formatDateMY(sub.pvs_verified_at)) : ''}</td>
                    </tr>
                </table>
                <div style="font-size:11px;font-style:italic;margin-top:6px;color:#000;">Note: Circle on the marked (*)</div>
                ${pplStampBoxHtml}
                ${renderFooter('Versi 3.1 (2026)', exam)}
            `;
        }

        // FORMAT BELAKANG KUIZ & KERTAS TUGASAN AKHIR SUBJEK UMUM (PS & PVS):
        if (umumType === 'KUIZ' || umumType === 'OA') {
            return `
                ${renderRunningHeader(exam.paper_code || '-', pageNo, totalPages, true, exam)}

                <table class="ilkbs-tbl" style="margin-top:8px;">
                    <tr>
                        <td style="width:42%;padding:12px 10px;">
                            <strong>MARKAH KESELURUHAN /</strong><br>
                            <em style="font-weight:400;">TOTAL MARK</em>
                        </td>
                        <td style="text-align:center;padding:12px 10px;font-size:15px;">
                            ${isGraded
                                ? `<strong style="color:#dc2626;font-size:18px;border-bottom:2px solid #dc2626;padding:0 10px;">${pct} %</strong>`
                                : `_____________ <strong style="font-size:16px;">%</strong>`
                            }
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:12px 10px;">
                            <strong>${umumType === 'OA' ? `*ULASAN ${rolePair.stage1Code} / ` : `ULASAN ${rolePair.stage1Code} / `}</strong><em style="font-weight:400;">COMMENT</em><br>
                            <em style="font-size:11px;font-weight:400;">* Jika perlu / If necessary</em>
                        </td>
                        <td style="padding:10px 12px;min-height:46px;font-weight:700;color:#1e3a8a;">
                            ${cleanPsComment ? esc(cleanPsComment) : ''}
                        </td>
                    </tr>
                    <tr>
                        <td style="height:125px;vertical-align:middle;">
                            <strong>${isPpPpdStream ? 'PEGAWAI PENILAI (PP) :' : 'PENGAJAR SUBJEK (PS) :'}</strong><br><br>
                            <strong>NAMA DAN TANDATANGAN /</strong><br>
                            <em style="font-weight:400;">NAME AND SIGNATURE</em>
                        </td>
                        <td style="vertical-align:bottom;padding:12px;">
                            ${renderOfficerSignAndStampHtml(ps, isPpPpdStream ? 'PEGAWAI PENILAI (PP)' : 'PENGAJAR SUBJEK (PS)', '#1e3a8a')}
                        </td>
                    </tr>
                    <tr>
                        <td>
                            <strong>TARIKH SEMAKAN /</strong><br>
                            <em style="font-weight:400;">MARKING DATE</em>
                        </td>
                        <td style="font-weight:700;">${sub?.ps_verified_at ? esc(formatDateMY(sub.ps_verified_at)) : ''}</td>
                    </tr>
                    <tr>
                        <td style="height:125px;vertical-align:middle;">
                            <strong>${isPpPpdStream ? 'PEGAWAI PENGESAH DALAMAN (PPD) :' : 'PEGAWAI VERIFIKASI SUBJEK (PVS) :'}</strong><br><br>
                            <strong>NAMA DAN TANDATANGAN /</strong><br>
                            <em style="font-weight:400;">NAME AND SIGNATURE</em>
                        </td>
                        <td style="vertical-align:bottom;padding:12px;">
                            ${renderOfficerSignAndStampHtml(pvs, isPpPpdStream ? 'PEGAWAI PENGESAH DALAMAN (PPD)' : 'PEGAWAI VERIFIKASI SUBJEK (PVS)', '#065f46')}
                        </td>
                    </tr>
                    <tr>
                        <td>
                            <strong>TARIKH PENGESAHAN /</strong><br>
                            <em style="font-weight:400;">VALIDATION DATE</em>
                        </td>
                        <td style="font-weight:700;">${sub?.pvs_verified_at ? esc(formatDateMY(sub.pvs_verified_at)) : ''}</td>
                    </tr>
                </table>
                ${renderFooter('Versi 3.1 (2026)', exam)}
            `;
        }

        // FORMAT BELAKANG UJIAN TEORI / PEPERIKSAAN AKHIR (TT 1 - Versi 3.1 2026):
        return `
            ${renderRunningHeader(exam.paper_code || '-', pageNo, totalPages, true, exam)}

            <table class="ilkbs-tbl" style="margin-top:8px;">
                <tr>
                    <td style="width:38%;padding:12px 10px;">
                        <strong>MARKAH KESELURUHAN /</strong><br>
                        <em style="font-weight:400;">TOTAL MARK</em>
                    </td>
                    <td colspan="2" style="text-align:center;padding:12px 10px;font-size:15px;">
                        ${isGraded
                            ? `<strong style="color:#dc2626;font-size:18px;border-bottom:2px solid #dc2626;padding:0 10px;">${pct} %</strong>`
                            : `_____________ <strong style="font-size:16px;">%</strong>`
                        }
                    </td>
                </tr>
                <tr>
                    <td><strong>* KEPUTUSAN /</strong> <em style="font-weight:400;">RESULT</em></td>
                    <td style="width:31%;text-align:center;font-weight:700;">
                        ${isGraded && passed ? wrapRedHandOval('LULUS') : 'LULUS'}
                    </td>
                    <td style="width:31%;text-align:center;font-weight:700;">
                        ${isGraded && !passed ? wrapRedHandOval('GAGAL') : 'GAGAL'}
                    </td>
                </tr>
                <tr>
                    <td style="height:130px;vertical-align:middle;">
                        <span style="text-decoration:underline;font-weight:700;">${isPpPpdStream ? 'PENGAJAR (P) / PEGAWAI PENILAI (PP)' : 'PENGAJAR SUBJEK (PS)'}</span> <strong>:</strong><br><br>
                        <strong>NAMA DAN TANDATANGAN /</strong><br>
                        <em style="font-weight:400;">NAME AND SIGNATURE</em>
                    </td>
                    <td colspan="2" style="vertical-align:bottom;padding:12px;">
                        ${renderOfficerSignAndStampHtml(ps, isPpPpdStream ? 'PEGAWAI PENILAI (PP)' : 'PENGAJAR SUBJEK (PS)', '#1e3a8a')}
                    </td>
                </tr>
                <tr>
                    <td>
                        <strong>TARIKH SEMAKAN /</strong><br>
                        <em style="font-weight:400;">MARKING DATE</em>
                    </td>
                    <td colspan="2" style="font-weight:700;">${sub?.ps_verified_at ? esc(formatDateMY(sub.ps_verified_at)) : ''}</td>
                </tr>
                <tr>
                    <td><strong>* ULASAN ${rolePair.stage1Code} /</strong> <em style="font-weight:400;">COMMENT</em></td>
                    <td colspan="2" style="text-align:center;font-weight:700;">
                        ${isUlang ? wrapRedHandOval('ULANG NILAI') : 'ULANG NILAI'}
                        <span style="margin:0 8px;">/</span>
                        ${isMin ? wrapRedHandOval('MINIMUM LULUS') : 'MINIMUM LULUS'}
                    </td>
                </tr>
                <tr>
                    <td style="height:130px;vertical-align:middle;">
                        <span style="text-decoration:underline;font-weight:700;">${isPpPpdStream ? 'PEGAWAI PENGESAH DALAMAN (PPD)' : 'PEGAWAI VERIFIKASI SUBJEK (PVS)'}</span> <strong>:</strong><br><br>
                        <strong>NAMA DAN TANDATANGAN /</strong><br>
                        <em style="font-weight:400;">NAME AND SIGNATURE</em>
                    </td>
                    <td colspan="2" style="vertical-align:bottom;padding:12px;">
                        ${renderOfficerSignAndStampHtml(pvs, isPpPpdStream ? 'PEGAWAI PENGESAH DALAMAN (PPD)' : 'PEGAWAI VERIFIKASI SUBJEK (PVS)', '#065f46')}
                    </td>
                </tr>
                <tr>
                    <td>
                        <strong>TARIKH PENGESAHAN /</strong><br>
                        <em style="font-weight:400;">VALIDATION DATE</em>
                    </td>
                    <td colspan="2" style="font-weight:700;">${sub?.pvs_verified_at ? esc(formatDateMY(sub.pvs_verified_at)) : ''}</td>
                </tr>
                <tr>
                    <td style="font-size:11px;font-style:italic;">Bulatkan pada yang bertanda (*)</td>
                    <td colspan="2"></td>
                </tr>
            </table>
            ${pplStampBoxHtml}
            ${renderFooter('Versi 3.1 (2026)', exam)}
        `;
    }

    return {
        VERSION,
        JPK_LOGO_URL,
        JPK_META_DELIM,
        TEMPLATE_LIST,
        countInlineBlanks,
        hasInlineBlanks,
        parseSavedBlanks,
        renderRichTextHtml,
        hasRichMedia,
        renderInlineBlanksHtml,
        encodeJpkSubModules,
        parseExamDurationFields,
        formatExamDurationLabel,
        extractTargetGroupIds,
        extractTargetGroupLabels,
        isExamTargetedAtGroup,
        isAntiCheatEnabled,
        buildUpdatedAntiCheatPayload,
        isAutoAiMarkingEnabled,
        buildUpdatedAutoAiMarkingPayload,
        getRubricScaleMode,
        getDefaultWim10Items,
        extractRubricScaleItems,
        computeRubricScaleSummary,
        parseRubricScaleScores,
        encodeRubricScaleRemark,
        renderOaRubricMatrixHtml,
        extractJpkMeta,
        getIlkbsUmumSubtype,
        getJpkPaperType,
        isJpkCoreAbilities,
        shouldSkipJpkAutoSection,
        hasBackCover,
        renderJpkLogoImgHtml,
        renderJpkPage2IntroHtml,
        injectPaperStyles,
        wrapRedHandOval,
        renderRunningHeader,
        renderFooter,
        renderEndOfPaperMarker,
        parseGoogleDriveUrl,
        extractKerjaReportFromAnswers,
        deriveDefaultChecklistGroup,
        renderJpkKerjaPage2Html,
        paginateKerjaIndicators,
        renderJpkKerjaChecklistSheetHtml,
        renderFrontCoverHtml,
        renderSectionHeaderHtml,
        renderBackCoverHtml,
        ROLE_CATALOG,
        cleanAssignedSubjects,
        extractOfficialStampUrl,
        renderOfficerSignAndStampHtml,
        packSubjectsWithRoleMeta,
        deriveLegacyBaseRole,
        unpackProfileRoles,
        getExamRolePair,
        isVerifierAssignedToGroup,
        isVerifierAssignedToExam,
        stripPplMetaFromComment,
        extractPplMeta,
        encodeCommentWithPplMeta
    };
})();
