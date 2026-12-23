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
export const tourKey='tp.tour.v2';
export function shouldTour(storage:Pick<Storage,'getItem'>){
  try{return storage.getItem(tourKey)!=='seen'}catch{return true}
}
/** Guided tour: [CSS selector of the part it explains (null = centred), title, text]. */
export const tourSteps:Array<[string|null,string,string]>=[
  [null,'Welcome to Turning Point','It finds the moments that decided a League of Legends game and takes you to that second of the broadcast. This tour shows what each part does. Skip it any time and reopen it from the ? button.'],
  ['#series','Pick a series','Choose a match here. Each game of the series has its own tab just below.'],
  ['.chart-card','The gold curve','Above the middle line the first team leads in gold, below it the other team. Every icon on the curve is a turning point: click one to open it.'],
  ['.side','Ranked turning points','Every moment the rules found: gold swings, objectives, teamfights, aces, throws and base pushes. Sort them by time or by impact.'],
  ['.moment-row details, .moment-row','Why this moment?','Open it to see the rule that fired, the players nearby, gold before and after, the win chance before and after, and how similar situations ended in other pro games.'],
  ['.video-card, .no-video','Jump to the broadcast','With a YouTube video linked, clicking a moment jumps to that exact second. No video yet? Paste the link here. If you don\'t know where the game starts, pause where the in-game clock shows, type it under Sync and press Sync.'],
  ['.toolbar .film-launch','Show it to the team','Play film session plays your chosen moments back to back. Replay live steps through the game at 10 to 60 times speed. Compare puts two games\' gold curves side by side.'],
  ['.review-switch','Review and share','Review mode lets you tag moments, write notes and draw on the paused video. Then export the review as a printable page or a Discord message.'],
  ['[data-tour="patterns"]','Plan the draft, scout the opponent','Draft room plans a Fearless series step by step, with ideas from past drafts. Choose Scouting to see who takes the first objectives. Click a time to review the play. Patterns compares wins and losses, and Search finds moments across games.'],
  ['.help-button','Help is always here','Press ? for keyboard shortcuts and to replay this tour. Enjoy the review!'],
];
