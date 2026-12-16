// 빌드 후처리 — Pretendard 서브셋 @font-face 를 페이지마다 <head> 에 인라인한다 (2026-12-16).
//
// 왜: 외부 CSS(/fonts/pretendard/pretendard-1.3.9-subset.css, 368규칙·200KB)는 렌더링을 막는다.
//     페이지 HTML 에 들어 있는 글자가 속한 조각의 규칙만 골라 <style> 로 넣으면
//     요청이 하나 줄고(렌더링 차단 없음), 첫 그림부터 웹폰트 규칙이 있어 글자 모양이 그대로다.
//
// 규칙:
//  - 글자 수집 범위는 HTML 파일 전체(본문·속성·인라인 CSS 의 content 문자열 포함)다.
//    넉넉하게 잡아도 브라우저는 실제로 그 굵기·글자가 화면에 쓰일 때만 파일을 받는다.
//  - 조각이 하나라도 필요하면 네 굵기(300·400·600·700) 규칙을 모두 넣는다 —
//    빌드 때는 어떤 글자가 어떤 굵기로 쓰이는지 알 수 없기 때문이다.
//  - ⚠️ JS 가 HTML 에 없는 새 글자를 화면에 넣으면 그 글자는 시스템 글꼴로 보인다.
//    그런 기능을 추가하면 이 스크립트에 글자를 보태야 한다 (2026-12 기준 해당 없음: aria-label 만 바꿈).
//  - 개발 서버(astro dev)는 이 단계를 거치지 않는다 — BaseLayout 의 <link> 로 전체 CSS 를 그대로 쓴다.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const FONT_CSS_HREF = '/fonts/pretendard/pretendard-1.3.9-subset.css';
const LINK_RE = new RegExp(`<link rel="stylesheet" href="${FONT_CSS_HREF.replace(/[.]/g, '\\.')}"\\s*/?>`);

function parseRules(css) {
  return [...css.matchAll(/@font-face\{[^}]*\}/g)].map((m) => {
    const rule = m[0];
    const range = /unicode-range:([^}]+)\}/.exec(rule)[1];
    const ranges = range.split(',').map((s) => {
      const [a, b] = s.trim().slice(2).split('-');
      return [parseInt(a, 16), parseInt(b ?? a, 16)];
    });
    return { rule, ranges };
  });
}

const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0', middot: '·', rarr: '→', larr: '←', ndash: '–', mdash: '—', hellip: '…', copy: '©', times: '×' };
const decodeEntities = (s) =>
  s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/gi, (m, n) => NAMED[n.toLowerCase()] ?? m);

function* htmlFiles(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* htmlFiles(p);
    else if (e.name.endsWith('.html')) yield p;
  }
}

export default function inlineFontCss() {
  return {
    name: 'inline-font-css',
    hooks: {
      'astro:build:done': ({ dir, logger }) => {
        const out = fileURLToPath(dir);
        const rules = parseRules(fs.readFileSync(path.join(out, FONT_CSS_HREF), 'utf8'));
        let pages = 0;
        let maxRules = 0;
        for (const file of htmlFiles(out)) {
          const html = fs.readFileSync(file, 'utf8');
          if (!LINK_RE.test(html)) continue;
          const codes = new Set([...decodeEntities(html)].map((c) => c.codePointAt(0)));
          const picked = rules.filter((r) => r.ranges.some(([a, b]) => [...codes].some((c) => c >= a && c <= b)));
          const style = `<style>${picked.map((r) => r.rule).join('')}</style>`;
          fs.writeFileSync(file, html.replace(LINK_RE, () => style));
          pages++;
          maxRules = Math.max(maxRules, picked.length);
        }
        logger.info(`Pretendard @font-face 인라인: ${pages}개 페이지 (페이지당 최대 ${maxRules}/${rules.length}규칙)`);
      },
    },
  };
}
