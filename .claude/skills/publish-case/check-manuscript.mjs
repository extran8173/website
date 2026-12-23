/**
 * 원고 자체 점검 — 세는 것만 한다 (설계문서 §9)
 *
 *   node .claude/skills/publish-case/check-manuscript.mjs <slug>
 *
 * `src/content/cases/<slug>/_draft.json` 을 읽어 기계적으로 검사한다.
 * **판단이 필요한 것(문체·사실 근거)은 여기서 하지 않는다** — 근거 대조표는 스킬이 만든다.
 * 이 스크립트의 존재 이유는 "지키려 노력했다"를 "세어서 확인했다"로 바꾸는 것이다.
 *
 * 종료 코드 — 0: 통과(경고는 있을 수 있음) / 1: FAIL 있음
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildBodyBlock } from '../write-case/export-naver.mjs';

const BANNED = [
  '말끔히', '완벽히', '완연히', '확실히', '새 차처럼', '걱정 없이',
  '최상의', '최고의', '제일', '정확한', '완전히 사라지', '되찾아진',
];

// 진단 장비 실명 — 2026-09-15 부터 전 채널·전 필드 금지 (작성지침 §7)
const SCANNER_NAMES = ['ISTA', 'Xentry', 'XENTRY', 'ODIS', 'VCDS', 'PIWIS', 'Picoscope'];

// 감상·추임새 — 차량 상태와 작업 사실만 쓴다 (작성지침 §2, 2026-09-15 신설)
const FILLER = [
  '지켜볼 내용이 제법 많', '제법 많습니다', '만만치 않', '쉽지 않은 작업',
  '다행입니다', '듯싶군요',
];
const FILLER_ENDING = /[가-힣]군요/g; // 감탄조 어미 전반

// 모호·구어 표현 — 정비 공정은 행위 이름으로 적는다 (작성지침 §7 전문 표현 규칙, 2026-10-18 신설)
// [찾을 표현, 권하는 표현] — warn 으로만 낸다. 원리 설명에서는 자연스러운 경우가 있어
// 기계가 단정하지 않고 사람이 문맥을 보고 판단한다.
const VAGUE = [
  ['눈으로 살펴', '육안 점검합니다'],
  ['살펴봅니다', '점검합니다'],
  ['훑어', '스캔해 / 전 모듈 점검으로'],
  ['가려냅니다', '모듈을 확인합니다'],
  ['들여다봅', '세부 항목을 확인합니다'],
  ['되살', '리빌드로 처리했습니다'],
  ['읽습니다', '측정합니다'],
  ['잡습니다', '설정합니다'],
  ['드러나', '노출됩니다'],
  ['해 둡니다', '설정합니다 / 고정합니다'],
  ['놓고 봅니다', '대조해 확인합니다'],
  ['체크', '점검 / 확인 / 측정'],
  ['안정화했', '리빌드로 처리했습니다'],
];

// 캡션·시그니처는 이 검사에서 뺀다 — 해요체와 브랜드 보이스를 그대로 두기로 했다(작성지침 §7).
const SIGNATURE = [
  '오늘도 담담하게 정비의 진도를 나가게 됩니다',
  '워크베이에 차량을 안착시킨 후 루틴이죠',
  '어제와 같이..',
];
/** 정비 공정 서술만 남긴다 — Figure 태그(alt·캡션)와 시그니처 문장을 제거한다. */
function proseOnly(text) {
  let t = String(text ?? '').replace(/<Figure[\s\S]*?\/>/g, '');
  for (const s of SIGNATURE) t = t.split(s).join('');
  return t;
}

// 서비스 지역 — 이 밖의 지역명은 쓰지 않는다 (CLAUDE.md)
const FORBIDDEN_REGIONS = ['충주', '제천', '원주', '음성'];

const PLATE = /\d{2,3}\s?[가-힣]\s?\d{4}/g;
const VIN = /\b[A-HJ-NPR-Z0-9]{17}\b/g;

const countNoSpace = (s) => String(s ?? '').replace(/\s/g, '').length;

/** 검사 결과 한 줄. level: pass | warn | fail */
const row = (level, label, value, note = '') => ({ level, label, value, note });

// 네이버 형식 (작성지침 §5 붙여넣기 형식)
const LIST_MARK = /^\s*(?:[-*•>#]|\d+[.)]\s)/; // 줄 첫머리 목록·인용·제목 기호
const LIST_TAG = /<\/?(?:ul|ol|li)\b/i;
// 한 줄에 두 문장 — 문장부호 뒤 공백 다음에 글이 이어진다. 말줄임표(..)·소수점(2.2D)은 제외
const TWO_SENTENCES = /(?<!\.)[.?!](?!\.)\s+\S/;
const TAG_OK = /^[가-힣A-Za-z0-9]+$/; // 네이버 태그 — 한글·영문·숫자만
const HASHTAG_LINE = /^#[^\s#]+(?: #[^\s#]+)*$/; // 본문 마지막 줄 "#태그1 #태그2 …"

export function checkNaverFormat(block) {
  const problems = [];
  const lines = String(block ?? '').split(/\r?\n/);
  while (lines.length && lines[lines.length - 1].trim() === '') lines.pop();
  const last = lines.length - 1;
  const hasHashtagLine = last >= 0 && HASHTAG_LINE.test(lines[last].trim());
  if (!hasHashtagLine) problems.push('마지막 줄에 해시태그 줄 없음');
  lines.forEach((line, i) => {
      const at = `${i + 1}행`;
      if (i === last && hasHashtagLine) return; // 해시태그 줄은 "#" 기호 검사에서 예외
      const rest = line.replace(/^(Q|A)\.\s/, ''); // Q./A. 표기는 예외
      if (LIST_MARK.test(rest)) problems.push(`${at} 목록 기호`);
      if (line.includes('**')) problems.push(`${at} **`);
      if (LIST_TAG.test(line)) problems.push(`${at} 목록 태그`);
      if (TWO_SENTENCES.test(rest)) problems.push(`${at} 한 줄 두 문장: "${line.slice(0, 30)}…"`);
    });
  return problems.length === 0
    ? row('pass', '네이버 형식', '목록·기호 없음 · 한 줄 한 문장 · 해시태그 줄 있음')
    : row('fail', '네이버 형식', `${problems.length}건`, problems.join(' / '));
}

export function checkDraft(draft) {
  const out = [];
  const n = draft.naver ?? {};
  const a = draft.astro ?? {};
  const fm = a.frontmatter ?? {};
  const allText = [n.body, a.body, JSON.stringify(fm)].filter(Boolean).join('\n');

  // ── 세면 되는 것 ──
  const naverLen = countNoSpace(n.body);
  out.push(
    naverLen >= 1400 && naverLen <= 1700
      ? row('pass', '네이버 본문', `${naverLen.toLocaleString()}자 (공백 제외)`, '1,500자 내외 (1,400~1,700)')
      : row('fail', '네이버 본문', `${naverLen.toLocaleString()}자 (공백 제외)`, `1,400~1,700 범위 밖 — ${naverLen < 1400 ? '늘려야' : '줄여야'} 합니다`)
  );

  const desc = fm.description ?? '';
  out.push(
    desc.length <= 160
      ? row('pass', 'description', `${desc.length}자`, '160 이하')
      : row('fail', 'description', `${desc.length}자`, '160자 초과 — 스키마가 빌드를 막습니다')
  );

  for (const [label, faq] of [['FAQ (네이버)', n.faq], ['FAQ (Astro)', fm.faq]]) {
    const c = Array.isArray(faq) ? faq.length : 0;
    out.push(c === 3 ? row('pass', label, `${c}개`) : row('fail', label, `${c}개`, '정확히 3개여야 합니다'));
  }

  // 네이버 태그 — 최대 30개, 한글·영문·숫자만 (작성지침 §5, 2026-12-13 개정 — 이전에는 정확히 30개)
  // 특수문자·띄어쓰기가 든 태그는 네이버가 등록을 거부한다.
  const nTagList = Array.isArray(n.tags) ? n.tags.map(String) : [];
  const badTags = nTagList.filter((t) => !TAG_OK.test(t));
  const tagIssues = [
    ...(nTagList.length === 0 ? ['태그 없음'] : []),
    ...(nTagList.length > 30 ? ['30개 초과'] : []),
    ...(badTags.length ? [`특수문자·띄어쓰기: ${badTags.join(', ')}`] : []),
  ];
  out.push(
    tagIssues.length === 0
      ? row('pass', '태그 (네이버)', `${nTagList.length}개`, '30개 이하 · 한글·영문·숫자만')
      : row('fail', '태그 (네이버)', `${nTagList.length}개`, tagIssues.join(' / '))
  );

  const aTags = Array.isArray(fm.tags) ? fm.tags.length : 0;
  out.push(
    aTags >= 8 && aTags <= 10
      ? row('pass', '태그 (Astro)', `${aTags}개`, '8~10')
      : row('warn', '태그 (Astro)', `${aTags}개`, '8~10 권장')
  );

  // ── 금지어 — 경고만. 오탐이 잦아 기계적으로 막으면 경고 자체를 무시하게 된다 ──
  const hits = BANNED.filter((w) => allText.includes(w));
  out.push(hits.length === 0 ? row('pass', '금지어', '없음') : row('warn', '금지어', hits.join(', '), '문맥을 보고 판단하세요'));

  // ── 차량번호·VIN — 텍스트에는 절대 쓰지 않는다 ──
  const plates = [...new Set(allText.match(PLATE) ?? [])];
  const vins = [...new Set(allText.match(VIN) ?? [])];
  out.push(
    plates.length === 0 && vins.length === 0
      ? row('pass', '차량번호·VIN', '없음')
      : row('fail', '차량번호·VIN', [...plates, ...vins].join(', '), '텍스트에서 제거해야 합니다')
  );

  // ── 가게 이름 — 「모터리페어」로 붙여 쓴다 (2026-12-23 대표 지시, 작성지침 §5) ──
  const spaced = (JSON.stringify([n, a]).match(/모터\s+리페어/g) ?? []).length;
  out.push(
    spaced === 0
      ? row('pass', '가게 이름', '붙여 씀')
      : row('fail', '가게 이름', `띄어 쓴 곳 ${spaced}곳`, '「모터리페어」로 붙여 써야 합니다')
  );

  // ── 진단기 표기 — 2026-09-15 개정: 전 채널·전 필드에서 실명 금지 ──
  // 이전에는 Astro `diagnostic` 필드만 실명을 허용했다. 그 예외가 폐기되면서
  // 검사도 "본문만 경고"에서 "원고 전체를 FAIL"로 바뀌었다 (작성지침 §7).
  const scannerHits = SCANNER_NAMES.filter((s) => allText.includes(s));
  out.push(
    scannerHits.length === 0
      ? row('pass', '진단기 실명', '없음', '"스캐너 시스템" / "시스템 진단기"')
      : row('fail', '진단기 실명', scannerHits.join(', '), '본문·diagnostic·alt·캡션·태그 어디에도 쓰지 않습니다')
  );

  // ── 볼드 마크업 — 별표를 어디에도 쓰지 않는다 (작성지침 §2, 2026-09-15 신설) ──
  const starHits = [n.body, a.body].filter(Boolean).filter((t) => t.includes('*')).length;
  out.push(
    starHits === 0
      ? row('pass', '볼드 마크업', '없음', '강조는 문장 구성으로')
      : row('fail', '볼드 마크업', `${starHits}개 세트`, '별표(*)를 제거해야 합니다')
  );

  // ── 네이버 형식 — 붙여넣기 형식 (작성지침 §5, 2026-12-13 신설) ──
  // 네이버 에디터가 목록 기호를 글머리 기호로 바꾼다. naver-blog.txt 의 본문 구역과
  // 같은 결과(export-naver 의 buildBodyBlock)를 검사한다. Astro 본문은 대상이 아니다.
  out.push(checkNaverFormat(buildBodyBlock(n)));

  // ── 감상·추임새 — 차량 상태와 작업 사실만 쓴다 (작성지침 §2, 2026-09-15 신설) ──
  const bodyText = [n.body, a.body].filter(Boolean).join('\n');
  const fillerHits = [
    ...FILLER.filter((w) => bodyText.includes(w)),
    ...new Set(bodyText.match(FILLER_ENDING) ?? []),
  ];
  out.push(
    fillerHits.length === 0
      ? row('pass', '감상·추임새', '없음')
      : row('fail', '감상·추임새', [...new Set(fillerHits)].join(', '), '소감·감탄조를 빼고 사실만 남깁니다')
  );

  // ── 모호·구어 표현 — 정비 공정 서술에만 적용 (작성지침 §7, 2026-10-18 신설) ──
  // 캡션과 시그니처는 제외한다. 상태 묘사의 해요체와 브랜드 보이스는 그대로 두기로 했다.
  const prose = [proseOnly(n.body), proseOnly(a.body)].join('\n');
  const vagueHits = VAGUE.filter(([w]) => prose.includes(w));
  out.push(
    vagueHits.length === 0
      ? row('pass', '모호 표현', '없음', '행위는 행위 이름으로')
      : row(
          'warn',
          '모호 표현',
          vagueHits.map(([w, s]) => `${w} → ${s}`).join(' / '),
          '문맥을 보고 판단하세요'
        )
  );

  // ── 지역 ──
  const badRegions = FORBIDDEN_REGIONS.filter((r) => allText.includes(r));
  out.push(
    badRegions.length === 0
      ? row('pass', '지역 표기', '동탄·화성·오산·평택')
      : row('fail', '지역 표기', badRegions.join(', '), '서비스 지역 밖입니다')
  );

  // ── 부품 출처 표기 — 본문 근거가 있을 때만 남긴다 ──
  const parts = Array.isArray(fm.parts_used) ? fm.parts_used : [];
  const SRC_TAG = /\((순정|정품|OEM|OE|리빌트|재생|애프터[^)]*|제조사[^)]*)\)/;
  const tagged = parts.filter((p) => SRC_TAG.test(p));
  const grounded = /순정|정품|애프터|OEM|\bOE\b|리빌트|재생품|제조사 파츠/.test(a.body ?? '');
  if (tagged.length === 0) {
    out.push(row('pass', '부품 출처 표기', '없음'));
  } else if (grounded) {
    out.push(row('pass', '부품 출처 표기', `${tagged.length}건`, '본문에 근거 있음 — 유지'));
  } else {
    out.push(row('fail', '부품 출처 표기', tagged.join(', '), '본문에 언급이 없습니다 — 괄호를 떼세요'));
  }

  // ── 근거 대조표 집계 (표 자체는 스킬이 만든다) ──
  const ev = Array.isArray(draft.evidence) ? draft.evidence : [];
  if (ev.length > 0) {
    const unsourced = ev.filter((e) => !e.source);
    out.push(
      unsourced.length === 0
        ? row('pass', '근거 대조', `주장 ${ev.length}건 전부 출처 있음`)
        : row('warn', '근거 대조', `출처 없음 ${unsourced.length}건`, unsourced.map((e) => `"${e.claim}"`).join(' / '))
    );
  } else {
    out.push(row('warn', '근거 대조', '미작성', 'evidence 배열이 비어 있습니다'));
  }

  return out;
}

export function formatReport(rows) {
  const mark = { pass: '✓', warn: '⚠', fail: '✗' };
  const w = Math.max(...rows.map((r) => [...r.label].length));
  const lines = ['[자체 점검]'];
  for (const r of rows) {
    const pad = ' '.repeat(Math.max(0, w - [...r.label].length));
    lines.push(`  ${mark[r.level]} ${r.label}${pad}  ${r.value}${r.note ? `   ${r.note}` : ''}`);
  }
  const fails = rows.filter((r) => r.level === 'fail');
  const warns = rows.filter((r) => r.level === 'warn');
  lines.push('');
  lines.push(fails.length === 0 ? `통과 — 경고 ${warns.length}건` : `FAIL ${fails.length}건 — 고쳐서 다시 검사하세요`);
  return lines.join('\n');
}

// ── CLI ─────────────────────────────────────────────────
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const slug = process.argv[2];
  if (!slug) {
    console.error('사용법: check-manuscript.mjs <slug>');
    process.exit(1);
  }
  const file = path.resolve('src/content/cases', slug, '_draft.json');
  if (!fs.existsSync(file)) {
    console.error(`_draft.json 이 없습니다: ${file}`);
    process.exit(1);
  }
  const rows = checkDraft(JSON.parse(fs.readFileSync(file, 'utf8')));
  console.log(formatReport(rows));
  process.exit(rows.some((r) => r.level === 'fail') ? 1 : 0);
}
