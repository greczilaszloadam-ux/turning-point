import {it,expect} from 'vitest';
import {commandFor,shouldTour,tourKey,tourSteps} from '../src/shortcuts.js';
const e={key:'j',altKey:false,metaKey:false,ctrlKey:false,repeat:false,isComposing:false,shiftKey:false,defaultPrevented:false};
it('maps all review commands including shifted question mark',()=>{
  expect(['j','k',' ','t','n','e','p','?'].map(key=>commandFor({...e,key,shiftKey:key==='?'},false)))
    .toEqual(['J','K','Space','T','N','E','P','?']);
});
it('ignores typing, composition, shortcuts handled elsewhere and browser modifiers',()=>{
  for(const key of ['j','k',' ','t','n','e','p','?'])expect(commandFor({...e,key},true)).toBeUndefined();
  for(const flag of ['ctrlKey','metaKey','altKey','repeat','isComposing','shiftKey','defaultPrevented'])
    expect(commandFor({...e,[flag]:true},false)).toBeUndefined();
});
it('presents the guided tour once and tolerates blocked storage',()=>{
  expect(tourSteps.length).toBeGreaterThanOrEqual(8);
  expect(tourSteps[0][0]).toBeNull();
  expect(shouldTour({getItem:()=>null})).toBe(true);
  expect(shouldTour({getItem:key=>key===tourKey?'seen':null})).toBe(false);
  expect(shouldTour({getItem:()=>{throw Error()}})).toBe(true);
});
