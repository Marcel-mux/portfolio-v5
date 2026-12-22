import gsap from 'gsap';
import { Flip } from 'gsap/Flip';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(Flip, SplitText);

export { gsap, Flip, SplitText };

export function parseCssColorToRgb(color: string, fallback: [number, number, number] = [0.18, 0.30, 0.50]): [number, number, number] {
  const rgbaMatch = color.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i);
  if (rgbaMatch) {
    return [
      Math.max(0, Math.min(1, Number(rgbaMatch[1]) / 255)),
      Math.max(0, Math.min(1, Number(rgbaMatch[2]) / 255)),
      Math.max(0, Math.min(1, Number(rgbaMatch[3]) / 255)),
    ];
  }
  const hexMatch = color.trim().match(/^#([0-9a-f]{6})$/i);
  if (hexMatch) {
    const num = parseInt(hexMatch[1], 16);
    return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
  }
  return fallback;
}
