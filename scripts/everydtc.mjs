// Every DTC 연동 공통 — 고장코드 찾기·링크 주소·표준 코드 목록
// 쓰는 곳: scripts/remark-dtc-links.mjs(본문 링크) · scripts/case-links.mjs(case-links.json 생성)
//
// 링크 대상 = Every DTC 에 실제로 페이지가 있는 SAE 표준 코드만.
//  - 목록 원본: C:\everydtc 의 src/data/codes.json(maker 「공통」) + src/data/codes/*.json(표준 묶음).
//    제조사 묶음(codes/mfr/)은 넣지 않는다.
//  - Cloudflare 빌드 서버에는 C:\everydtc 가 없으므로 목록 사본을 src/data/everydtc-codes.json 에 커밋해 두고,
//    로컬 빌드 때마다 scripts/case-links.mjs 가 사본을 새로 고친다.
import fs from 'node:fs';
import path from 'node:path';

export const EVERYDTC_CODE_URL = (code) => `https://ase.ai.kr/ko/code/${code}`;
export const SNAPSHOT = 'src/data/everydtc-codes.json';

/** 표준 고장코드 모양 — 앞뒤가 영문·숫자에 붙어 있지 않은 P/B/C/U + 4자리(예: P0171, P0A80). */
export const DTC_RE = /(?<![A-Za-z0-9])([PBCU][0-9][0-9A-F]{3})(?![A-Za-z0-9])/g;

/**
 * SAE J2012 기준 공통(표준) 코드 범위 — 제조사 고유 범위(P1xxx·P30xx~P33xx·B1/B2·C1/C2·U1/U2)는 거른다.
 * Every DTC 목록에 있어도 이 범위 밖이면 링크하지 않는다(이중 안전장치).
 */
export const isGenericRange = (code) => /^(P0|P2|P34|[BCU]0|[BCU]3)/.test(code);

/** Every DTC 폴더 위치 — 환경변수 EVERYDTC_DIR, 없으면 이 저장소 옆의 everydtc(C:\everydtc). */
export const everydtcDir = () => process.env.EVERYDTC_DIR || path.resolve(process.cwd(), '..', 'everydtc');

/** C:\everydtc 데이터에서 표준 코드 목록을 읽는다. 폴더가 없으면 null. */
export function readCodesFromEverydtc(dir = everydtcDir()) {
  const data = path.join(dir, 'src', 'data');
  if (!fs.existsSync(path.join(data, 'codes.json'))) return null;
  const set = new Set();
  for (const c of JSON.parse(fs.readFileSync(path.join(data, 'codes.json'), 'utf8')).codes ?? []) {
    if (c.maker === '공통') set.add(c.code);
  }
  const batchDir = path.join(data, 'codes');
  for (const f of fs.readdirSync(batchDir)) {
    if (!f.endsWith('.json')) continue; // mfr/ 폴더는 여기서 걸러진다
    for (const c of JSON.parse(fs.readFileSync(path.join(batchDir, f), 'utf8'))) set.add(c.code);
  }
  return [...set].filter(isGenericRange).sort();
}

/** 커밋된 사본에서 코드 목록을 읽는다. */
export function readSnapshot() {
  try {
    return new Set(JSON.parse(fs.readFileSync(SNAPSHOT, 'utf8')).codes);
  } catch {
    return new Set();
  }
}

/** 문자열에서 링크 대상 코드를 처음 나온 순서대로(중복 없이)뽑는다. */
export function findCodes(text, known) {
  const out = [];
  for (const m of text.matchAll(DTC_RE)) {
    const c = m[1];
    if (known.has(c) && isGenericRange(c) && !out.includes(c)) out.push(c);
  }
  return out;
}
