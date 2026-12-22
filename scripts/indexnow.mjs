// IndexNow 알림 — seo/pages.json 의 push 전후를 비교해 바뀐 주소만 보낸다 (2026-12-23, PW 018).
// 사용: node scripts/indexnow.mjs <이전 커밋> [--dry]   (--dry 는 보낼 주소만 보여 주고 보내지 않는다)
// 비교할 이전 기록이 없으면 아무것도 보내지 않는다 (처음 넣는 push 에서 전체 주소를 보내지 않으려는 것).
// 열쇠는 원래 공개하는 값이다: public/9f5a055d1fc1d9a013ef04678a8c499d.txt
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const KEY = '9f5a055d1fc1d9a013ef04678a8c499d';
const HOST = 'motorrepair.co.kr';
const before = process.argv[2] ?? '';
const dry = process.argv.includes('--dry');

const now = JSON.parse(readFileSync('seo/pages.json', 'utf8'));
let prev = null;
if (/^[0-9a-f]{7,40}$/.test(before) && !/^0+$/.test(before)) {
  try {
    prev = JSON.parse(execFileSync('git', ['show', `${before}:seo/pages.json`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));
  } catch { /* 이전 커밋에 기록이 없다 */ }
}
if (!prev) {
  console.log('비교할 이전 기록이 없어 보내지 않음');
  process.exit(0);
}
const urlList = Object.keys(now).filter((u) => prev[u] !== now[u]);
console.log(`바뀐 주소 ${urlList.length}개`);
if (dry) urlList.forEach((u) => console.log(' ', decodeURI(u)));
if (!urlList.length || dry) process.exit(0);

const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `https://${HOST}/${KEY}.txt`, urlList }),
});
console.log(`IndexNow ${res.status}`);
if (res.status >= 400 && res.status !== 429) process.exitCode = 1;
