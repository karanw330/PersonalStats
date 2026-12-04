import { useState } from 'react';
import { Button, Select, Textarea } from '@mantine/core';
import { IconCalendarStats, IconChevronLeft, IconChevronRight, IconDownload, IconPencil, IconCheck } from '@tabler/icons-react';
import type { DashboardData } from '../types';
import type { LocalChanges } from '../lib/preferences';
import { emptyReflection, knownMonths, localDate, monthLabel, monthReport, monthShift, type Reflection } from '../lib/monthly-report';

const signed=(n:number)=>n>0?'+'+n:String(n);
const metric=(v:{value:number}|null)=>v?signed(v.value):'—';
const count=(value:number|null)=>value===null?'—':String(value);
const compare=(value:number|null,prior:number|null)=>value!==null&&prior!==null?signed(value-prior)+' vs prior month':'';
export function Review({data,changes,update}:{data:DashboardData;changes:LocalChanges;update:(n:LocalChanges)=>Promise<void>}){
 const today=localDate(),current=today.slice(0,7);
 const [month,setMonth]=useState(current);
 const months=knownMonths(data,changes,today);
 const earliest=months.at(-1)||current;
 const report=monthReport(data,changes,month,today);
 const previousMonth=monthShift(month,-1);
 const prev=monthReport(data,changes,previousMonth,today);
 const [editing,setEditing]=useState(false);
 const [draft,setDraft]=useState<Reflection>(emptyReflection);
 const [saving,setSaving]=useState(false);
 const switchMonth=(m:string)=>{setMonth(m);setEditing(false)};
 const allMonths:string[]=[];
 for(let m=current;m>=earliest&&allMonths.length<1200;m=monthShift(m,-1))allMonths.push(m);
 const chefCoverage=report.chefObserved?.slice(0,7)===month?'Recorded through '+report.chefObserved:'From available history';
 const stats=[
  {label:'LeetCode solved change',value:metric(report.lcChange),prior:metric(prev.lcChange),comparison:report.lcChange&&prev.lcChange?signed(report.lcChange.value-prev.lcChange.value)+' vs prior month':'',detail:report.lcChange?'Observed '+report.lcChange.start+' → '+report.lcChange.end:'No prior and current month observations'},
  {label:'Codeforces rating change',value:metric(report.rating),prior:metric(prev.rating),comparison:report.rating&&prev.rating?signed(report.rating.value-prev.rating.value)+' vs prior month':'',detail:report.rating?'Observed '+report.rating.start+' → '+report.rating.end:'Insufficient rating history'},
  {label:'CodeChef rating change',value:metric(report.chefRating),prior:metric(prev.chefRating),comparison:compare(report.chefRating?.value??null,prev.chefRating?.value??null),detail:report.chefRating?'Observed '+report.chefRating.start+' → '+report.chefRating.end:'Insufficient rating history'},
  {label:'CodeChef rated contests',value:count(report.chefContestCount),prior:count(prev.chefContestCount),comparison:compare(report.chefContestCount,prev.chefContestCount),detail:report.chefContestCount===null?'No contest history available':chefCoverage},
  {label:'CodeChef active days',value:count(report.chefActivity),prior:count(prev.chefActivity),comparison:compare(report.chefActivity,prev.chefActivity),detail:report.chefActivity===null?'No activity history available':chefCoverage},
  {label:'Milestone completions',value:String(report.deliveries.length),prior:String(prev.deliveries.length),comparison:prev.deliveries.length?signed(report.deliveries.length-prev.deliveries.length)+' vs prior month':'',detail:'Locally recorded completion events'},
  {label:'Recorded active days',value:report.active+' / '+report.elapsed,prior:prev.active+' / '+prev.elapsed,comparison:prev.hasActivity?signed(Math.round(100*report.active/report.elapsed)-Math.round(100*prev.active/prev.elapsed))+' pp vs prior month':'',detail:'From available engineering activity'}
 ];
 const groups=new Map<string,typeof report.deliveries>();
 for(const item of report.deliveries){const list=groups.get(item.project)||[];list.push(item);groups.set(item.project,list)}
 const reflection=editing?draft:report.reflection;
 const save=async()=>{setSaving(true);try{await update({...changes,reflections:{...changes.reflections,[month]:draft}});setEditing(false)}finally{setSaving(false)}};
 const download=()=>{
  const lines=['# Engineering growth report — '+monthLabel(month),'','## Monthly growth',...stats.map(s=>'- '+s.label+': '+s.value+' (prior month: '+s.prior+(s.comparison?', '+s.comparison:'')+')'+' — '+s.detail),'','## Recorded activity',...report.activity.map(a=>'- '+a.label+': '+a.days+' active days'),'','## Completed deliverables',...([...groups].flatMap(([name,items])=>['### '+name,...items.map(m=>'- '+m.date+' · '+m.id+(m.title?' — '+m.title:''))]))];
  if(!report.deliveries.length)lines.push('No dated milestone completions recorded.');
  lines.push('','## Reflection','### Achievements',reflection.wins||'Not recorded','### Setbacks and lessons',reflection.lessons||'Not recorded','### Next month priorities',reflection.next||'Not recorded','','## Data limitations','Activity counts are based on available history and may be incomplete. Solved and rating changes use dated observations, not assumed month-end values. Milestone events and reflections are local to this device.');
  const url=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/markdown'}));const a=document.createElement('a');a.href=url;a.download='engineering-growth-'+month+'.md';a.click();setTimeout(()=>URL.revokeObjectURL(url),500);
 };
 return <div className="monthly-reports">
  <section className="bento-card monthly-toolbar"><div className="card-title"><span className="card-icon lavender-icon"><IconCalendarStats size={22}/></span><div><h2>Monthly engineering report</h2><small className="monthly-muted">{month===current?'Month to date':'Historical review'}</small></div></div><div className="monthly-controls"><button className="circle-more" type="button" disabled={month<=earliest||saving} aria-label="Previous month" onClick={()=>switchMonth(previousMonth)}><IconChevronLeft size={18}/></button><Select aria-label="Report month" data={allMonths.map(m=>({value:m,label:monthLabel(m)}))} value={month} onChange={m=>m&&switchMonth(m)} allowDeselect={false} disabled={saving}/><button className="circle-more" type="button" disabled={month>=current||saving} aria-label="Next month" onClick={()=>switchMonth(monthShift(month,1))}><IconChevronRight size={18}/></button><Button size="sm" leftSection={<IconDownload size={16}/>} onClick={download}>Export Markdown</Button></div></section>
  <section className="bento-card monthly-comparison"><div className="card-head"><div className="card-title"><h2>Growth compared with {monthLabel(previousMonth)}</h2></div></div><div className="monthly-table"><div className="monthly-table-head"><span>Metric</span><span>{monthLabel(month)}</span><span>{monthLabel(previousMonth)}</span><span>Change / coverage</span></div>{stats.map(s=><div className="monthly-table-row" key={s.label}><strong>{s.label}</strong><b>{s.value}</b><span>{s.prior}</span><div>{s.comparison&&<strong>{s.comparison}</strong>}<small>{s.detail}</small></div></div>)}</div><p className="monthly-muted">Comparisons use available dated observations. The current month is partial; missing history is not proof of inactivity.</p></section>
  <div className="monthly-detail-grid">
   <section className="bento-card"><div className="card-head"><div className="card-title"><h2>Completed deliverables</h2></div><span className="little-pill">{report.deliveries.length} RECORDED</span></div>{groups.size?[...groups].map(([name,items])=><div className="monthly-delivery-group" key={name}><h3>{name}</h3>{items.map(item=><div key={item.date+item.id} className="monthly-delivery"><IconCheck size={16}/><div><strong>{item.id}{item.title?' — '+item.title:''}</strong><small>{item.date}</small></div></div>)}</div>):<p className="muted-note">No dated milestone completions recorded for this month.</p>}</section>
   <section className="bento-card"><div className="card-head"><div className="card-title"><h2>Activity distribution</h2></div></div>{report.activity.map((a,i)=><div className="monthly-activity" key={a.label}><div><span>{a.label}</span><b>{a.days} days</b></div><div className="diff-track"><div style={{width:(100*a.days/Math.max(1,report.elapsed))+'%',background:['var(--lavender)','var(--mint)','var(--yellow)','var(--coral)','var(--lavender-strong)'][i]}}/></div></div>)}<p className="monthly-muted">One day can count toward multiple sources.</p></section>
  </div>
  <section className="bento-card"><div className="card-head"><div className="card-title"><h2>Monthly reflection</h2></div>{editing?<Button size="sm" variant="subtle" disabled={saving} onClick={()=>setEditing(false)}>Cancel</Button>:<Button size="sm" variant="light" leftSection={<IconPencil size={15}/>} onClick={()=>{setDraft({...report.reflection});setEditing(true)}}>Edit reflection</Button>}</div><div className="monthly-reflection">{([['wins','Achievements and skills acquired'],['lessons','Setbacks and lessons learned'],['next','Priorities for next month']] as const).map(([key,label])=>editing?<Textarea key={key} label={label} value={draft[key]} onChange={e=>setDraft(d=>({...d,[key]:e.currentTarget.value}))} autosize minRows={3}/>:<div key={key}><strong>{label}</strong><p>{report.reflection[key]||'Not recorded yet.'}</p></div>)}</div>{editing&&<Button mt="md" loading={saving} onClick={()=>void save()}>Save reflection</Button>}<p className="monthly-muted">Reflections and milestone history are included in your encrypted local backup.</p></section>
 </div>;
}
