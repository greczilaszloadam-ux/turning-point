type Route='teams'|'vods'|'patterns'|'scout'|'briefs'|'drafts'|`series/${string}`|`points/${string}`;

// Keep the dev API intact. Static hosts serve real files relative to index.html.
export function readApi(route:Route){
  const suffix=import.meta.env.MODE==='demo'&&import.meta.env.PROD?'.json':'';
  return fetch(import.meta.env.BASE_URL+'api/'+route+suffix);
}
