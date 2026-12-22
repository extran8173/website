// ImageSlot 이미지 규칙 — ImageSlot.astro 와 첫 화면 preload(index.astro)가 함께 쓴다.
// preload 의 srcset 이 <img> 의 srcset 과 한 글자라도 다르면 브라우저가 같은 사진을 두 번 받는다.
// 그래서 폭·sizes·파일 탐지를 이 한 곳에서만 정한다.

import { getImage } from 'astro:assets';

// 실제 자산 자동 탐지 (빌드 타임). 파일이 없으면 undefined → ImageSlot 이 자리표시로 폴백.
const imageAssets = import.meta.glob<{ default: ImageMetadata }>(
  '/src/assets/site/*.{jpg,jpeg,png,webp,avif,JPG,JPEG,PNG,WEBP,AVIF}',
  { eager: true },
);

export const slotStem = (p: string) => (p.split('/').pop() ?? '').replace(/\.[^.]+$/, '');

export function findSlotImage(id: string): ImageMetadata | undefined {
  return Object.entries(imageAssets).find(([p]) => slotStem(p) === id)?.[1]?.default;
}

// cover(풀블리드 배경): 480·640 은 휴대폰용 작은 크기 — 작은 화면·저배율 기기가 큰 파일을 받지 않게 한다.
export const slotImageWidths = (cover: boolean) => (cover ? [480, 640, 768, 1280, 1920] : [480, 800, 1200]);
export const slotImageSizes = (cover: boolean) => (cover ? '100vw' : '(min-width: 835px) 50vw, 100vw');

// 첫 화면(LCP) 사진의 AVIF 판 — 같은 폭의 WebP 보다 약 30% 가볍다(2026-12-22). preload 와 <source> 가 함께 쓴다.
// AVIF 를 못 읽는 브라우저는 ImageSlot 의 <img>(WebP)를 그대로 받는다.
export const heroAvif = (src: ImageMetadata) =>
  getImage({ src, format: 'avif', quality: 55, widths: slotImageWidths(true), sizes: slotImageSizes(true) });
