import {expect,it} from 'vitest';
import {draftPlanText} from '../src/draftPlan.js';
import type {SeriesDraft} from '../src/draftLab.js';

const fresh:SeriesDraft={us:'Cloud9',them:'LYON',date:'2026-10-20T00:00:00Z',done:[],first:'Cloud9',blue:'Cloud9',steps:[]};

it('formats an empty draft with none yet for every current list',()=>{
  expect(draftPlanText(fresh)).toBe([
    'Cloud9 vs LYON · Game 1 of 5',
    'Our bans: none yet',
    'Our picks: none yet',
    'Their bans: none yet',
    'Their picks: none yet'
  ].join('\n'));
});

it('lists a half-finished current draft in draft order',()=>{
  expect(draftPlanText({...fresh,steps:[
    {type:'ban',team:'Cloud9',champion:'Ahri'},
    {type:'ban',team:'LYON',champion:'Jinx'},
    {type:'pick',team:'Cloud9',champion:'Vi'},
    {type:'pick',team:'LYON',champion:'Orianna'},
    {type:'ban',team:'Cloud9',champion:'Zed'}
  ]})).toBe([
    'Cloud9 vs LYON · Game 1 of 5',
    'Our bans: Ahri, Zed',
    'Our picks: Vi',
    'Their bans: Jinx',
    'Their picks: Orianna'
  ].join('\n'));
});

it('includes both teams’ locked picks from earlier games',()=>{
  expect(draftPlanText({...fresh,done:[
    [
      {type:'pick',team:'Cloud9',champion:'Vi'},
      {type:'pick',team:'LYON',champion:'Jinx'}
    ],
    [
      {type:'pick',team:'LYON',champion:'Orianna'},
      {type:'pick',team:'Cloud9',champion:'Ahri'}
    ]
  ],steps:[{type:'ban',team:'Cloud9',champion:'Zed'}]})).toBe([
    'Cloud9 vs LYON · Game 3 of 5',
    'Game 1: Cloud9 picks: Vi; LYON picks: Jinx',
    'Game 2: Cloud9 picks: Ahri; LYON picks: Orianna',
    'Our bans: Zed',
    'Our picks: none yet',
    'Their bans: none yet',
    'Their picks: none yet'
  ].join('\n'));
});

it('does not print an empty champion for a skipped ban',()=>{
  expect(draftPlanText({...fresh,steps:[{type:'ban',team:'Cloud9',champion:''}]})).toBe([
    'Cloud9 vs LYON · Game 1 of 5',
    'Our bans: none yet',
    'Our picks: none yet',
    'Their bans: none yet',
    'Their picks: none yet'
  ].join('\n'));
});