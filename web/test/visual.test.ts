import {it,expect} from 'vitest';
import {arrange,teamColors,momentStyles} from '../src/visual.js';
const luminance=(hex:string)=>hex.slice(1).match(/../g)!.reduce((sum,pair,i)=>{
  const x=parseInt(pair,16)/255;
  return sum+[.2126,.7152,.0722][i]*(x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
},0);
const ratio=(a:string,b:string)=>{
  const x=luminance(a),y=luminance(b);
  return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
};
it('keeps badge icons distinct with white contrast and text at least 4.5:1',()=>{
  const icons=Object.values(momentStyles);
  expect(new Set(icons.map(x=>x[1])).size).toBe(icons.length);
  for(const [color] of icons)expect(ratio(color,'#ffffff')).toBeGreaterThanOrEqual(4.5);
  for(const color of teamColors)expect(ratio(color,'#ffffff')).toBeGreaterThanOrEqual(3);
  for(const text of ['#f9fafb','#bad0e6','#ffe192'])
    for(const bg of ['#234565','#102944','#0d2034','#163452'])
      expect(ratio(text,bg)).toBeGreaterThanOrEqual(4.5);
});
it('keeps ten simultaneous 44px chart buttons separate with an 8px gutter',()=>{
  for(const width of [320,680,944])for(const x of [24,width/2,width-24]){
    const slots=arrange(Array.from({length:10},()=>({x,y:24})),width,238);
    for(const [i,p] of slots.entries()){
      expect(Math.min(p.x,p.y,width-p.x,238-p.y)).toBeGreaterThanOrEqual(22);
      for(const q of slots.slice(i+1))expect(Math.max(Math.abs(p.x-q.x),Math.abs(p.y-q.y))).toBeGreaterThanOrEqual(52);
    }
  }
});
