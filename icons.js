export const paths={
 shield:'<path d="M12 3 4 6v6c0 4 4 7 8 9 4-2 8-5 8-9V6Z"/><path d="m8 12 3 3 5-6"/>',
 sprout:'<path d="M12 21V10M12 15C5 15 3 11 3 6c6 0 9 3 9 9ZM12 11c0-6 3-9 9-9 0 6-3 9-9 9ZM6 21h12"/>',
 erase:'<path d="m4 14 9-10a2 2 0 0 1 3 0l5 5a2 2 0 0 1 0 3l-9 9H8l-4-4a2 2 0 0 1 0-3Zm5-5 9 9M12 21h10"/>',
 leaf:'<path d="M5 20C2 8 10 3 21 3c0 13-7 19-16 17ZM4 21l11-11M8 16v-5m0 5h5"/>',
 compare:'<path d="M4 20V10m5 10V4m6 16v-7m5 7V7"/>',
 bird:'<path d="M6 9 5 4l6 3h2l6-3-1 5c2 6 0 12-6 12S4 15 6 9Z"/><circle cx="9" cy="12" r="2"/><circle cx="15" cy="12" r="2"/><path d="m11 16 1 2 1-2"/>',
 frog:'<circle cx="7" cy="7" r="3"/><circle cx="17" cy="7" r="3"/><path d="M4 12c0-5 16-5 16 0 0 4-3 6-8 6s-8-2-8-6ZM5 16l-3 5 6-1m11-4 3 5-6-1M8 13q4 4 8 0"/><path d="M7 7h.01M17 7h.01"/>',
 butterfly:'<path d="M12 9C5 0 0 6 5 13c-5 6 3 11 7 3 4 8 12 3 7-3 5-7 0-13-7-4Zm0 0v10m0-10-3-6m3 6 3-6"/>',
 flower:'<path d="M12 14c-8 8-12-3-5-5-5-7 5-12 5-4 0-8 10-3 5 4 7 2 3 13-5 5Zm0 1v7m0-2c-4 0-6-2-6-4 4 0 6 2 6 4Z"/><circle cx="12" cy="10" r="2"/>'
};
export function icon(name,cls=''){return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]||paths.leaf}</svg>`;}
