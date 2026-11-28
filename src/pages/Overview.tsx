import { IconArrowUpRight, IconBolt, IconBrandGithub, IconCode, IconGitPullRequest, IconRosette, IconFlame, IconChevronRight, IconArrowRight, IconChartArcs, IconClock } from '@tabler/icons-react';
import type { DashboardData, NavPage } from '../types';
import { ActivityMosaic, mosaicDates, GoalOrbit, DifficultyStack, DecorativeFlower, PhasesRail, RatingTrajectory } from '../components/Visuals';
import { completed, fmt, fraction, statusData, totalMilestones } from '../lib/utils';
import { useState } from 'react';
export function Overview({data,navigate,milestoneActivity={}}:{data:DashboardData;navigate:(p:NavPage)=>void;milestoneActivity?:Record<string,string[]>}){
 const lc=data.leetcode,gh=data.github,cf=data.codeforces;const milestones=completed(data.phases),total=totalMilestones(data.phases);
 const {today,boxes}=mosaicDates();
 const dates=boxes.filter(d=>d<=today);
 const details:Record<string,string[]>={};
 const calendar:Record<string,number>={};
 const lcAccepted=new Map<string,Set<string>>();
 for(const entry of lc.recent){
  if(entry.status!=='Accepted'||!entry.date||!entry.title)continue;
  const day=entry.date.slice(0,10),titles=lcAccepted.get(day)||new Set<string>();
  titles.add(entry.title);lcAccepted.set(day,titles);
 }
 const ghRepos=new Map<string,Set<string>>();
 for(const event of [...gh.recent.map(x=>({date:x.date,repo:x.repo})),...gh.prs.map(x=>({date:x.mergedAt,repo:x.repo}))]){
  if(!event.date)continue;
  const day=event.date.slice(0,10),repos=ghRepos.get(day)||new Set<string>();
  if(event.repo)repos.add(event.repo);ghRepos.set(day,repos);
 }
 const cfDays=new Set(cf.contests.filter(x=>Number.isFinite(x.date)&&x.date>0).map(x=>new Date(x.date*1000).toISOString().slice(0,10)));
 const quantity=(n:number,word:string)=>`${n} ${word}${n===1?'':'s'}`;
 for(const day of dates){
  const activity:string[]=[];
  const lcCount=lc.calendar[day]||0,accepted=lcAccepted.get(day)?.size||0;
  if(lcCount||accepted)activity.push('LeetCode: '+[accepted?'at least '+quantity(accepted,'accepted problem'):'',lcCount?quantity(lcCount,'submission'):''].filter(Boolean).join(' · '));
  const ghCount=gh.activity[day]||0,repos=[...(ghRepos.get(day)||[])];
  if(ghCount||ghRepos.has(day))activity.push('GitHub: '+[ghCount?quantity(ghCount,'recorded contribution/activity'):'Activity recorded',repos.length?repos.join(', '):''].filter(Boolean).join(' · '));
  const cfCount=cf.calendar?.[day]||0,cfSolved=cf.solvedCalendar?.[day]||0;
  if(cfCount||cfSolved||cfDays.has(day))activity.push('Codeforces: '+[cf.solvedCalendar!==undefined&&(cfCount||cfSolved)?quantity(cfSolved,'accepted problem'):'',cfCount?quantity(cfCount,'submission'):'',cfDays.has(day)?'Rated contest recorded':''].filter(Boolean).join(' · '));
  const ids=milestoneActivity[day]||[];
  if(ids.length)activity.push('Milestones: '+ids.join(', '));
  details[day]=activity;calendar[day]=activity.length;
 }
 const activeDays=dates.filter(day=>calendar[day]>0).length;
 const monthDays=dates.filter(day=>day.slice(0,7)===today.slice(0,7));
 const monthActive=monthDays.filter(day=>calendar[day]>0).length;
 const [phase,setPhase]=useState(Math.max(1,data.phases.find(p=>p.milestones.some(m=>!m.done))?.id||1));
 const active=data.phases.find(p=>p.id===phase)||data.phases[0];
 const summaries=[{label:'LEETCODE SOLVED',value:fmt(lc.solved),sub:`of ${data.goals.leetcodeTarget} target`,tint:'violet',icon:<IconCode size={21}/>,href:`https://leetcode.com/u/${encodeURIComponent(lc.username)}/`},
 {label:'GITHUB REPOS',value:fmt(gh.publicRepos),sub:'public repositories',tint:'yellow',icon:<IconBrandGithub size={21}/>,href:`https://github.com/${encodeURIComponent(gh.username)}`},
 {label:'CODEFORCES',value:fmt(cf.rating),sub:cf.rank||'rating not yet synced',tint:'mint',icon:<IconBolt size={21}/>,href:`https://codeforces.com/profile/${encodeURIComponent(cf.handle)}`},
 {label:'AWS MILESTONES',value:`${milestones}/${total}`,sub:`${fraction(milestones,total)}% of checklist`,tint:'pink',icon:<IconRosette size={21}/>,page:'projects' as NavPage}];
 return <>
 <div className="summary-strip">{summaries.map(x=>{
 const body=<><div className="tile-top"><span>{x.label}</span><i>{x.icon}</i></div><div className="tile-number">{x.value}</div><div className="tile-bottom"><span>{x.sub}</span><IconArrowUpRight size={16}/></div></>;
 return x.href?<a key={x.label} className={`summary-tile tile-${x.tint}`} href={x.href} target="_blank" rel="noreferrer">{body}</a>:<button key={x.label} className={`summary-tile tile-${x.tint}`} onClick={()=>navigate(x.page||'projects')}>{body}</button>;
 })}</div>
 <div className="bento-grid overview-grid">
  <section className="bento-card orbit-card span-5"><div className="card-head"><div className="card-title"><span className="card-icon yellow-icon"><IconFlame size={22}/></span><h2>The 100 club</h2></div><a className="circle-more" aria-label="Open LeetCode" href={`https://leetcode.com/u/${encodeURIComponent(lc.username)}/`} target="_blank" rel="noreferrer"><IconArrowUpRight size={19}/></a></div><div className="orbit-center"><GoalOrbit value={lc.solved} target={data.goals.leetcodeTarget} size={124}/><div className="orbit-copy"><span>LEETCODE</span><strong>{fmt(lc.solved)}<small> / {data.goals.leetcodeTarget}</small></strong><p>{lc.solved===null?"Solved count unavailable":`${Math.max(0,data.goals.leetcodeTarget-lc.solved)} remaining`}</p><span className="yellow-chip">TARGET {data.goals.targetDate.slice(0,4)}</span></div></div></section>
  <section className="bento-card work-card span-7"><div className="card-head"><div className="card-title"><span className="card-icon lavender-icon"><IconChartArcs size={22}/></span><h2>Development consistency</h2></div><span className="little-pill">16 WEEKS</span></div>
   <div className="engineering-body"><div className="engineering-calendar"><ActivityMosaic calendar={calendar} details={details}/><div className="engineering-range"><span>{dates[0]}</span><span>{today}</span></div></div>
   <div className="engineering-summary"><div><strong>{activeDays}<small> / {dates.length}</small></strong><span>Active days</span></div><div><strong>{monthActive}<small> / {monthDays.length}</small></strong><span>Active this month</span></div></div>
   </div><div className="sync-label engineering-note">LeetCode · GitHub · Codeforces · Milestones. Dates for milestones are tracked locally from new completions.</div>
  </section>
  <section className="bento-card difficulty-card span-5"><div className="card-head"><div className="card-title"><span className="card-icon pink-icon"><IconCode size={22}/></span><h2>Difficulty mix</h2></div><a className="circle-more" aria-label="Open LeetCode" href={`https://leetcode.com/u/${encodeURIComponent(lc.username)}/`} target="_blank" rel="noreferrer"><IconArrowUpRight size={19}/></a></div><p className="muted-note">LeetCode problems solved by difficulty</p><DifficultyStack {...lc.difficulty}/></section>
  <section className="bento-card phases-card span-7"><div className="card-head"><div className="card-title"><span className="card-icon mint-icon"><IconRosette size={22}/></span><h2>Current mission</h2></div><button className="circle-more" onClick={()=>navigate('projects')} aria-label="Open projects"><IconArrowUpRight size={19}/></button></div><div className="mission-banner"><div><span>THE PROJECT</span><h3>AWS Billing Pipeline</h3><p>Five phases. One resilient, event-driven system.</p></div><DecorativeFlower tone="mint"/></div>
   <PhasesRail phases={data.phases} selected={phase} onSelect={setPhase}/>
   <div className="mission-bottom"><div><span className="overline">PHASE {String(active.id).padStart(2,'0')}</span><b>{active.title}</b><small>{active.milestones.filter(m=>m.done).length}/{active.milestones.length} milestones completed</small></div><button className="bubble-arrow" onClick={()=>navigate('projects')} aria-label="See milestone details"><IconArrowRight size={20}/></button></div>
  </section>
  <section className="bento-card rating-card span-5"><div className="card-head"><div className="card-title"><span className="card-icon lavender-icon"><IconBolt size={22}/></span><h2>Rating pulse</h2></div><a className="circle-more" aria-label="Open Codeforces" href={`https://codeforces.com/profile/${encodeURIComponent(cf.handle)}`} target="_blank" rel="noreferrer"><IconArrowUpRight size={19}/></a></div><div className="rating-number">{fmt(cf.rating)}<span>Codeforces</span></div><RatingTrajectory contests={cf.contests} compact/></section>
  <section className="bento-card review-card span-7"><div className="card-head"><div className="card-title"><span className="card-icon yellow-icon"><IconClock size={22}/></span><h2>Worth revisiting</h2></div><span className="little-pill">{data.backlog.length} PROBLEMS</span></div><div className="backlog-teasers">{data.backlog.map((p,i)=><div className="teaser-row" key={`${p.title}-${i}`}><span className={`teaser-num color-${i%3}`}>{String(i+1).padStart(2,'0')}</span><span className="teaser-name"><b>{p.title}</b><small>{p.topic}</small></span><span className={`priority-chip ${p.priority.toLowerCase()}`}>{p.priority}</span></div>)}{!data.backlog.length&&<p className="muted-note">No revision problems saved.</p>}</div></section>
 </div></>;
}
