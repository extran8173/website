/**
 * Every DTC — 모터리페어가 운영하는 고장코드 사전 사이트 (https://ase.ai.kr)
 *
 * 쓰는 곳: 푸터 「운영 서비스」 한 줄 · 메인 JSON-LD(WebSite 노드) · 정비 사례 본문 고장코드 링크
 * (본문 링크 주소는 빌드 단계 스크립트가 쓰므로 scripts/everydtc.mjs 에도 같은 값이 있다 — 바꿀 때 함께 바꾼다.)
 */
export const everyDtc = {
  name: 'Every DTC',
  /** 사이트 루트 — JSON-LD url */
  url: 'https://ase.ai.kr',
  /** Every DTC 쪽 영어(기본) WebSite @id 와 같은 값 (C:\everydtc src/layouts/Base.astro) */
  websiteId: 'https://ase.ai.kr/#website',
  /** 푸터 링크 — 한국어 첫 화면 */
  homeKo: 'https://ase.ai.kr/ko/',
} as const;
