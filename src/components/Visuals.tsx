import React, { useId, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Modal, Tooltip } from '@mantine/core';
import type { Phase } from '../types';
import { fmt } from '../lib/utils';

function dayLabel(day:string, count:number, noun:string) {
 const date = new Date(`${day}T12:00:00Z`);
 const formatted = new Intl.DateTimeFormat('en-IN', { weekday:'long', day:'numeric', month:'long', year:'numeric', timeZone:'UTC' }).format(date);
 return `${formatted} · ${count} ${noun}`;
}
function localDay(date:Date) {
 return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
}
type ActivityProps={calendar:Record<string,number>;days?:number;className?:string};
export function ActivitySkyline({calendar,days=35,className=''}:ActivityProps){
 const end=new Date();end.setHours(12,0,0,0);
 const dates=Array.from({length:days},(_,i)=>{const d=new Date(end);d.setDate(end.getDate()-days+1+i);return localDay(d)});
 const max=Math.max(1,...dates.map(d=>calendar[d]||0));
 return <div className={`skyline ${className}`} aria-label="Daily activity over the last several weeks">
  <div className="skyline-bars">{dates.map((d,i)=>{const v=calendar[d]||0;const label=dayLabel(d,v,v===1?'contribution':'contributions');return <Tooltip key={d} label={label} withArrow withinPortal openDelay={0} position="top" events={{hover:true,focus:true,touch:true}}><div aria-label={label} tabIndex={0} className={`sky-bar ${!v?'sky-empty':''}`} style={{height:`${Math.max(v?17:10, v/max*100)}%`, '--i':i, '--v':v} as React.CSSProperties}><span/></div></Tooltip>})}</div>
  <div className="axis"><span>{dates[0].slice(5)}</span><span>DAILY ACTIVITY</span><span>NOW</span></div>
 </div>;
}
export function GoalOrbit({value,target,mix,accent='var(--lavender)',size=150}:{value:number|null;target:number;mix?:number[];accent?:string;size?:number}){
 const reduceMotion=useReducedMotion();
 const total=mix?.reduce((a,b)=>a+b,0)||0;
 const pct=value!==null&&target>0?Math.min(100,Math.round(value/target*100)):0;const dash=(pct/100)*302;
 return <div className="goal-orbit" style={{width:size,height:size}}>
  <svg viewBox="0 0 120 120" role="img" aria-label={value===null?'Goal progress unavailable':`${pct} percent of goal complete`}>
   <circle cx="60" cy="60" r="48" stroke="var(--orbit-track)" strokeWidth="11" fill="none"/>
   <motion.circle cx="60" cy="60" r="48" stroke={accent} strokeWidth="11" strokeLinecap="round" initial={reduceMotion?false:{strokeDasharray:"0 302"}} animate={{opacity:total?0:1,strokeDasharray:`${dash} 302`}} transition={{duration:reduceMotion?0:.6,ease:[0.22,1,0.36,1]}} fill="none" transform="rotate(-90 60 60)"/>
   {['var(--mint)','var(--yellow)','var(--coral)'].map((color,i)=>{
    const length=302*(mix?.[i]||0)/(total||1);
    const offset=302*(mix?.slice(0,i).reduce((a,b)=>a+b,0)||0)/(total||1);
    return <motion.circle key={color} cx="60" cy="60" r="48" fill="none" stroke={color} strokeWidth="11"
     transform="rotate(-90 60 60)" initial={false}
     animate={{strokeDasharray:Math.max(0,length-3)+' 302',strokeDashoffset:-offset}}
     transition={{duration:reduceMotion?0:.32}}/>;
   })}
   <circle cx="60" cy="60" r="35" fill="none" stroke="var(--outline)" strokeDasharray="2 5"/>
  </svg>
  <div className="orbit-text"><strong key={total}>{total||(value===null?'—':`${pct}%`)}</strong><small>{total?"SOLVED":"OF TARGET"}</small></div>
 </div>
}
export function mosaicDates(weeks=16){
 const end=new Date();end.setHours(12,0,0,0);const sunday=new Date(end);sunday.setDate(end.getDate()-end.getDay());
 return {today:localDay(end),boxes:Array.from({length:weeks*7},(_,i)=>{const d=new Date(sunday);d.setDate(sunday.getDate()-(weeks-1)*7+i);return localDay(d)})};
}
export function ActivityMosaic({calendar,weeks=16,details}:{calendar:Record<string,number>;weeks?:number;details?:Record<string,string[]>}){
 const [day,setDay]=useState<string|null>(null);
 const [tip,setTip]=useState<React.ReactNode>(null);
 const {today,boxes}=mosaicDates(weeks);
 const engineering=details!==undefined;
 return <div className="mosaic-wrap"><Tooltip.Floating label={tip} disabled={!tip||!!day} multiline w={260} offset={15}><div onPointerLeave={()=>setTip(null)} className="mosaic" style={{gridTemplateColumns:`repeat(${weeks},minmax(0,1fr))`}}>{boxes.map((d,i)=>{
  if(d>today)return <div key={d} className="mosaic-cell mosaic-future" aria-hidden="true"/>;
  const n=calendar[d]||0;
  const dateLabel=dayLabel(d,0,'').split(' · ')[0];
  const lines=engineering?(details?.[d]?.length?details[d]:['No recorded activity']):[dayLabel(d,n,n===1?'submission':'submissions').split(' · ')[1]];
  const label=[dateLabel,...lines].join(' · ');
  const tooltip=<div className="mosaic-tooltip"><strong>{dateLabel}</strong>{lines.map((line,i)=><div key={i}>{line}</div>)}</div>;
  const level=engineering?Math.min(n,4):n===0?0:n<3?1:n<6?2:n<10?3:4;
  return <Tooltip key={d} transitionProps={{duration:80}} label={tooltip} multiline w={280} withArrow withinPortal openDelay={0} position="top" events={{hover:false,focus:true,touch:false}}><button type="button" onPointerEnter={e=>{if(e.pointerType==="mouse")setTip(tooltip)}} onClick={()=>{setTip(null);setDay(d)}} style={{animationDelay:Math.floor(i/7)*16+'ms'}} aria-label={label} className="mosaic-cell" data-level={level}/></Tooltip>;
 })}</div></Tooltip.Floating><div className="mosaic-legend"><span>{engineering?'No recorded activity':'Less'}</span>{[0,1,2,3,4].map(x=><i key={x} data-level={x}/>)}<span>{engineering?'4+ sources':'More'}</span></div>
 <Modal opened={!!day} onClose={()=>setDay(null)} centered title={day}>
 {day && (details?.[day]?.length?details[day]:[engineering?'No recorded activity':(calendar[day]||0)+' submissions']).map(line=><p key={line}>{line}</p>)}
 </Modal></div>
}
export function DifficultyStack({easy,medium,hard}:{easy:number;medium:number;hard:number}){
 const total=easy+medium+hard;
 return <><div className="difficulty-bars" aria-label={`Easy ${easy}, medium ${medium}, hard ${hard}`}>
  {[['Easy',easy,'var(--mint)'],['Medium',medium,'var(--yellow)'],['Hard',hard,'var(--coral)']].map(([label,count,color])=><div className="diff-row" key={String(label)}><div className="diff-text"><span>{label}</span><b>{fmt(Number(count))}</b></div><div className="diff-track"><div style={{width:`${total?Number(count)/total*100:0}%`,background:String(color)}}/></div></div>)}
 </div></>;
}
export function RatingTrajectory({onPreview,contests,compact=false,platform='Codeforces'}:{onPreview?:(rating?:number)=>void;contests:{date:number;rating:number;name:string}[];compact?:boolean;platform?:string}){
 const id=useId().replace(/:/g,'');
 const [hover,setHover]=useState<number>();
 const [selected,select]=useState<number>();
 const preview=(index?:number)=>{setHover(index);onPreview?.(index===undefined?undefined:contests.slice(-25)[index]?.rating)};
 if (!contests.length) return <div className="empty-chart">Rating history will appear after your first rated contest sync.</div>;
 const ratings=contests.slice(-25), min=Math.min(...ratings.map(x=>x.rating))-70, max=Math.max(...ratings.map(x=>x.rating))+70;
 const pts=ratings.map((x,i)=>[12+i*(576/Math.max(1,ratings.length-1)),190-((x.rating-min)/(max-min))*155]);
 const poly=pts.map(p=>p.join(',')).join(' ');
 const area=`M${pts[0][0]},190 L${pts.map(p=>p.join(',')).join(' L')} L${pts.at(-1)![0]},190 Z`;
 const index=Math.min(hover??pts.length-1,pts.length-1);
 const last=pts[index];
 const contest=selected===undefined?undefined:ratings[selected];
 const previous=contests[contests.length-ratings.length+(selected??0)-1];
 const at=(svg:SVGSVGElement,x:number)=>{
  const matrix=svg.getScreenCTM();
  const local=matrix?(x-matrix.e)/matrix.a:12;
  return Math.max(0,Math.min(pts.length-1,Math.round((local-12)*(pts.length-1)/576)));
 };
 return <div className={`rating-chart ${compact?'rating-compact':''}`}><svg viewBox="0 0 600 218" width="100%" tabIndex={0} role="slider" aria-label={platform+" contest history. Press Enter for details"}
 aria-valuemin={1} aria-valuemax={pts.length} aria-valuenow={index+1} aria-valuetext={ratings[index].name+' '+ratings[index].rating}
 onPointerMove={e=>{if(e.pointerType==='mouse')preview(at(e.currentTarget,e.clientX))}}
 onPointerLeave={()=>preview()} onBlur={()=>preview()}
 onClick={e=>{select(at(e.currentTarget,e.clientX));preview()}}
 onKeyDown={e=>{
  if(e.key==='Enter'||e.key===' '){e.preventDefault();select(index)}
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();preview(Math.max(0,Math.min(pts.length-1,index+(e.key==='ArrowLeft'?-1:1))))}
 }}>
 <defs><linearGradient id={`r-${id}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#b4a2ff" stopOpacity=".45"/><stop offset="100%" stopColor="#b4a2ff" stopOpacity="0"/></linearGradient></defs>
 {[37,88,140,190].map(y=><line key={y} x1="0" y1={y} x2="600" y2={y} stroke="var(--outline)" strokeDasharray="4 9"/>)}
 <path d={area} fill={`url(#r-${id})`}/><polyline pathLength="1" points={poly} fill="none" stroke="var(--lavender-strong)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
 {pts.map((pt,i)=><circle key={i} cx={pt[0]} cy={pt[1]} r={i===pts.length-1?7:3} fill={i===pts.length-1?'var(--yellow)':'var(--lavender-strong)'} stroke="var(--card)" strokeWidth="3"><title>{ratings[i].name}: {ratings[i].rating}</title></circle>)}
 {hover!==undefined&&<line x1={last[0]} x2={last[0]} y1="20" y2="190" stroke="var(--text)" strokeDasharray="5 5"/>}
 <circle className="chart-pin" cx={last[0]} cy={last[1]} r="8" fill="var(--lavender-strong)" stroke="var(--card)" strokeWidth="3"/>
 <text x={last[0]<80?last[0]+10:last[0]-10} y={Math.max(18,last[1]-16)} textAnchor={last[0]<80?"start":"end"} fill="var(--text)" fontSize="16" fontWeight="800">{ratings[index].rating}</text></svg><div className="axis"><span>{new Date(ratings[0].date*1000).getFullYear()}</span><span>{hover===undefined?'CONTEST RATING':ratings[index].name}</span><span>{hover===undefined?'LATEST':'DETAILS ↗'}</span></div>
 <Modal opened={!!contest} centered onClose={()=>select(undefined)} title={platform+' · Contest details'}>
 {contest&&<><strong>{contest.name}</strong><p>{new Date(contest.date*1000).toLocaleDateString('en-IN',{dateStyle:'long'})}</p>
 <p>Rating {contest.rating} {previous&&' ('+(contest.rating>=previous.rating?'+':'')+(contest.rating-previous.rating)+')'}</p></>}
 </Modal></div>
}
export function PhasesRail({phases,selected,onSelect}:{phases:Phase[];selected:number;onSelect:(id:number)=>void}){
 return <div className="phase-rail">{phases.map((ph,i)=>{const done=ph.milestones.filter(m=>m.done).length,all=ph.milestones.length;return <React.Fragment key={ph.id}>
  {i>0&&<div className="rail-connector"/>}
  <button className={`phase-dot ${selected===ph.id?'selected':''} ${done===all?'complete':''}`} title={`${ph.title} (${done}/${all})`} onClick={()=>onSelect(ph.id)} type="button"><span>{done===all?'✓':String(ph.id).padStart(2,'0')}</span><small>{ph.title.split(' ')[0]}</small></button>
 </React.Fragment>})}</div>
}
export function DecorativeFlower({tone='violet'}:{tone?:'violet'|'yellow'|'mint'}){
 return <div className={`flower flower-${tone}`} aria-hidden="true"><span>✳</span></div>
}
export function StatBadge({label,value}:{label:string;value:string|number}){return <span className="mini-stat"><b>{value}</b><span>{label}</span></span>}
