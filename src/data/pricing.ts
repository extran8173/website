// 정비 비용 — 단일 소스. /pricing/ 페이지와 /llms.txt 가 함께 import 한다.
// 원본: 모터리페어_AI팀/최종/2026-12-17_정비비용안내_v2.md (대표 결정 2026-12-16·17)
//       + 엔진오일 BMW 520d·520i (대표 확정 2026-12-22, 모터리페어_AI팀/원본/대표결정_정비비용.md). 오일 용량은 확인된 값이 없어 적지 않는다.
//       + 엔진오일 BMW 320d·530i·X5, 벤츠 E220d (대표 확정 2026-12-23). 오일 용량은 적지 않는다.
// ⚠️ 금액·기준·포함 내용·오일 브랜드·문구는 원본 그대로다. 대표 확인 없이 고치지 않는다.

export const vatNotice = '모든 금액은 부가세 별도입니다.';

export const priceRows = [
  { group: '오일류', item: '엔진오일 교환', basis: '미니, 엔진오일 4L 기준', price: '161,000원부터', includes: '엔진오일(독일 FUCHS TITAN) + 오일필터 + 에어클리너 + 기술료' },
  { group: '오일류', item: '엔진오일 교환', basis: 'BMW 520d', price: '181,000원부터', includes: '엔진오일(독일 FUCHS TITAN) + 오일필터 + 에어클리너 + 기술료' },
  { group: '오일류', item: '엔진오일 교환', basis: 'BMW 520i', price: '178,000원부터', includes: '엔진오일(독일 FUCHS TITAN) + 오일필터 + 에어클리너 + 기술료' },
  { group: '오일류', item: '엔진오일 교환', basis: 'BMW 320d', price: '178,000원부터', includes: '엔진오일(독일 FUCHS TITAN) + 오일필터 + 에어클리너 + 기술료' },
  { group: '오일류', item: '엔진오일 교환', basis: 'BMW 530i', price: '178,000원부터', includes: '엔진오일(독일 FUCHS TITAN) + 오일필터 + 에어클리너 + 기술료' },
  { group: '오일류', item: '엔진오일 교환', basis: 'BMW X5', price: '201,000원부터', includes: '엔진오일(독일 FUCHS TITAN) + 오일필터 + 에어클리너 + 기술료' },
  { group: '오일류', item: '엔진오일 교환', basis: '벤츠 E220d', price: '211,000원부터', includes: '엔진오일(독일 FUCHS TITAN) + 오일필터 + 에어클리너 + 기술료' },
  { group: '오일류', item: '미션오일 교환', basis: 'BMW ZF 8단 기준', price: '400,000원', includes: 'ZF8 정품 오일팬 + ZF LIFEGUARD 미션오일 + 기술료' },
  { group: '오일류', item: '디퍼런셜 오일 교환', basis: 'BMW 5시리즈', price: '앞 디퍼 120,000원 / 뒤 디퍼 100,000원', includes: 'SHELL SPIRAX 디퍼런셜 오일' },
  { group: '오일류', item: '트랜스퍼케이스오일', basis: '—', price: '차종별 견적', includes: '—' },
  { group: '유체·냉각', item: '브레이크액 교환', basis: '—', price: '120,000원', includes: '벤츠 정품 브레이크액 (DOT4+ 스펙)' },
  { group: '유체·냉각', item: '냉각수(부동액) 교환', basis: '10L 교환 기준', price: '200,000원', includes: '장수명 부동액 + 미국 BG 장비 진공 순환 교환' },
  { group: '유체·냉각', item: '에어컨 냉매 충전', basis: '500g 기준', price: '85,000원부터', includes: '냉매 충전만 (누설·압력 점검은 별도)' },
  { group: '필터류', item: '에어컨 필터', basis: '—', price: '차종별 견적', includes: '—' },
  { group: '필터류', item: '연료 필터', basis: '—', price: '차종별 견적', includes: '—' },
  { group: '브레이크', item: '브레이크 패드 교환', basis: 'BMW 5시리즈, 앞 기준', price: '180,000원부터', includes: '애프터마켓 패드 + 마모센서 + 기술료' },
  { group: '브레이크', item: '브레이크 로터(디스크)', basis: '—', price: '차종별 견적', includes: '—' },
  { group: '벨트·펌프', item: '구동벨트', basis: '—', price: '차종별 견적', includes: '—' },
  { group: '벨트·펌프', item: '타이밍벨트', basis: '—', price: '차종별 견적', includes: '—' },
  { group: '벨트·펌프', item: '워터펌프', basis: '—', price: '차종별 견적', includes: '—' },
  { group: '벨트·펌프', item: '써머스탯', basis: '—', price: '차종별 견적', includes: '—' },
] as const;

/** 표 아래 안내 한 줄 — 페이지와 llms.txt 에 함께 나온다 (2026-12-22) */
export const engineOilNote = 'BMW 520d·520i 엔진오일 교환 금액은 연식·엔진에 따라 달라질 수 있습니다.';

export const fluids = [
  '기본 엔진오일: 독일 FUCHS TITAN',
  'ZF 8단 미션오일: ZF LIFEGUARD',
  '디퍼런셜 오일: SHELL SPIRAX',
  '브레이크액: 벤츠 정품 DOT4+ 스펙',
] as const;

export const diagnosisFee = '고장 진단비: 차종·증상별 상담 후 안내';

