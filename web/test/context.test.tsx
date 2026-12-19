import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {expect,it} from 'vitest';
import {GameContext} from '../src/GameContext.js';
import type {ScoutGame} from '../../src/scout.js';

it('renders nothing without scouting data',()=>{
  expect(renderToStaticMarkup(<GameContext/>)).toBe('');
});
it('shows the patch and each team draft with its side',()=>{
  const scout={patch:'15.24',draft:{'Blue Demo':['Ahri','Vi'],'Red Demo':['Jinx']},sides:{'Blue Demo':'blue','Red Demo':'red'}} as unknown as ScoutGame;
  const html=renderToStaticMarkup(<GameContext scout={scout}/>);
  expect(html).toContain('Patch 15.24');
  expect(html).toContain('Blue Demo · blue</strong> Ahri, Vi');
  expect(html).toContain('Red Demo · red</strong> Jinx');
});
it('says when one of patch or draft is missing, and hides when both are',()=>{
  expect(renderToStaticMarkup(<GameContext scout={{patch:'15.1',draft:{}} as unknown as ScoutGame}/>)).toContain('No draft recorded');
  expect(renderToStaticMarkup(<GameContext scout={{patch:'',draft:{A:['Vi']}} as unknown as ScoutGame}/>)).toContain('Patch unknown');
  expect(renderToStaticMarkup(<GameContext scout={{patch:'',draft:{}} as unknown as ScoutGame}/>)).toBe('');
});
