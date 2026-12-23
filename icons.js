'use strict';
const glyphs={
 eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
 eyeOff:'<path d="M3 3l18 18M9 5.5Q10.4 5 12 5c6.5 0 10 7 10 7s-.9 1.8-2.6 3.6M6 7C3.5 9 2 12 2 12s3.5 7 10 7q2.7 0 5-1.6M10 10a3 3 0 0 0 4 4"/>',
 calc:'<rect x="4" y="2" width="16" height="20" rx="4"/><path d="M8 7h8M8 11h.2M12 11h.2M16 11h.2M8 14.5h.2M12 14.5h.2M16 14.5V18M8 18h.2M12 18h.2"/>',
 cube:'<path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5"/>',
 printer:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 7h18M10 7v4l2 2 2-2V7M7 17h10"/>',
 spool:'<ellipse cx="16" cy="12" rx="5.5" ry="9"/><ellipse cx="16" cy="12" rx="1.65" ry="3"/><path d="M8 3c-7.5 0-7.5 18 0 18M5 5h7M5 19h7M9 5C6 8 6 16 9 19"/>',
 orders:'<rect x="5" y="4" width="14" height="18" rx="3"/><rect x="9" y="2" width="6" height="4" rx="1.5" fill="#faf6ee"/><path d="M9 11h6M9 15h4"/>',
 user:'<circle cx="12" cy="8" r="4"/><path d="M4.5 21a7.5 6.5 0 0 1 15 0"/>',
 plus:'<path d="M5 12h14M12 5v14"/>',minus:'<path d="M5 12h14"/>',
 reset:'<path d="M3 10a9 9 0 1 1 1 7M3 4v6h6"/>',
 folder:'<path d="M2 7V6a3 3 0 0 1 3-3h4l3 3h7a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3ZM2 10h20"/>',
 down:'<path d="m6 9 6 6 6-6"/>',right:'<path d="m9 6 6 6-6 6"/>',
 adjust:'<path d="M3 7h3m5 0h10M3 17h10m5 0h3"/><circle cx="8.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/>',
 save:'<path d="M5 21V5q0-2 2-2h10q2 0 2 2v16l-7-4z"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 check:'<path d="m4 12 5 5L20 6"/>',close:'<path d="M6 6l12 12M6 18 18 6"/>',
 money:'<rect x="2" y="5" width="20" height="14" rx="3"/><circle cx="12" cy="12" r="3"/><path d="M6 12h.2M18 12h.2"/>',
 chart:'<path d="m3 17 6-6 4 4 8-9M15 6h6v6"/>',
 layers:'<path d="m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5"/>',
 edit:'<path d="m16 4 1-1q1-1 2 0l2 2q1 1 0 2L8 20l-5 1 1-5zM14 6l4 4"/>',
 bin:'<path d="M3 6h18M9 6V3h6v3M5 6l1 13q0 2 2 2h8q2 0 2-2l1-13M10 10v7m4-7v7"/>',
 search:'<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.3"/>',
 bag:'<path d="M4 7h16l1 12q0 2-2 2H5q-2 0-2-2zM9 9V6a3 3 0 0 1 6 0v3"/>',
 logout:'<path d="M10 4H5q-2 0-2 2v12q0 2 2 2h5M9 12h12m-5-5 5 5-5 5"/>',
 download:'<path d="M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4"/>',
 bolt:'<path d="M13 2 4 14h7l-1 8 10-13h-8z"/>'
}
function icon(name,size=20) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${glyphs[name]||''}</svg>`
}

