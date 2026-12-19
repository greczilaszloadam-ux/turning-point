export const shortcuts=[
  ['J','Next moment'],['K','Previous moment'],['Space','Play or pause the VOD'],
  ['T','Choose a review tag'],['N','Focus the note for this moment'],
  ['E','Export the review sheet'],['P','Toggle film session'],['?','Open or close keyboard help']
] as const;
export type Command=typeof shortcuts[number][0];
type Press=Pick<KeyboardEvent,'key'|'altKey'|'ctrlKey'|'metaKey'|'shiftKey'|'repeat'|'isComposing'|'defaultPrevented'>;
export function commandFor(e:Press,editing:boolean):Command|undefined{
  if(editing||e.defaultPrevented||e.isComposing||e.repeat||e.altKey||e.ctrlKey||e.metaKey||(e.shiftKey&&e.key!=='?'))return;
  const key=e.key===' '?'Space':e.key.toUpperCase();
  return shortcuts.find(([name])=>name===key)?.[0];
}
export function editingField(target:EventTarget|null){
  return target instanceof HTMLElement&&!!(target.isContentEditable||target.closest('input,textarea,select,[role="textbox"],[contenteditable="true"]'));
}
export const tourKey='tp.tour.v1';
export function shouldTour(storage:Pick<Storage,'getItem'>){
  try{return storage.getItem(tourKey)!=='seen'}catch{return true}
}
export const tourSteps=[
  ['Pick a game.','Choose a series and game to load its gold-difference chart and ranked moments.'],
  ['Click a moment.','Choose a moment from the list or chart to jump to that second in a linked YouTube broadcast. In the synthetic demo, open “Why this moment?” to inspect the evidence.'],
  ['Tag it for review.','Add a tag and a short note to build a review sheet or queue the moment for a film session.']
];
