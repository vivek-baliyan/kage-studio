// Lamp-lit cloth screen, shared leather look (defs) and the lamp-dip transition.
import { win } from '../../kit/ease.js';

const depth = (n, sd, sat) => `<filter id="tdepth${n}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${sd}"/><feColorMatrix type="saturate" values="${sat}"/></filter>`;

export const THOLU_DEFS = `
<pattern id="tweave" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="none"/><path d="M0 1H6M1 0V6" stroke="#8a6a3a" stroke-width=".7" opacity=".10"/><path d="M0 4H6M4 0V6" stroke="#fff" stroke-width=".7" opacity=".10"/></pattern>
<radialGradient id="thot" cx="960" cy="470" r="1100" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff8e2" stop-opacity=".95"/><stop offset=".35" stop-color="#fff2c8" stop-opacity=".45"/><stop offset="1" stop-color="#f3e6c8" stop-opacity="0"/></radialGradient>
<radialGradient id="tedge" cx="960" cy="540" r="1500" gradientUnits="userSpaceOnUse"><stop offset=".45" stop-color="#3a2412" stop-opacity="0"/><stop offset="1" stop-color="#3a2412" stop-opacity=".75"/></radialGradient>
<filter id="tglow" x="-6%" y="-4%" width="112%" height="108%" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="1.45" result="s"/><feGaussianBlur in="s" stdDeviation="7"/><feColorMatrix type="matrix" values="1.25 0 0 0 .06  0 1.1 0 0 .03  0 0 .9 0 0  0 0 0 .5 0" result="b"/><feBlend in="b" in2="s" mode="screen"/></filter>
<filter id="tleather" x="-2%" y="-2%" width="104%" height="104%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".012 .035" numOctaves="3" seed="4" result="m"/><feColorMatrix in="m" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  2.4 0 0 0 -1.05" result="mD"/><feColorMatrix in="m" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 -2.2 0 0 .85" result="mL"/><feColorMatrix in="SourceGraphic" type="matrix" values=".6 0 0 0 0  0 .5 0 0 0  0 0 .5 0 0  0 0 0 .7 0"/><feComposite in2="mD" operator="in" result="dk"/><feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 .14  0 1 0 0 .1  0 0 1 0 .02  0 0 0 .5 0"/><feComposite in2="mL" operator="in" result="lt"/><feMorphology in="SourceAlpha" operator="erode" radius="4" result="core"/><feComposite in="SourceAlpha" in2="core" operator="out" result="rim"/><feTurbulence type="fractalNoise" baseFrequency=".06" numOctaves="2" seed="9"/><feColorMatrix type="matrix" values="0 0 0 0 .87  0 0 0 0 .6  0 0 0 0 .28  3.2 0 0 0 -1.45"/><feComposite in2="rim" operator="in" result="worn"/><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="7"/><feColorMatrix type="matrix" values="0 0 0 0 .25  0 0 0 0 .13  0 0 0 0 .05  0 0 0 .45 -.12" result="g"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="dk"/><feMergeNode in="lt"/><feMergeNode in="worn"/><feMergeNode in="g"/></feMerge><feComposite in2="SourceAlpha" operator="in"/></filter>
${depth(1, 2, 0.8)}${depth(2, 5, 0.6)}${depth(3, 9, 0.4)}${depth(4, 14, 0.2)}
<style>[data-figure] .fill{opacity:.9}[data-figure] .hole{fill:#fffbea}[data-figure] .ink{fill:#120a06;opacity:1}[data-figure] .ink[stroke]:not([stroke=none]),[data-figure] .ink[fill=none]{fill:none;stroke:#120a06}</style>`;

export const flicker = t => 0.03 + 0.01 * Math.sin(2 * Math.PI * 2.3 * t + 0.4) + 0.01 * Math.sin(2 * Math.PI * 5.1 * t + 1.9) + 0.01 * Math.sin(2 * Math.PI * 9.7 * t + 4.1);

// Cloth covers the whole camera range so no zoom shows past it.
export const screen = () =>
  `<rect x="-500" y="-500" width="3420" height="2580" fill="#f3e6c8"/><rect x="-500" y="-500" width="3420" height="2580" fill="url(#tweave)"/>` +
  `<rect x="-500" y="-500" width="3420" height="2580" fill="url(#thot)"/><rect x="-500" y="-500" width="3420" height="2580" fill="url(#tedge)"/>`;

export const overlay = t => `<rect width="1920" height="1080" fill="#120a06" opacity="${flicker(t)}"/>`;

export function lampDip(t, cuts) {
  for (const T of cuts) {
    const u = win(t, T - 0.2, T + 0.2);
    if (u > 0 && u < 1) return `<rect width="1920" height="1080" fill="#000" opacity="${(0.92 * (u < 0.5 ? 2 * u : 2 - 2 * u)).toFixed(3)}"/>`;
  }
  return '';
}
