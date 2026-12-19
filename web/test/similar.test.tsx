import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {expect,it} from 'vitest';
import {SimilarGames} from '../src/SimilarGames.js';

it('omits comparisons without a corpus',()=>{
  expect(renderToStaticMarkup(<SimilarGames/>)).toBe('');
});
it('shows outcomes and at most three timed examples',()=>{
  const examples=Array.from({length:4},(_,i)=>({seriesId:'demo'+i,gameNumber:2,second:432,teamName:'Blue',won:i>0}));
  const html=renderToStaticMarkup(<SimilarGames note={{won:7,total:10,winRate:.7,examples}}/>);
  expect(html).toContain('In 10 similar situations from other games');
  expect(html).toContain('7 (70%)');
  expect(html).toContain('Blue · Lost');
  expect(html).toContain('Series demo2 · Game 2 · 07:12');
  expect(html).not.toContain('demo3');
});
