import { readFile, readdir, mkdir, writeFile, rename } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { denyUnlessAuthed } from '@/lib/studio/guard';
import { readWorksFresh, usesBlob } from '@/lib/store';

const dir = path.join(os.homedir(), 'Music/site-inbox/.logic');
const valid = (id: string) => /^[a-f0-9]{32}$/.test(id);
async function guard() {
  return await denyUnlessAuthed() ?? (usesBlob || process.env.NODE_ENV === 'production' ? new Response(null,{status:404}) : null);
}
async function info(id: string) {
  return JSON.parse(await readFile(path.join(dir,id+'.json'),'utf8'));
}
export async function GET(req: Request) {
  const denied = await guard();
  if (denied) return denied;
  const file = new URL(req.url).searchParams.get('file');
  const work = new URL(req.url).searchParams.get('work');
  if (file === 'war-original') {
    const original = path.join(os.homedir(),'Music/Logic/Newyork13-war/Newyork 13- war.mp3');
    return new Response(new Uint8Array(await readFile(original)),{headers:{'Content-Type':'audio/mpeg','Cache-Control':'private, no-store'}});
  }
  if (file !== null) {
    if (!valid(file)) return new Response(null,{status:400});
    const mp3 = /\.mp3$/i.test((await info(file)).name);
    return new Response(new Uint8Array(await readFile(path.join(dir,file+(mp3?'.mp3':'.wav')))),{headers:{'Content-Type':mp3?'audio/mpeg':'audio/wav','Cache-Control':'private, no-store'}});
  }
  await mkdir(dir,{recursive:true});
  const ids = (await readdir(dir)).filter(name=>/^[a-f0-9]{32}\.json$/.test(name)).map(name=>name.slice(0,-5));
  const items = await Promise.all(ids.map(async id=>({...await info(id),id})));
  if (work && /^[\w-]+$/.test(work)) {
    const history = path.join(dir,'../.history');
    const files = (await readdir(history).catch(()=>[] as string[])).filter(name=>name.startsWith(work+'-') && /^\d+\.json$/.test(name.slice(work.length+1)));
    for (const name of files) {
      const saved = JSON.parse(await readFile(path.join(history,name),'utf8'));
      items.push({id:name, saved, time:Number(name.slice(work.length+1,-5)),name:'Previous Studio audio'});
    }
    if (work==='ND0BzBZNKX') items.push({id:'war-original',name:'Logic original · Newyork 13- war.mp3',time:new Date('2026-10-19T16:54:00-04:00').getTime()});
  }
  return Response.json(items.sort((left,right)=>right.time-left.time),{headers:{'Cache-Control':'no-store'}});
}
export async function POST(req: Request) {
  const denied = await guard();
  if (denied) return denied;
  const {id,workId} = await req.json();
  if (!valid(id) || !(await readWorksFresh()).some(work=>work.id===workId)) return new Response(null,{status:400});
  const data = await info(id);
  const temp = path.join(dir,id+'.part');
  await writeFile(temp,JSON.stringify({...data,workId,applied:Date.now()}));
  await rename(temp,path.join(dir,id+'.json'));
  return Response.json({ok:true});
}
