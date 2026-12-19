import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
export const starter=resolve(process.env.STL_DATA_DIR??'../stl-hackathon-2026-grid-starter');
export async function metadata(path:string){
  const [header,...lines]=(await readFile(resolve(starter,path),'utf8')).trim().split(/\r?\n/);
  const keys=header.split(',');
  return lines.filter(Boolean).map(line=>{
    const fields=Array.from((','+line).matchAll(/,(?:"((?:[^"]|"")*)"|([^,]*))/g),m=>(m[1]??m[2]).replaceAll('""','"'));
    if(fields.length!==keys.length)throw Error('Column count in '+path);
    return Object.fromEntries(keys.map((k,i)=>[k,fields[i]])) as Record<string,string>;
  });
}
