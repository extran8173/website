// 빌드 전 단계 — 고장코드 ↔ 정비 사례 연결표(case-links.json)를 만든다. `npm run build` 가 astro build 앞에서 실행한다.
//
// 1. C:\everydtc 가 있으면 표준 코드 목록 사본(src/data/everydtc-codes.json)을 새로 고친다.
//    증상 페이지 제목·주소 사본(src/data/everydtc-symptoms.json)도 같은 방식으로 새로 고친다.
//    없으면(Cloudflare 빌드 서버) 커밋된 사본을 그대로 쓴다.
// 2. 정비 사례 글(src/content/cases/*/index.mdx)에서 Every DTC 에 있는 표준 코드를 찾아
//    public/data/case-links.json 에 쓴다 → https://motorrepair.co.kr/data/case-links.json
//    형식: [{ code, cases: [{ title, url, date, vehicle }] }]  (코드 오름차순, 사례 최신순)
// 3. C:\everydtc 가 있으면 같은 파일을 C:\everydtc\src\data\case-links.json 에도 복사한다.
//
// 내용이 같으면 파일을 다시 쓰지 않는다(불필요한 변경 방지). 시각 같은 매번 바뀌는 값은 넣지 않는다.
import fs from 'node:fs';
import path from 'node:path';
import { SNAPSHOT, everydtcDir, readCodesFromEverydtc, readSnapshot, findCodes } from './everydtc.mjs';

const SITE = 'https://motorrepair.co.kr'; // astro.config.mjs 의 site 와 같은 값
const CASES = 'src/content/cases';
const OUT = 'public/data/case-links.json';
const SYMPTOMS = 'src/data/everydtc-symptoms.json';

const writeIfChanged = (file, text) => {
  if (fs.existsSync(file) && fs.readFileSync(file, 'utf8') === text) return false;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
  return true;
};

// ── 1. 코드 목록 사본 ─────────────────────────────────
const dir = everydtcDir();
const fresh = readCodesFromEverydtc(dir);
if (fresh) {
  const changed = writeIfChanged(SNAPSHOT, JSON.stringify({
    _note: 'Every DTC(https://ase.ai.kr)에 페이지가 있는 SAE 표준 고장코드 목록 사본. scripts/case-links.mjs 가 C:\\everydtc 데이터로 새로 고친다. 직접 고치지 말 것.',
    codes: fresh,
  }, null, 1) + '\n');
  console.log(`[case-links] Every DTC 표준 코드 ${fresh.length}개${changed ? ' (사본 갱신)' : ''}`);
} else {
  console.log(`[case-links] ${dir} 없음 — 커밋된 코드 목록 사본 사용`);
}

// 증상 페이지 제목·주소 사본 — llms.txt 가 쓴다. 원본은 Every DTC 의 src/data/symptoms.ts (2026-12-23)
if (fresh) {
  const src = fs.readFileSync(path.join(dir, 'src', 'data', 'symptoms.ts'), 'utf8');
  const pages = [...src.matchAll(/^\s+slug: '([^']+)', h1: '([^']+)'/gm)].map(([, slug, title]) => ({ slug, title }));
  const total = (src.match(/^\s+slug: ['"`]/gm) ?? []).length; // 원본에 있는 개수 — 일부만 읽히면 빌드를 멈춘다
  if (pages.length === 0 || pages.length !== total) throw new Error(`[case-links] Every DTC 증상 페이지 ${total}개 중 ${pages.length}개만 읽었습니다`);
  const changed = writeIfChanged(SYMPTOMS, JSON.stringify({
    _note: 'Every DTC 한국어 증상 페이지의 제목과 주소 끝부분 사본. scripts/case-links.mjs 가 C:\\everydtc 데이터로 새로 고친다. 직접 고치지 말 것.',
    pages,
  }, null, 1) + '\n');
  console.log(`[case-links] Every DTC 증상 페이지 ${pages.length}개${changed ? ' (사본 갱신)' : ''}`);
}
const known = readSnapshot();
if (known.size === 0) throw new Error(`[case-links] 코드 목록이 비어 있습니다: ${SNAPSHOT}`);

// ── 2. 사례 글 스캔 ──────────────────────────────────
const field = (fm, key) => {
  const m = fm.match(new RegExp(`^${key}:\\s*(.*?)\\s*$`, 'm'));
  if (!m) return undefined;
  const v = m[1];
  if (v.startsWith('"')) { try { return JSON.parse(v); } catch { return v.slice(1, -1); } }
  if (v.startsWith("'")) return v.slice(1, -1).replace(/''/g, "'");
  return v;
};

const byCode = new Map();
for (const d of fs.readdirSync(CASES)) {
  const file = path.join(CASES, d, 'index.mdx');
  if (!fs.existsSync(file)) continue;
  const src = fs.readFileSync(file, 'utf8');
  const fm = src.split(/^---\s*$/m)[1] ?? '';
  const slug = field(fm, 'slug');
  const date = fm.match(/^date:\s*["']?(\d{4}-\d{2}-\d{2})/m)?.[1];
  if (!slug || !date) continue;
  // import 줄(사진 경로)은 빼고 프론트매터·본문·캡션 전체에서 찾는다
  const text = src.split('\n').filter((l) => !/^import\s/.test(l)).join('\n');
  const codes = findCodes(text, known);
  if (codes.length === 0) continue;
  const entry = {
    title: field(fm, 'title'),
    url: new URL(`/${slug}/`, SITE).href, // canonical 과 같은 방식(한글 슬러그는 퍼센트 인코딩)
    date,
    vehicle: field(fm, 'car_model'),
  };
  for (const c of codes) byCode.set(c, [...(byCode.get(c) ?? []), entry]);
}

const links = [...byCode]
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([code, cases]) => ({
    code,
    cases: cases.sort((a, b) => b.date.localeCompare(a.date) || a.url.localeCompare(b.url)),
  }));
const json = JSON.stringify(links, null, 1) + '\n';
writeIfChanged(OUT, json);
console.log(`[case-links] 코드 ${links.length}개 · 연결 ${links.reduce((n, l) => n + l.cases.length, 0)}건 → ${OUT}`);

// ── 3. Every DTC 쪽 복사 ─────────────────────────────
if (fresh) {
  const dest = path.join(dir, 'src', 'data', 'case-links.json');
  if (writeIfChanged(dest, json)) console.log(`[case-links] 복사 → ${dest}`);
}
