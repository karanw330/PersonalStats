import { Encore } from "./components/Encore";
import { flushSync } from 'react-dom';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Popover, ActionIcon, Button, PasswordInput, useMantineColorScheme, Tooltip, Menu, Modal, Badge } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconArrowRight, IconBolt, IconChartDots3, IconLayoutDashboard, IconLock, IconLockOpen, IconMoon, IconRefresh, IconSettings, IconSun, IconTimeline, IconChartBar, IconDownload, IconUpload, IconShieldLock, IconX } from '@tabler/icons-react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import type { DashboardData, NavPage } from './types';
import { loadDashboard } from './lib/crypto';
import { refreshPublicData } from './lib/live-refresh';
import { eraseLegacyResumeStorage } from './lib/legacy-resume-cleanup';
import { loadLocalChanges, saveLocalChanges, exportChanges, importChanges, type LocalChanges } from './lib/preferences';
import { prettyDate } from './lib/utils';
import { Overview } from './pages/Overview';
import { Projects } from './pages/Projects';
import { Review } from './pages/Review';

const NAV: {id:NavPage;label:string;Icon:typeof IconBolt}[]=[
 {id:'overview',label:'Dashboard',Icon:IconLayoutDashboard},
 {id:'projects',label:'Projects',Icon:IconTimeline},
{id:'review',label:'Reports',Icon:IconChartBar}
];
const IDLE_MS=15*60_000;
// Roadmap text is displayed as plain text, including older encrypted snapshots.
const plainRoadmapText=(value:string)=>value.replace(/\*\*([^*\n]+)\*\*/g,'$1').replace(/__([^_\n]+)__/g,'$1').replace(/`([^`\n]+)`/g,'$1').replace(/(^|\s)\*([^*\n]+)\*(?=\s|[.,;:!?)]|$)/g,'$1$2');
const resolveHash=():NavPage=>{const h=location.hash.replace('#','');return NAV.find(n=>n.id===h)?.id||'overview'};
export default function App(){
 const {colorScheme,setColorScheme}=useMantineColorScheme();
 const reduceMotion=useReducedMotion();
 const [page,setPage]=useState<NavPage>(resolveHash);
 const [password,setPassword]=useState('');const [entered,setEntered]=useState('');
 const [data,setData]=useState<DashboardData|null>(null);const [changes,setChanges]=useState<LocalChanges|null>(null);
 const [error,setError]=useState('');const [loading,setLoading]=useState(false);const [refreshing,setRefreshing]=useState(false);
 const [settings,setSettings]=useState(false);
 const [importing,setImporting]=useState(false);
 const lastActivity=useRef(Date.now());
 // Delete only the retired Resume Hub database; keep all current workspace preferences.
 useEffect(() => {
  void eraseLegacyResumeStorage().then(result => {
   if(result==='blocked' || result==='error'){
    notifications.show({color:'orange',title:'Old resume cleanup incomplete',message:'Close other DevPulse tabs and reload to retry deleting old resume data.'});
   }
  });
 }, []);

 const [success,setSuccess]=useState(false);
 const [direction,setDirection]=useState(1);
 useEffect(()=>{
  if(!success)return;
  const timer=setTimeout(()=>setSuccess(false),1700);
  return ()=>clearTimeout(timer);
 },[success]);
 const navigate=(v:NavPage)=>{
  setDirection(NAV.findIndex(n=>n.id===v)>NAV.findIndex(n=>n.id===page)?1:-1);
  setPage(v);location.hash=v;
 };
 const theme=(e:React.MouseEvent<HTMLButtonElement>)=>{
  const change=()=>setColorScheme(colorScheme==='dark'?'light':'dark');
  if(reduceMotion||!document.startViewTransition)return change();
  const box=e.currentTarget.getBoundingClientRect();
  const x=box.left+box.width/2,y=box.top+box.height/2;
  const transition=document.startViewTransition(()=>flushSync(change));
  transition.ready.then(()=>{
   document.documentElement.animate({clipPath:[0,Math.hypot(innerWidth,innerHeight)].map(r=>'circle('+r+'px at '+x+'px '+y+'px)')},
    {duration:440,easing:'ease-out',pseudoElement:'::view-transition-new(root)'});
  }).catch(()=>{});
 };
 const lock=()=>{setData(null);setChanges(null);setPassword('');setEntered('');setPage('overview');setSettings(false);location.hash='';};
 useEffect(()=>{const h=()=>setPage(resolveHash());window.addEventListener('hashchange',h);return()=>window.removeEventListener('hashchange',h)},[]);
 useEffect(()=>{if(!data)return;const activity=()=>lastActivity.current=Date.now();for(const ev of ['pointerdown','keydown','touchstart','scroll'])window.addEventListener(ev,activity,{passive:true});const interval=setInterval(()=>{if(Date.now()-lastActivity.current>IDLE_MS)lock()},15_000);const visibility=()=>{if(document.visibilityState==='visible'&&Date.now()-lastActivity.current>IDLE_MS)lock()};document.addEventListener('visibilitychange',visibility);return()=>{clearInterval(interval);document.removeEventListener('visibilitychange',visibility);for(const ev of ['pointerdown','keydown','touchstart','scroll'])window.removeEventListener(ev,activity)}},[data]);
 async function unlock(e?:React.FormEvent){e?.preventDefault();if(!entered.trim())return;setLoading(true);setError('');try{
  const result=await loadDashboard(entered);if(result.schema!==1||!result.phases)throw new Error('Invalid dashboard data');
  const local=await loadLocalChanges(entered);setPassword(entered);setData(result);
  // Old locally imported/checkmarked milestones must never shadow the canonical updated roadmap.
  const migrated=local&&result.roadmapRevision&&local.roadmapRevision!==result.roadmapRevision
    ? {...local,milestones:{},phases:undefined,roadmapRevision:result.roadmapRevision}
    : local;
  setChanges(migrated||{milestones:{},backlog:result.backlog,goals:result.goals,roadmapRevision:result.roadmapRevision});
  if(migrated&&migrated!==local)await saveLocalChanges(migrated,entered);setEntered('');lastActivity.current=Date.now();
 }catch(ex){setError(ex instanceof Error?ex.message:'Unable to unlock dashboard.');}finally{setLoading(false)}}
 const refresh=async()=>{if(!data||refreshing)return;setSuccess(false);setRefreshing(true);try{
  const result=await refreshPublicData(data,password);setData(result.data);
  const failures=Object.entries(result.errors).map(([key,message])=>key+': '+message);
  setSuccess(!!result.refreshed.length&&!failures.length);
  notifications.show({color:result.refreshed.length?(failures.length?'yellow':'green'):'red',
   title:result.refreshed.length?'Refresh complete':'Live refresh unavailable',
   message:(result.refreshed.length?'Updated: '+result.refreshed.join(', ')+'. ':'')+(result.snapshotChanged?'New deployed snapshot loaded. ':'')+(failures.length?'Failed: '+failures.join('; '):'All public sources fetched.')});
 }catch(ex){notifications.show({color:'red',title:'Refresh failed',message:ex instanceof Error?ex.message:'Unknown error'});}finally{setRefreshing(false)}};
 const updateChanges=async(next:LocalChanges)=>{setChanges(next);try{await saveLocalChanges(next,password)}catch{notifications.show({color:'red',message:'Could not save changes locally'})}};
 const view=useMemo(()=>{if(!data)return null;const local=changes||{milestones:{},backlog:data.backlog,goals:data.goals};return {...data,backlog:local.backlog,goals:local.goals,phases:(data.roadmapRevision ? data.phases : (local.phases||data.phases)).map(p=>({...p,title:plainRoadmapText(p.title),subtitle:plainRoadmapText(p.subtitle),exitCriteria:plainRoadmapText(p.exitCriteria),milestones:p.milestones.map(m=>({...m,title:plainRoadmapText(m.title),description:plainRoadmapText(m.description),done:local.milestones[m.id]??m.done}))}))}},[data,changes]);
 const configButton=()=>setSettings(true);
 if(!view)return <div className="auth-stage">
  <div className="auth-light auth-light-1"/><div className="auth-light auth-light-2"/>
  <div className="auth-card"><div className="logo-symbol"><IconBolt size={27} stroke={2.5}/></div><div className="auth-eyebrow">YOUR PRIVATE ENGINEERING OS / 001</div>
  <h1>Progress, but<br/><em>make it personal.</em></h1><p>All the work you've put in. One beautiful place to see it.</p>
  <div className="auth-wave" aria-hidden="true"><span/><span/><span/><span/><span/><span/><span/><span/><span/><span/><span/><span/></div>
  <form onSubmit={unlock} className="unlock-form"><PasswordInput label="Unlock your workspace" placeholder="Enter your strong passphrase" size="lg" value={entered} onChange={e=>setEntered(e.currentTarget.value)} leftSection={<IconLock size={17}/>} autoComplete="current-password" />
   {error&&<p role="alert" className="error-msg">{error}</p>}
   <Button size="lg" type="submit" fullWidth loading={loading} rightSection={<IconArrowRight size={18}/>}>Unlock dashboard</Button>
  </form><div className="auth-foot"><IconShieldLock size={16}/> Encrypted data · Decrypted only in your browser</div></div>
  <div className="auth-caption">DEVPULSE <span>✳</span> ENGINEERING, IN MOTION</div>
 </div>;
 return <div className="app-stage" aria-busy={refreshing} onPointerMove={e=>{
  if(reduceMotion||e.pointerType!=='mouse')return;
  const card=(e.target as Element).closest<HTMLElement>('.summary-tile,.bento-card');
  if(!card)return;
  const rect=card.getBoundingClientRect();
  card.style.setProperty('--pointer', (e.clientX-rect.left)+'px '+(e.clientY-rect.top)+'px');
 }}>{refreshing&&<div className="refresh-line"/>}<div className="app-shell">
  <header className="topbar"><div className="brand" onClick={()=>navigate('overview')} role="button" tabIndex={0} onKeyDown={e=>e.key==='Enter'&&navigate('overview')}><span className="brand-mark"><IconBolt size={23}/></span><span className="brand-name">devpulse<span>.</span></span></div>
   <nav className="nav-pills" aria-label="Main navigation">{NAV.map(({id,label,Icon})=><button type="button" key={id} className={`nav-pill ${page===id?'active':''}`} onClick={()=>navigate(id)} aria-current={page===id?'page':undefined}>{page===id&&<motion.span layoutId="active-nav-pill" className="nav-pill-background" transition={reduceMotion?{duration:0}:{type:'spring',stiffness:420,damping:37}}/>}<Icon size={17} stroke={1.75}/><span>{label}</span></button>)}</nav>
   <div className="top-actions"><Popover position="bottom-end" withArrow shadow="md"><Popover.Target><button aria-label="Source sync status" className="last-sync header-snapshot"><span className="status-dot" aria-hidden="true"/><span className="snapshot-copy"><span>Snapshot </span><time dateTime={view.updatedAt}>{prettyDate(view.updatedAt)}</time></span></button></Popover.Target><Popover.Dropdown>
   <strong>Source sync</strong>{Object.entries(view.sources).map(([name,source])=><div className="sync-row" key={name}><b>{name}</b><span>{source.error?'Failed · ':''}{source.updatedAt?prettyDate(source.updatedAt):'No snapshot'}</span></div>)}
   </Popover.Dropdown></Popover>
    <Tooltip label="Refresh all public data"><ActionIcon variant="subtle" size={39} radius="xl" color="dark" onClick={()=>void refresh()} disabled={refreshing} aria-label="Refresh dashboard data">{success?'✓':<IconRefresh className={refreshing?'spinning':''} size={19}/>}</ActionIcon></Tooltip>
    <button className="theme-toggle" onClick={theme} title="Toggle theme">{colorScheme==='dark'?<IconSun size={20}/>:<IconMoon size={20}/>}</button>
    <Menu transitionProps={{transition:"scale-y",duration:reduceMotion?0:170}} shadow="md" position="bottom-end"><Menu.Target><button className="avatar-menu" title="Workspace options">K</button></Menu.Target><Menu.Dropdown><Menu.Item leftSection={<IconSettings size={16}/>} onClick={configButton}>Settings & backup</Menu.Item><Menu.Item leftSection={<IconLock size={16}/>} color="red" onClick={lock}>Lock workspace</Menu.Item></Menu.Dropdown></Menu>
   </div>
  </header>
  <main className="main-content" aria-label={NAV.find(n=>n.id===page)?.label}>
  <Encore data={view} projects={changes?.projects} password={password}/>
  <AnimatePresence mode="wait"><motion.div key={page} initial={reduceMotion?false:{opacity:0,x:direction*18}} animate={{opacity:1,x:0}} exit={reduceMotion?{opacity:1,y:0}:{opacity:0}} transition={{duration:reduceMotion?0:.15,ease:'easeOut'}}>
   {page==='overview'&&<Overview data={view} navigate={navigate} milestoneActivity={changes?.milestoneActivity} changes={changes!} update={updateChanges}/>}
   {page==='projects'&&<Projects data={view} changes={changes!} update={updateChanges}/>}
   {page==='review'&&<Review data={view} changes={changes!} update={updateChanges}/>}
  </motion.div></AnimatePresence></main>
  <footer className="site-footer"><span><span className="footer-dot">✳</span> Made to track the work, not the noise.</span><span>DEV PULSE <span className="footer-sep">/</span> 2026</span></footer>
 </div>
 <Modal opened={settings} onClose={()=>setSettings(false)} title="Workspace settings" centered radius="xl" size="md"><div className="settings-body">
 <div><h3>Private data backup</h3><p>Manual changes are encrypted locally on this device. Download a password-encrypted backup to transfer them to another device.</p></div>
 <Button variant="light" leftSection={<IconDownload size={17}/>} onClick={()=>exportChanges(changes!,password).then(()=>notifications.show({message:'Encrypted backup downloaded'})).catch(()=>notifications.show({color:'red',message:'Backup failed'}))}>Export encrypted changes</Button>
 <Button component="label" variant="light" color="gray" leftSection={<IconUpload size={17}/>} loading={importing}>Import encrypted backup<input hidden type="file" accept=".json,application/json" onChange={async e=>{const f=e.target.files?.[0];if(!f)return;setImporting(true);try{const next=await importChanges(f,password);await updateChanges(next);notifications.show({message:'Backup imported'})}catch{notifications.show({color:'red',message:'Could not decrypt this backup with your passphrase'})}finally{setImporting(false);e.target.value=''}}}/></Button>
 <div className="settings-note"><IconShieldLock size={18}/> Your locally saved milestone and revision changes are encrypted in this browser. Your passphrase is not sent to a server.</div>
 <Button variant="light" color="red" leftSection={<IconLock size={17}/>} onClick={lock}>Lock now</Button></div></Modal>
 </div>;
}
