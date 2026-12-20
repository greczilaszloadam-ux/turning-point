import {expect,it} from 'vitest';
import {DraftIndex,type DraftAction} from '../src/draft.js';

function action(sequenceNumber:number,type:string,id:string,name:string):DraftAction{
  return {sequenceNumber,type,drafter:{id,type:'team'},draftable:{name,type:'character'}};
}

it('uses the last snapshot for that game and the earliest pick per team by sequence',()=>{
  const index=new DraftIndex();
  index.record('g1',[action(1,'ban','a','Reversed')]);
  index.record('g2',[action(1,'pick','b','Other')]);
  index.record('g1',[
    action(9,'pick','b','Later'),action(7,'pick','a','Dawn'),action(8,'pick','b','Dusk'),
    action(1,'ban','a','Rain'),action(2,'ban','b','Wind'),action(3,'ban','a','Rain')
  ]);
  expect(index.forGame('g1',{a:'Sun',b:'Moon'})).toEqual({
    Sun:{firstPick:'Dawn',bans:['Rain']},Moon:{firstPick:'Dusk',bans:['Wind']}
  });
  expect(index.forGame('g2',{b:'Moon'}).Moon.firstPick).toBe('Other');
  expect(index.forGame('absent',{a:'Sun'})).toEqual({});
});

it('does not manufacture a first pick from a tie or an unnamed opening selection',()=>{
  const index=new DraftIndex();
  index.record('g',[action(1,'pick','a',''),action(2,'pick','a','Second'),
    action(3,'pick','b','Dawn'),action(3,'pick','b','Dusk')]);
  const result=index.forGame('g',{a:'Sun',b:'Moon'});
  expect(result.Sun.firstPick).toBeUndefined();
  expect(result.Moon.firstPick).toBeUndefined();
});
