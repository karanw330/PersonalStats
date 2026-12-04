import type { DashboardData, Snapshot } from '../types';
import type { LocalChanges } from './preferences';

export type MonthlyMetric = {date:string;value:number};
export type MonthArchive = Record<string,{leetcode?:MonthlyMetric;codeforces?:MonthlyMetric}>;
export type Reflection = {wins:string;lessons:string;next:string};
export const emptyReflection:Reflection={wins:'',lessons:'',next:''};
export function monthShift(month:string,offset:number){
 const [y,m]=month.split('-').map(Number);
 const d=new Date(Date.UTC(y,m-1+offset,1));
 return d.toISOString().slice(0,7);
}
export function localDate(date=new Date()){
 return date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0');
}
export function monthLabel(month:string){return new Date(month+'-01T12:00:00Z').toLocaleDateString('en-IN',{month:'long',year:'numeric',timeZone:'UTC'})}
export function mergeArchive(archive:MonthArchive={},snapshots:Snapshot[]=[]):MonthArchive{
 const next:MonthArchive={...archive};
 for(const s of snapshots){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(s.date))continue;
  const month=s.date.slice(0,7),entry={...next[month]};
  for(const key of ['leetcode','codeforces'] as const){
   const value=s[key];if(value!==null&&Number.isFinite(value)&&(!entry[key]||entry[key]!.date<s.date))entry[key]={date:s.date,value};
  }
  next[month]=entry;
 }
 return next;
}
export function metricChange(archive:MonthArchive,month:string,key:'leetcode'|'codeforces'){
 const start=archive[monthShift(month,-1)]?.[key],end=archive[month]?.[key];
 return start&&end?{value:end.value-start.value,start:start.date,end:end.date}:null;
}
function dayOfUnix(seconds:number){return Number.isFinite(seconds)&&seconds>0?new Date(seconds*1000).toISOString().slice(0,10):''}
export function monthReport(data:DashboardData,changes:LocalChanges,month:string,today=localDate()){
 const archive=mergeArchive(data.monthlyArchive,data.weekly);
 const observed=data.updatedAt.slice(0,10);
 if(observed<=today){for(const key of ['leetcode','codeforces'] as const){const value=key==='leetcode'?data.leetcode.solved:data.codeforces.rating;if(data.sources[key]?.error===null&&value!==null&&Number.isFinite(value)){const m=observed.slice(0,7),entry={...archive[m]};if(!entry[key]||entry[key]!.date<=observed)entry[key]={date:observed,value};archive[m]=entry}}}
 const monthEnd=monthShift(month,1)+'-01';
 const hasDay=(day:string)=>day.startsWith(month+'-')&&day<=today;
 const fromCalendar=(calendar:Record<string,number>|undefined)=>new Set(Object.entries(calendar||{}).filter(([d,n])=>hasDay(d)&&n>0).map(([d])=>d));
 const lc=fromCalendar(data.leetcode.calendar),gh=fromCalendar(data.github.activity),cf=fromCalendar(data.codeforces.calendar),milestones=new Set<string>();
 for(const entry of data.leetcode.recent){const d=entry.date.slice(0,10);if(hasDay(d))lc.add(d)}
 for(const entry of data.github.recent){const d=entry.date.slice(0,10);if(hasDay(d))gh.add(d)}
 for(const entry of data.github.prs){const d=entry.mergedAt.slice(0,10);if(hasDay(d))gh.add(d)}
 for(const entry of data.codeforces.contests){const d=dayOfUnix(entry.date);if(hasDay(d))cf.add(d)}
 const chef=data.codechef;
 const chefObserved=data.sources.codechef?.updatedAt?.slice(0,10);
 const chefThrough=chefObserved&&chefObserved<today?chefObserved:today;
 const chefContests=(chef?.contests||[]).filter(c=>dayOfUnix(c.date)&&dayOfUnix(c.date)<=chefThrough).sort((a,b)=>a.date-b.date);
 const chefMonthContests=chefContests.filter(c=>hasDay(dayOfUnix(c.date)));
 const chefDays=fromCalendar(chef?.calendar);
 for(const c of chefMonthContests)chefDays.add(dayOfUnix(c.date));
 const chefFirstContest=dayOfUnix(chefContests[0]?.date);
 const chefSubmissionDays=Object.entries(chef?.calendar||{}).filter(([,count])=>count>0).map(([day])=>day);
 const chefFirstDay=[chefFirstContest,...chefSubmissionDays].filter(Boolean).sort()[0];
 const chefMonthObserved=Boolean(chef&&month<=chefThrough.slice(0,7));
 const chefActivity=chefDays.size||(chefMonthObserved&&chefFirstDay&&chefFirstDay<monthEnd?0:null);
 const chefContestCount=chefMonthContests.length||(chefMonthObserved&&chefFirstContest&&chefFirstContest<monthEnd?0:null);
 const chefBefore=chefContests.filter(c=>dayOfUnix(c.date)<month+'-01').at(-1);
 const chefAfter=chefContests.filter(c=>dayOfUnix(c.date)<monthEnd).at(-1);
 const chefRating=chefMonthObserved&&chefBefore&&chefAfter
  ?{value:chefAfter.rating-chefBefore.rating,start:dayOfUnix(chefBefore.date),end:dayOfUnix(chefAfter.date)}:null;
 const deliveries:{date:string;project:string;id:string;title:string}[]=[];
 const projectTitles=new Map<string,Map<string,string>>();
 projectTitles.set('AWS Billing Pipeline',new Map(data.phases.flatMap(p=>p.milestones.map(m=>[m.id,m.title] as const))));
 for(const p of changes.projects||[])projectTitles.set(p.name,new Map(p.phases.flatMap(ph=>ph.milestones.map(m=>[m.id,m.title] as const))));
 for(const [day,ids] of Object.entries(changes.milestoneActivity||{})){
  if(!hasDay(day)||!ids.length)continue;milestones.add(day);
  for(const raw of new Set(ids)){
   const split=raw.lastIndexOf(' / '),project=split>=0?raw.slice(0,split):'AWS Billing Pipeline',id=split>=0?raw.slice(split+3):raw;
   deliveries.push({date:day,project,id,title:projectTitles.get(project)?.get(id)||''});
  }
 }
 deliveries.sort((a,b)=>a.date.localeCompare(b.date)||a.project.localeCompare(b.project)||a.id.localeCompare(b.id));
 const active=new Set([...lc,...gh,...cf,...chefDays,...milestones]).size;
 const elapsed=month===today.slice(0,7)?Number(today.slice(8,10)):new Date(Date.UTC(Number(month.slice(0,4)),Number(month.slice(5,7)),0)).getUTCDate();
 // Rating history can establish a month change without a snapshot, provided a prior rating is known.
 const contests=data.codeforces.contests.filter(c=>dayOfUnix(c.date)&&dayOfUnix(c.date)<=today).sort((a,b)=>a.date-b.date);
 const before=contests.filter(c=>dayOfUnix(c.date)<month+'-01').at(-1);
 const after=contests.filter(c=>dayOfUnix(c.date)<monthEnd).at(-1);
 const rating=before&&after?{value:after.rating-before.rating,start:dayOfUnix(before.date),end:dayOfUnix(after.date)}:metricChange(archive,month,'codeforces');
 const lcChange=metricChange(archive,month,'leetcode');
 return {month,elapsed,active,activity:[{label:'LeetCode',days:lc.size},{label:'GitHub',days:gh.size},{label:'Codeforces',days:cf.size},{label:'Project milestones',days:milestones.size},
  ...(chefActivity===null?[]:[{label:'CodeChef',days:chefActivity}])],deliveries,lcChange,rating,
  chefRating,chefContestCount,chefActivity,chefObserved,reflection:changes.reflections?.[month]||emptyReflection,hasActivity:active>0};
}
export function knownMonths(data:DashboardData,changes:LocalChanges,today=localDate()){
 const months=new Set([today.slice(0,7),...Object.keys(data.monthlyArchive||{}),...data.weekly.map(s=>s.date.slice(0,7)),...Object.keys(changes.reflections||{}),...Object.keys(changes.milestoneActivity||{}).map(d=>d.slice(0,7))]);
 for(const calendar of [data.leetcode.calendar,data.github.activity,data.codeforces.calendar,data.codechef?.calendar])for(const [day,count] of Object.entries(calendar||{}))if(count>0)months.add(day.slice(0,7));
 for(const c of [...data.codeforces.contests,...(data.codechef?.contests||[])])if(dayOfUnix(c.date))months.add(dayOfUnix(c.date).slice(0,7));
 return [...months].filter(m=>/^\d{4}-(0[1-9]|1[0-2])$/.test(m)&&m<=today.slice(0,7)).sort().reverse();
}
