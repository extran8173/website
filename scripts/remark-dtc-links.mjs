// remark 플러그인 — 정비 사례 본문의 표준 고장코드(예: P0171)를 Every DTC 한국어 코드 페이지로 링크한다.
//  - Every DTC 에 실제로 있는 SAE 표준 코드만 (목록: src/data/everydtc-codes.json, scripts/everydtc.mjs 참조)
//  - 글마다 같은 코드는 처음 한 번만 링크
//  - 제목·기존 링크·코드 블록·컴포넌트(Figure 등) 안은 건드리지 않는다 — 캡션·alt 는 속성이라 원래 대상이 아니다
//  - 모양(색·크기)은 본문 기본 링크 스타일 그대로. 별도 장식 없음.
import { EVERYDTC_CODE_URL, readSnapshot, findCodes, DTC_RE } from './everydtc.mjs';

const SKIP = new Set([
  'link', 'linkReference', 'definition', 'heading', 'inlineCode', 'code',
  'mdxJsxFlowElement', 'mdxJsxTextElement', 'mdxFlowExpression', 'mdxTextExpression', 'mdxjsEsm',
  'html', 'yaml',
]);

export default function remarkDtcLinks() {
  const known = readSnapshot();
  return (tree, file) => {
    // 정비 사례 컬렉션 파일에만 적용
    const p = String(file?.path ?? file?.history?.[0] ?? '').replace(/\\/g, '/');
    if (!p.includes('/src/content/cases/')) return;
    if (known.size === 0) return;

    const linked = new Set();
    const walk = (node) => {
      if (!node.children) return;
      for (let i = 0; i < node.children.length; i++) {
        const child = node.children[i];
        if (SKIP.has(child.type)) continue;
        if (child.type === 'text') {
          const parts = splitText(child.value, known, linked);
          if (parts) {
            node.children.splice(i, 1, ...parts);
            i += parts.length - 1;
          }
          continue;
        }
        walk(child);
      }
    };
    walk(tree);
  };
}

/** 텍스트 하나를 [텍스트, 링크, 텍스트…]로 나눈다. 링크할 코드가 없으면 null. */
function splitText(value, known, linked) {
  if (findCodes(value, known).every((c) => linked.has(c))) return null;
  const out = [];
  let last = 0;
  for (const m of value.matchAll(DTC_RE)) {
    const code = m[1];
    if (linked.has(code) || findCodes(code, known).length === 0) continue;
    linked.add(code);
    if (m.index > last) out.push({ type: 'text', value: value.slice(last, m.index) });
    out.push({
      type: 'link',
      url: EVERYDTC_CODE_URL(code),
      title: null,
      data: { hProperties: { target: '_blank', rel: 'noopener' } },
      children: [{ type: 'text', value: code }],
    });
    last = m.index + code.length;
  }
  if (last < value.length) out.push({ type: 'text', value: value.slice(last) });
  return out;
}
