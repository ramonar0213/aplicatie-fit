// Iconițe SVG simple (desenate de noi) și mascota Kiwi.
const ic = (d) =>
  `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

export const ICONS = {
  home: ic('<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>'),
  book: ic('<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/><path d="M9 7h6M9 11h6"/>'),
  dumbbell: ic('<path d="M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12"/>'),
  chart: ic('<path d="M4 20V4"/><path d="M4 20h16"/><path d="m7 15 4-4 3 3 5-6"/>'),
  user: ic('<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>'),
  users: ic('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c1-3.5 3.5-5 6.5-5s5.5 1.5 6.5 5"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.5c2.5 0 4.5 1.5 5.5 4.5"/>'),
  flame: `<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M12 2c1 4 5 5.5 5 11a5 5 0 0 1-10 0c0-2.5 1.2-4 2.5-5 .2 1.8 1 2.8 2 3.2C11 8 11 5 12 2z"/></svg>`,
};

/** Kiwi, mascota aplicației: o felie de kiwi cu fața care se schimbă după cum arată ziua. */
export function kiwi(mood = 'calm') {
  const mouth = {
    happy: '<path d="M44 66q11 11 22 0" stroke="#3a2614" stroke-width="3.5" fill="#ff8a7a" stroke-linecap="round"/>',
    calm: '<path d="M46 67q9 6 18 0" stroke="#3a2614" stroke-width="3.5" fill="none" stroke-linecap="round"/>',
    worried: '<path d="M46 70q9-6 18 0" stroke="#3a2614" stroke-width="3.5" fill="none" stroke-linecap="round"/>',
  }[mood];
  const brows = mood === 'worried'
    ? '<path d="M36 42l10 3M74 42l-10 3" stroke="#3a2614" stroke-width="3" stroke-linecap="round"/>'
    : '';
  const seeds = Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2;
    return `<ellipse cx="${55 + Math.cos(a) * 27}" cy="${57 + Math.sin(a) * 27}" rx="2" ry="3.6" fill="#2b1d10" transform="rotate(${(a * 180) / Math.PI + 90} ${55 + Math.cos(a) * 27} ${57 + Math.sin(a) * 27})"/>`;
  }).join('');
  return `<svg viewBox="0 0 110 110" role="img" aria-label="Kiwi, mascota aplicației, pare ${mood === 'happy' ? 'veselă' : mood === 'worried' ? 'îngrijorată' : 'liniștită'}">
    <ellipse cx="55" cy="104" rx="30" ry="4" fill="#0002"/>
    <circle cx="55" cy="57" r="46" fill="#7a5532"/>
    <circle cx="55" cy="57" r="41" fill="#8fc93a"/>
    <circle cx="55" cy="57" r="33" fill="#b5e05e"/>
    ${seeds}
    <circle cx="55" cy="57" r="17" fill="#f3fbd8"/>
    <circle cx="44" cy="52" r="4.5" fill="#2b1d10"/><circle cx="66" cy="52" r="4.5" fill="#2b1d10"/>
    <circle cx="45.5" cy="50.5" r="1.5" fill="#fff"/><circle cx="67.5" cy="50.5" r="1.5" fill="#fff"/>
    <circle cx="37" cy="62" r="4" fill="#ff9a8a" opacity=".7"/><circle cx="73" cy="62" r="4" fill="#ff9a8a" opacity=".7"/>
    ${brows}${mouth}
  </svg>`;
}
