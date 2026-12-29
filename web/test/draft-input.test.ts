import {describe,expect,it} from 'vitest';
import {ORDER} from '../../src/draftModel.js';
import {findChampion,restoreDraft} from '../src/draftLab.js';

const all=['Anivia','Kai\'Sa','Lee Sin','Sivir','Vi','Viktor'];
const find=(q:string,used:string[]=[])=>findChampion(all,new Set(used),q);
describe('typed champion names',()=>{
  it('never swaps a taken champion for another name that contains it',()=>{
    expect(find('Vi',['Vi'])).toMatchObject({taken:'Vi'});
    expect(find('Vi',['Vi']).choice).toBeUndefined();
  });
  it('prefers the full name, whatever the spaces, case or punctuation',()=>{
    for(const q of ['vi','vi ',' VI'])expect(find(q).choice).toBe('Vi');
    for(const q of ['kaisa','KAI SA',"kai'sa"])expect(find(q).choice).toBe("Kai'Sa");
  });
  it('does not choose anyone when no letters were typed',()=>{
    for(const q of ['','  ','123','!?'])expect(find(q)).toEqual({matches:[]});
  });
  it('puts names that start with the text first and explains a taken partial name',()=>{
    expect(find('vi',['Vi']).matches[0]).toBe('Viktor');
    expect(find('lee',['Lee Sin'])).toMatchObject({matches:[],taken:'Lee Sin'});
  });
});
describe('saved drafts',()=>{
  const step=(i:number,champion:string)=>({type:ORDER[i].type,team:ORDER[i].first?'A':'B',champion});
  const good={us:'A',them:'B',first:'A',blue:'B',date:'old',done:[[{type:'pick',team:'A',champion:'Vi'}]],steps:[step(0,'Sivir'),step(1,'Anivia')]};
  const read=(d:unknown)=>restoreDraft(JSON.stringify(d),['A','B'],'now');
  it('restores a valid draft with a fresh date',()=>expect(read(good)).toEqual({...good,date:'now'}));
  it('drops drafts that are damaged or break the rules',()=>{
    for(const bad of [null,{...good,first:'Ghost'},{...good,blue:undefined},{...good,done:[5]},{...good,them:'A'},
      {...good,steps:[step(1,'Sivir')]},                       // wrong team for step 1
      {...good,steps:[step(0,'Vi')]},                          // locked in an earlier game
      {...good,steps:[step(0,'Sivir'),step(1,'Sivir')]}])      // used twice
      expect(read(bad)).toBeNull();
    expect(restoreDraft('{{{',['A','B'],'now')).toBeNull();
  });
});
