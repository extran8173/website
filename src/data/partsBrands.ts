// 사용하는 부품 브랜드 — 분야별 목록. 오일은 넣지 않는다 (대표 결정 2026-12-24, 시안)
// ⚠️ 실제로 사서 쓰는 브랜드만 남긴다. 쓰지 않는 브랜드는 줄을 지운다(대표 확인 전 시안에는 58개가 모두 들어 있다).
// 로고: src/assets/brands/{id}.svg(또는 png, webp)를 넣으면 글자 대신 로고가 나온다. 파일이 없으면 이름을 글자로 보여 준다.
export interface PartsBrand { id: string; name: string; ko: string }
export interface PartsGroup { h: string; what: string; brands: PartsBrand[] }
const b = (id: string, name: string, ko: string): PartsBrand => ({ id, name, ko });

export const partsGroups: PartsGroup[] = [
  { h: '하체 · 조향', what: '로우암, 볼조인트, 타이로드, 마운트', brands: [
    b('lemforder', 'LEMFÖRDER', '램포더'), b('trw', 'TRW', '티알더블유'), b('meyle', 'MEYLE', '마일레'), b('febi', 'febi', '페비'), b('swag', 'SWAG', '스와그'), b('corteco', 'CORTECO', '코르테코')] },
  { h: '쇽업쇼바 · 에어 서스펜션', what: '쇽업쇼바, 에어스프링, 에어 컴프레서', brands: [
    b('sachs', 'SACHS', '작스'), b('bilstein', 'BILSTEIN', '빌스테인'), b('boge', 'BOGE', '보게'), b('kyb', 'KYB', '케이와이비'), b('koni', 'KONI', '코니'), b('eibach', 'EIBACH', '아이바흐'), b('arnott', 'ARNOTT', '아노트'), b('wabco', 'WABCO', '와브코'), b('amk', 'AMK', '에이엠케이'), b('vibracoustic', 'VIBRACOUSTIC', '비브라쿠스틱')] },
  { h: '브레이크', what: '패드, 디스크, 캘리퍼', brands: [
    b('ate', 'ATE', '아테'), b('brembo', 'BREMBO', '브렘보'), b('textar', 'TEXTAR', '텍스타'), b('pagid', 'PAGID', '파기드'), b('jurid', 'JURID', '유리드'), b('zimmermann', 'ZIMMERMANN', '짐머만')] },
  { h: '변속기 · 클러치 · 베어링', what: '미션 부품, 클러치, 휠베어링', brands: [
    b('zf', 'ZF', '제트에프'), b('schaeffler', 'SCHAEFFLER', '셰플러'), b('luk', 'LuK', '루크'), b('fag', 'FAG', '파그'), b('skf', 'SKF', '에스케이에프')] },
  { h: '벨트 · 타이밍', what: '타이밍벨트, 구동벨트, 텐셔너', brands: [
    b('ina', 'INA', '이나'), b('continental', 'CONTINENTAL', '콘티넨탈'), b('gates', 'GATES', '게이츠'), b('dayco', 'DAYCO', '데이코')] },
  { h: '엔진 · 가스켓', what: '엔진 내부 부품, 가스켓, 오일 씰', brands: [
    b('mahle', 'MAHLE', '말레'), b('kolbenschmidt', 'KOLBENSCHMIDT', '콜벤슈미트'), b('elring', 'ELRING', '엘링'), b('victorreinz', 'VICTOR REINZ', '빅터 라인츠')] },
  { h: '냉각 · 공조', what: '워터펌프, 써머스탯, 라디에이터, 호스', brands: [
    b('behr', 'BEHR', '베어'), b('pierburg', 'PIERBURG', '피어버그'), b('wahler', 'WAHLER', '발러'), b('graf', 'GRAF', '그라프'), b('saleri', 'SALERI', '살레리'), b('rein', 'REIN', '라인'), b('nissens', 'NISSENS', '니센스')] },
  { h: '필터', what: '오일필터, 에어클리너, 캐빈필터, 연료필터', brands: [
    b('mann', 'MANN-FILTER', '만필터'), b('hengst', 'HENGST', '헹스트'), b('knecht', 'KNECHT', '크네히트'), b('heidel', 'HEIDEL', '하이델')] },
  { h: '센서 · 점화 · 전기', what: '산소 센서, 점화 코일, 플러그, 스타터모터', brands: [
    b('bosch', 'BOSCH', '보쉬'), b('vdo', 'VDO', '브이디오'), b('hella', 'HELLA', '헬라'), b('valeo', 'VALEO', '발레오'), b('denso', 'DENSO', '덴소'), b('ngk', 'NGK', '엔지케이'), b('beru', 'BERU', '베루'), b('eldor', 'ELDOR', '엘도르'), b('delphi', 'DELPHI', '델파이')] },
  { h: '터보차저', what: '터보차저와 관련 부품', brands: [
    b('garrett', 'GARRETT', '가레트'), b('borgwarner', 'BORGWARNER', '보그워너'), b('ihi', 'IHI', '아이에이치아이'), b('mhi', 'MITSUBISHI', '미쓰비시')] },
  { h: '배터리', what: 'AGM 배터리', brands: [b('varta', 'VARTA', '바르타')] },
];

// 바탕색이 로고의 일부인 것 — 화면에서 살짝 작게 넣어 다른 로고와 무게를 맞춘다.
// (흰색으로만 받은 ZF·TRW·SKF 등은 흰 칸에 맞춰 먹색 한 가지로 바꿔 두었다)
export const boxedLogos = new Set(['ate', 'brembo', 'continental', 'denso', 'eibach', 'mann', 'meyle', 'pagid', 'swag', 'textar', 'victorreinz', 'bilstein']);

// 로고를 누르면 새 탭으로 여는 그 회사 공식 페이지 (대표 결정 2026-12-24). 주소를 확인하지 못한 브랜드는 넣지 않는다.
const zf = 'https://aftermarket.zf.com/en/brands';
const motorservice = 'https://www.ms-motorservice.com/int/en/company';
const mahle = 'https://www.mahle-aftermarket.com/eu/en/corporate-info/our-brands/';
const bilsteinGroup = 'https://www.bilsteingroup.com/en/';
export const brandSites: Record<string, string> = {
  lemforder: zf, trw: zf, sachs: zf, boge: zf, wabco: zf, zf,
  kolbenschmidt: motorservice, pierburg: motorservice,
  mahle, behr: mahle, knecht: mahle,
  febi: bilsteinGroup, swag: bilsteinGroup,
  meyle: 'https://www.meyle.com/en',
  corteco: 'https://corteco.com',
  bilstein: 'https://www.bilstein.com/en/products-and-services/',
  kyb: 'https://kyb-europe.com/',
  eibach: 'https://eibach.com/about',
  arnott: 'https://www.arnottsuspension.com/pages/products',
  vibracoustic: 'https://vibracoustic.com/en/company/',
  ate: 'https://www.ate-brakes.com/',
  brembo: 'https://www.brembo.com/',
  textar: 'https://tmdfriction.com/aftermarket/textar/',
  pagid: 'https://www.pagid.com/',
  jurid: 'https://www.drivparts.com/en-eu/brands/jurid.html',
  zimmermann: 'https://otto-zimmermann.de/en/company/about-us',
  schaeffler: 'https://vehiclelifetimesolutions.schaeffler.co.uk/en-gb',
  skf: 'https://www.skf.com/',
  continental: 'https://www.continental.com/en/',
  gates: 'https://www.gates.com/kr/en/industries/automotive.html',
  dayco: 'https://www.dayco.com/la-en/company/',
  elring: 'https://www.elring.us/',
  victorreinz: 'https://www.victorreinz.com/Products/',
  wahler: 'https://www.filcom-technik.de/en/wahler',
  nissens: 'https://nissens.com/nissens-automotive',
  mann: 'https://www.mann-filter.com/',
  hengst: 'https://www.hengst.com/en/company',
  bosch: 'https://www.bosch.com/',
  vdo: 'https://www.vdo.com/',
  hella: 'https://hella.com/hella-us/en',
  valeo: 'https://www.valeoservice.com/en-com/about-us',
  denso: 'https://www.denso-am.eu/about',
  ngk: 'https://ngkntk.com/products/ngk-ignition-parts/',
  delphi: 'https://www.delphiautoparts.com/en-gb/newsroom/news/article/2022/11/16/borgwarner-presents-new-products-for-the-aftermarket-at-automechanika-frankfurt-2022',
  garrett: 'https://www.garrettmotion.com/news/',
  borgwarner: 'https://www.borgwarner.com/en/aftermarket',
  ihi: 'https://www.ihi.co.jp/',
  mhi: 'https://www.mhi.com/group/mtee/company',
  varta: 'https://www.varta-automotive.com/en-gb/about-us',
};
