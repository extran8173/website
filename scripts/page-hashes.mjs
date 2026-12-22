// 빌드 후처리 — 새 글 알림(IndexNow)용 주소별 본문 지문 기록 (2026-12-23, PW 018. Every DTC 의 integrations/seo.mjs 방식).
//
// 사이트맵에 든 주소마다 본문(<main>)·title·description 의 지문을 seo/pages.json 에 적는다. 이 파일은 커밋한다.
// GitHub Actions(.github/workflows/indexnow.yml)가 push 전후의 이 파일을 비교해 바뀐 주소만 알린다.
// ⚠️ 발행·수정 때 seo/pages.json 을 함께 커밋하지 않으면 알림이 가지 않는다.
// 사이트맵의 lastmod 는 건드리지 않는다 (astro.config.mjs 의 규칙 그대로).
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const pick = (html, re) => (html.match(re) || [])[1] ?? '';

export default function pageHashes() {
  return {
    name: 'motorrepair-page-hashes',
    hooks: {
      'astro:build:done': ({ dir }) => {
        const out = fileURLToPath(dir);
        const store = fileURLToPath(new URL('../seo/pages.json', import.meta.url));
        const prev = fs.existsSync(store) ? JSON.parse(fs.readFileSync(store, 'utf8')) : {};
        const xml = fs.readFileSync(path.join(out, 'sitemap-0.xml'), 'utf8');
        const pages = {};
        for (const [, loc] of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
          const html = fs.readFileSync(path.join(out, decodeURIComponent(new URL(loc).pathname), 'index.html'), 'utf8');
          // 내용이 같아도 빌드 도구 때문에 바뀔 수 있는 값(astro 범위 표시, 이미지 파일 이름의 지문)은 뺀다
          const main = pick(html, /<main[^>]*>([\s\S]*?)<\/main>/)
            .replace(/ data-astro-cid-[a-z0-9]+(="[^"]*")?/g, '')
            .replace(/\/_astro\/[^"' ),]+/g, '');
          if (!main) throw new Error(`[page-hashes] <main> 을 못 찾음: ${loc}`);
          const title = pick(html, /<title>([^<]*)/);
          const description = pick(html, /<meta name="description" content="([^"]*)"/);
          pages[loc] = createHash('sha1').update([title, description, main].join('\n')).digest('hex').slice(0, 16);
        }
        const keys = Object.keys(pages).sort();
        fs.mkdirSync(path.dirname(store), { recursive: true });
        fs.writeFileSync(store, JSON.stringify(Object.fromEntries(keys.map((k) => [k, pages[k]])), null, 0).replace(/","/g, '",\n"') + '\n');
        console.log(`[page-hashes] 주소 ${keys.length} · 바뀐 주소 ${keys.filter((k) => prev[k] !== pages[k]).length}`);
      },
    },
  };
}
