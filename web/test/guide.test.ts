import {describe,expect,it} from 'vitest';
import {cardPlace} from '../src/Guide.js';
const view={width:1000,height:800},card={width:400,height:200};
describe('tour card placement',()=>{
  it('centres without a target',()=>expect(cardPlace(null,view,card)).toEqual({top:300,left:300}));
  it('goes below a target when there is room',()=>expect(cardPlace({top:50,left:100,width:200,height:100},view,card)).toEqual({top:170,left:100}));
  it('goes above a low target',()=>expect(cardPlace({top:600,left:100,width:200,height:150},view,card).top).toBe(380));
  it('stays on screen at the right edge',()=>expect(cardPlace({top:50,left:900,width:80,height:40},view,card).left).toBe(584));
});
