'use client';
import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { analyse, normalise, saveWork, uploadFile } from '@/lib/studio/pipeline';
import { generateCover, newSeed } from '@/lib/cover';
import type { Work } from '@/lib/types';

type Version = {id:string; project:string; name:string; time:number; applied?:number; workId?:string};
type Track = Pick<Work,'id'|'title'|'audioUrl'>;
export const aliases:Record<string,string> = {'Newyork13-war':'ND0BzBZNKX','Newyork01-far from home':'H50ViJANVD','Newyork06-sax':'hiNeHiApYa'};
const titleOf = (name:string)=>name.replace(/^newyork\d+-/i,'');
const norm = (title:string)=>title.toLowerCase().replace(/[-_ ]/g,'');
const api='/api/studio/versions';

export function LogicVersions({tracks}:{tracks:Track[]}) {
  const [items,setItems]=useState<Version[]>([]);
  useEffect(()=>{
    async function load(){
      try {
        const response=await fetch(api);
        if(response.ok) setItems(await response.json());
      } catch {}
    }
    load();
    const timer=setInterval(load,10000);
    return ()=>clearInterval(timer);
  },[]);
  return <>{Array.from(new Set(items.map(item=>item.project))).map(project=>{
    const versions=items.filter(item=>item.project===project);
    const last=versions.filter(item=>item.applied).sort((left,right)=>right.applied!-left.applied!)[0];
    const matches=tracks.filter(track=>[norm(project),norm(titleOf(project))].includes(norm(track.title)));
    const target=last?.workId ?? aliases[project] ?? (matches.length===1?matches[0].id:'');
    return <Review key={project} versions={versions} tracks={tracks} target={target} last={last} auto={!target && !matches.length}/>;
  })}</>;
}

function Review({versions,tracks,target,last,auto}:{versions:Version[];tracks:Track[];target:string;last?:Version;auto:boolean}) {
  const router=useRouter();
  const attempted=useRef('');
  const [choice,setChoice]=useState<string>();
  const [selected,setSelected]=useState('');
  const [status,setStatus]=useState('');
  const [busy,setBusy]=useState(false);
  const version=versions.find(item=>item.id===selected)??versions[0];
  const track=tracks.find(item=>item.id===(choice??target));
  const url=api+'?file='+version.id;
  useEffect(()=>{
    if(!auto || busy || choice!==undefined || attempted.current===version.id) return;
    attempted.current=version.id;
    setBusy(true);
    setStatus('Preparing private draft…');
    navigator.locks.request('studio-logic-import',async()=>{
      const fresh:Version[]=await (await fetch(api)).json();
      const works:Work[]=await (await fetch('/api/studio/works')).json();
      if(fresh.some(item=>item.project===version.project && item.workId) ||
         works.some(work=>[norm(version.project),norm(titleOf(version.project))].includes(norm(work.title)))){
        setBusy(false);setStatus('');router.refresh();return;
      }
      await apply(true);
    }).catch(error=>{setBusy(false);setStatus(String(error));});
  },[auto,version.id,busy,choice]);
  async function apply(automatic=false){
    setBusy(true);
    try {
      setStatus('analysing…');
      const response=await fetch(url);
      if(!response.ok) throw Error('Audio unavailable');
      const file=new File([await response.blob()],version.name,{type:response.headers.get('content-type')||'audio/wav'});
      const analysis=await analyse(file,()=>{});
      const mp3=await normalise(file,progress=>setStatus('encoding '+Math.round(progress*100)+'%'));
      const works:Work[]=await (await fetch('/api/studio/works')).json();
      const old=works.find(work=>work.id===track?.id);
      if(track && (!old || old.audioUrl!==track.audioUrl)) throw Error('Work changed. Refresh first.');
      const audioUrl=await uploadFile(mp3,'audio/'+version.id+'.mp3');
      const {durationSec,peaks,mood,bpm,key,genre}=analysis;
      const data=old??{title:titleOf(version.project),visibility:'hidden',kind:durationSec>=60?'song':durationSec>=15?'demo':'motif',genre,bpm,key,cover:generateCover(mood,newSeed())};
      const hook=old?.hook && old.hook.end<=durationSec?old.hook:analysis.hook??undefined;
      const saved=await saveWork({...data,audioUrl,durationSec,peaks,mood,hook});
      const done=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:version.id,workId:saved.id})});
      if(!done.ok) throw Error('Audio saved. Link failed. Refresh before retrying.');
      if(automatic){setBusy(false);setStatus('');router.refresh();}
      else window.location.reload();
    } catch(error){setStatus((error as Error).message);setBusy(false)}
  }
  return <details open={!last || versions[0].time>last.applied!} style={{padding:'16px 0',borderBottom:'1px solid var(--line2)',marginBottom:16}}>
    <summary style={{cursor:'pointer'}}>{track?.title??version.project} · {last && versions[0].time<=last.applied!?'version history':'new bounce'}</summary>
    <fieldset disabled={busy} style={{display:'grid',gap:12,border:0,padding:'14px 0'}}>
      <select aria-label="Logic version" value={version.id} onChange={event=>setSelected(event.target.value)}>{versions.map(item=><option key={item.id} value={item.id}>{item.name} · {new Date(item.time).toLocaleString()}</option>)}</select>
      <audio controls preload="none" src={url} aria-label="Bounce preview"/>
      <select aria-label="Destination work" value={track?.id??''} onChange={event=>setChoice(event.target.value)}><option value="">New hidden work</option>{tracks.map(item=><option key={item.id} value={item.id}>{item.title}</option>)}</select>
      {track && <label>Current <audio style={{verticalAlign:'middle'}} controls preload="none" src={track.audioUrl}/></label>}
      <button className="btn" style={{justifySelf:'start'}} disabled={last?.id===version.id && last.workId===track?.id} onClick={()=>apply()}>{track?'Use this version in Studio':'Create hidden draft'}</button>
      {status && <span>{status}</span>}
    </fieldset>
  </details>
}
