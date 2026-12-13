/**
 * 네이버 세트 → naver-blog.txt (작성지침 §5 붙여넣기 형식, 2026-12-13 신설)
 *
 *   node .claude/skills/write-case/export-naver.mjs <slug> [--no-open]
 *
 * `src/content/cases/<slug>/_draft.json` 의 네이버 세트를 텍스트 파일로 낸다.
 * 저장 위치는 구글 드라이브 정비 폴더(`원고.txt` 와 같은 곳) — `sourceFolder`(「원2」)의 상위 폴더다.
 * 저장소에 두지 않는 이유: `src/content/cases/` 아래는 커밋 대상이다.
 *
 * 왜 채팅 코드블록이 아니라 파일인가 — 네이버 에디터가 목록 기호를 글머리 기호로 바꾸고,
 * 채팅 렌더링을 거치면 줄바꿈·공백이 흔들린다. 파일은 UTF-8 · CRLF 로 고정한다.
 *
 * 구역 순서는 고정이다. **본문 구역이 맨 마지막**이어야 사용자가 본문 첫 줄부터
 * 파일 끝까지 드래그해 한 번에 복사할 수 있다.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';

export const BODY_HEADER = '===== 본문 (여기부터 아래 전체 복사) =====';
const header = (name) => `===== ${name} =====`;

/** 한 줄 한 문장 — 마침표·물음표·느낌표 뒤 공백에서 나눈다. 말줄임표(..)와 소수점(2.2D)은 나누지 않는다. */
export function splitSentences(text) {
  return String(text ?? '')
    .trim()
    .split(/(?<=(?<!\.)[.?!])\s+(?=\S)/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** FAQ 블록 — Q 줄과 A 줄은 붙여 쓰고, A 의 두 번째 문장부터 다음 줄. Q/A 묶음 사이는 빈 줄. */
export function buildFaqBlock(faq) {
  const items = (Array.isArray(faq) ? faq : []).map(({ q, a }) => {
    const [first = '', ...rest] = splitSentences(a);
    return [`Q. ${String(q ?? '').trim()}`, `A. ${first}`, ...rest].join('\n');
  });
  return ['FAQ', '', items.join('\n\n')].join('\n');
}

/**
 * 해시태그 줄 — 네이버 태그칸은 여러 개를 한 번에 붙여넣을 수 없다.
 * 본문 마지막 줄의 해시태그를 네이버가 태그로 자동 등록한다.
 */
export function buildHashtagLine(tags) {
  return (Array.isArray(tags) ? tags : []).map((t) => `#${String(t).trim()}`).join(' ');
}

/** 붙여넣을 본문 구역 — 본문 + FAQ + 해시태그 줄(맨 마지막). 형식 검사(check-manuscript)도 이 결과를 본다. */
export function buildBodyBlock(naver) {
  const body = String(naver?.body ?? '')
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  const parts = [body, buildFaqBlock(naver?.faq)];
  const hashtags = buildHashtagLine(naver?.tags);
  if (hashtags) parts.push(hashtags);
  return parts.join('\n\n');
}

export function buildNaverText(draft) {
  const n = draft.naver ?? {};
  const sections = [
    [header('제목'), n.title],
    [header('SEO 제목 / 메타 디스크립션'), `${String(n.seoTitle ?? '').trim()}\n${String(n.metaDescription ?? '').trim()}`],
    [header('태그 (참고용)'), (n.tags ?? []).join(', ')],
    [BODY_HEADER, buildBodyBlock(n)],
  ];
  return sections.map(([h, v]) => `${h}\n${String(v ?? '').trim()}`).join('\n\n') + '\n';
}

/** 「원2」의 상위 = 정비 폴더 */
export function jobFolder(draft) {
  const src = draft.sourceFolder;
  if (!src) throw new Error('_draft.json 에 sourceFolder 가 없습니다');
  const dir = path.basename(src) === '원2' ? path.dirname(src) : src;
  if (!fs.existsSync(dir)) throw new Error(`정비 폴더가 없습니다(구글 드라이브 동기화 확인): ${dir}`);
  return dir;
}

// ── CLI ─────────────────────────────────────────────────
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const args = process.argv.slice(2);
  const slug = args.find((a) => !a.startsWith('--'));
  if (!slug) {
    console.error('사용법: export-naver.mjs <slug> [--no-open]');
    process.exit(1);
  }
  const file = path.resolve('src/content/cases', slug, '_draft.json');
  if (!fs.existsSync(file)) {
    console.error(`_draft.json 이 없습니다: ${file}`);
    process.exit(1);
  }
  const draft = JSON.parse(fs.readFileSync(file, 'utf8'));
  const out = path.join(jobFolder(draft), 'naver-blog.txt');
  fs.writeFileSync(out, buildNaverText(draft).replace(/\n/g, '\r\n'), 'utf8');
  console.log(`naver-blog.txt 저장 → ${out}`);
  if (!args.includes('--no-open')) {
    spawn('notepad.exe', [out], { detached: true, stdio: 'ignore' }).unref();
    console.log('메모장으로 열었습니다.');
  }
}
