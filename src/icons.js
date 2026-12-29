const symbols = {
  moonstar: '<path d="M20.5 14a9 9 0 0 1-10.6-11A9.1 9.1 0 1 0 20.5 14Z"/><path d="m17 2 .95 3.85L22 7l-4.05 1.1L17 12l-1.1-3.9L12 7l3.9-1.15Z"/>',
  hall: '<path d="m2 9 10-6 10 6H2Zm1 12h18M5 18h14M6 9v9m4-9v9m4-9v9m4-9v9"/>',
  cup: '<path d="M3 8h14v5a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6Zm14 1h2a3 3 0 0 1 0 6h-2M7 2v2m4-2v2m4-2v2M2 22h18"/>',
  arrow: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
  external: '<path d="M5 19 19 5M5 5h14v14"/>',
  split: '<path d="m8 7-5 5 5 5m8-10 5 5-5 5"/>',
  info: '<circle cx="12" cy="12" r="9.1"/><path d="M12 11v5m0-9v.4"/>',
  moon: '<path d="M21.15 13.2A9.2 9.2 0 0 1 10.8 2.85 9.2 9.2 0 1 0 21.15 13.2Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4.2 4.2l1.4 1.4m12.8 12.8 1.4 1.4m0-15.6-1.4 1.4M5.6 18.4l-1.4 1.4"/>',
  expand: '<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
  collapse: '<path d="M3 9h6V3m6 0v6h6m0 6h-6v6m-6 0v-6H3"/>',
  close: '<path d="m5 5 14 14M19 5 5 19"/>',
  image: '<rect x="2" y="4" width="20" height="16" rx="3"/><circle cx="8" cy="9" r="1.5"/><path d="m21 16-5-5-9 9"/>',
  film: '<rect x="2" y="5" width="14" height="14" rx="3"/><path d="m16 10 6-4v12l-6-4"/>',
  person: '<circle cx="14" cy="4" r="2"/><path d="m6 12 2-3 4-1 4 4h3m-7-4-2 6 4 3 1 5M9 17l-4 4"/>',
  play: '<path d="M6 4v16l14-8Z" fill="currentColor"/>',
  pause: '<path d="M8 5v14M16 5v14" stroke-width="4"/>',
  xray: '<path d="M12 1v22M1 12h22M5 5l14 14M5 19 19 5"/>',
};
export const icon = (id) =>
  '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">' + symbols[id] + '</svg>';
