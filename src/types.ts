export interface Envelope { occurredAt:string; events: GridEvent[] }
export interface GridEvent { id:string; type:string; includesFullState?:boolean; actor?:Entity; target?:Entity; seriesState?:any; seriesStateDelta?:any }
export interface Entity { type:string; id:string; state?:any; stateDelta?:any }
export type Mark={x:number;y:number;name:string;team:string};
export type Presence={nearby?:Mark[]};
export interface GameTimeline { gameId:string; teamNames?:Record<string,string>; gameNumber:number; durationSeconds:number; winner?:string; gold:Array<{second:number;teams:Record<string,number>;difference:number;players?:Mark[]}>; kills:Array<Presence & {second:number;killer?:string;victim?:string;team?:string;position?:unknown;players?:Mark[]}>; objectives:Array<Presence & {second:number;kind:string;team?:string;players?:Mark[];teamSnapshot?:Mark[]}>; pauses:Array<{second:number;resumed:boolean;occurredAt?:string}> }
export interface SeriesTimeline { seriesId:string; games:GameTimeline[] }

