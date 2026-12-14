// The same four portraits appear on the island, in the goals and in the census.
const eye=(x,y,r)=>`<g class="animal-eye"><circle cx="${x}" cy="${y}" r="${r}" fill="white"/><circle cx="${x}" cy="${y}" r="${r*.58}" fill="#192d30" stroke="none"/><circle cx="${x-1.6}" cy="${y-1.5}" r="1.5" fill="#fff" stroke="none"/><g class="happy-eye" opacity="0"><circle cx="${x}" cy="${y}" r="${r-.4}" fill="#fffdec" stroke="none"/><path d="M${x-r*.66} ${y+1}q${r*.66} ${-r} ${r*1.32} 0" fill="none" stroke="#262321" stroke-width="2.9"/></g></g>`;
const wing='<path d="M22 22C13 6 1 4 3 16Q4 24 11 26C-2 34 15 50 22 31Z" fill="#ffa72b"/><path d="M7 13Q12 11 19 24L10 21Z" fill="#ffda59" stroke="none"/><path d="M12 27Q6 35 13 36L20 27Z" fill="#ef6925" stroke="none"/><path d="M9 24 21 27" fill="none"/>';
const portraits=[
 `<g stroke="#512f2a"><path fill="#a55931" d="M6 4 18 10Q24 8 30 10L42 4 40 17Q48 42 24 44T8 17Z"/><path fill="#ffdb99" d="M13 29Q24 22 35 29Q34 42 24 43Q14 42 13 29Z" stroke="none"/><path d="M17 35 20 37 22 35M26 35 29 37 31 35" stroke="#ad6b42" fill="none"/>${eye(15,21,9)}${eye(33,21,9)}<path d="M19 27 24 24 29 27 24 33Z" fill="#ffb02e"/></g>`,
 `<g stroke="#1b5137"><path d="M5 22C1 7 15 4 20 13L28 13C33 4 47 7 43 22C56 50-8 50 5 22Z" fill="#79c73b"/><path d="M5 28Q24 22 43 28C40 41 8 41 5 28Z" stroke="none" fill="#e1ed98"/>${eye(13,16,7.2)}${eye(35,16,7.2)}<path fill="none" d="M15 29Q24 36 33 29"/><path stroke="#ec9264" d="M8 26H12M36 26H40"/></g>`,
 `<g stroke="#562c24"><g class="butterfly-wings">${wing}<g transform="translate(48) scale(-1 1)">${wing}</g></g><path d="M24 25Q24 13 18 7M24 25Q24 13 30 7" fill="none"/><ellipse cx="24" cy="27" rx="2.7" ry="11" fill="#452f2e"/></g>`,
 '<g stroke="#763383"><path d="M16 14C12 0 36 0 32 14C51 2 50 29 35 28C47 43 33 47 24 36C15 47 1 43 13 28C-2 29-3 2 16 14Z" fill="#d47ae7"/><path d="M8 16 21 22 23 10 27 22 40 15 29 26 36 36 24 30 12 36 19 26Z" fill="#ffd7fb" stroke="none"/><path d="M15 23Q24 16 33 23L28 35H20Z" fill="#a03d9c"/><circle cx="24" cy="24" r="5" fill="#ffdb41"/></g>'
];
export function portrait(j,attrs=''){
 return `<svg ${attrs} class="portrait portrait-${j}" viewBox="0 0 48 48" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true">${portraits[j]}</svg>`;
}
export const gold=`<circle cx="16" cy="17" r="14" fill="#d48818" stroke="#86551f" stroke-width="2"/><circle cx="16" cy="15" r="13" fill="#ffca36" stroke="#fff195" stroke-width="2"/><path d="M20 11c-2-3-9-2-9 1s10 2 10 6-7 5-10 2m5-13v16" stroke="#89501e" stroke-width="2.7" stroke-linecap="round" fill="none"/>`;
const strokes={
 book:'M12 6Q6 3 2 5v14q4-2 10 1 6-3 10-1V5q-4-2-10 1v14',
 settings:'M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
 undo:'M9 4 3 10l6 6M3 10h11q7 0 7 6v3',
 reset:'M4 10V4m0 6h6M4 10a8.6 8.6 0 1 1 .8 6',
 tip:'M9 17c0-3-4-3-4-8a7 7 0 1 1 14 0c0 5-4 5-4 8ZM10 21h4',
 fit:'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',
 mouse:'M5 9a7 7 0 1 1 14 0v6a7 7 0 1 1-14 0ZM12 6v4',
};
export function tool(key){return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${strokes[key]}"/></svg>`;}

// A crest on every purchased zone, including when prices are hidden.
export function crest(x,y,size){
 return `<svg class="reserve-crest" x="${x-size/2}" y="${y-size/2}" width="${size}" height="${size}" viewBox="0 0 48 48" overflow="visible" aria-hidden="true">
  <g stroke-linejoin="round" stroke-linecap="round">
   <path d="M24 2Q32 8 44 8V21Q44 37 24 46Q4 37 4 21V8Q16 8 24 2Z" fill="#fcce51" stroke="#094834" stroke-width="3"/>
   <path d="M24 7Q32 12 39 12V21Q39 34 24 41Q9 34 9 21V12Q16 12 24 7Z" fill="#008058" stroke="#fff9bf" stroke-width="2"/>
   <path d="M24 9V39Q37 33 37 21V14Q31 14 24 9Z" fill="#005a40"/>
   <path d="M15 23 21 29 33 17" stroke="#fffde8" stroke-width="5.5" fill="none"/>
  </g>
 </svg>`;
}
