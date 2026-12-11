import { useRef, useState } from 'react';
import { Button, Checkbox, Modal, Select } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconCheck, IconArrowUpRight, IconCode, IconDatabase, IconLayersIntersect, IconRosette, IconServer, IconShieldCheck, IconTopologyStar3, IconPlus, IconUpload, IconCopy } from '@tabler/icons-react';
import type { DashboardData, ImportedProject } from '../types';
import type { LocalChanges } from '../lib/preferences';
import { PROJECT_TEMPLATE, PROJECT_FORMAT_INSTRUCTIONS, parseProjectMarkdown } from '../lib/project-import';
import { completed, fraction, totalMilestones } from '../lib/utils';
import { GoalOrbit } from '../components/Visuals';
const phaseIcons=[IconShieldCheck,IconTopologyStar3,IconDatabase,IconShieldCheck,IconLayersIntersect,IconServer];
const tones=['mint','yellow','violet','pink','mint','yellow'];
const AWS_ID='aws-billing';

export function Projects({data,changes,update}:{data:DashboardData;changes:LocalChanges;update:(n:LocalChanges)=>Promise<void>}){
 const projects:ImportedProject[]=[{id:AWS_ID,name:'AWS-style Billing Pipeline',description:'From raw usage events to a durable, reconciled, observable billing pipeline.',repository:'https://github.com/karanw330/AWS-Billing',phases:data.phases},...(changes.projects||[])];
 const [selected,setSelected]=useState(AWS_ID);
 const project=projects.find(p=>p.id===selected)||projects[0];
 const phases=project.phases;
 const [expanded,setExpanded]=useState<number|null>(()=>phases.find(p=>p.milestones.some(m=>!m.done))?.id??null);
 const [addOpen,setAddOpen]=useState(false);
 const [preview,setPreview]=useState<Omit<ImportedProject,'id'>|null>(null);
 const [fileName,setFileName]=useState('');
 const [error,setError]=useState('');
 const [dragging,setDragging]=useState(false);
 const [busy,setBusy]=useState(false);
 const [saving,setSaving]=useState(false);
 const inputRef=useRef<HTMLInputElement|null>(null);
 const readVersion=useRef(0);
 const done=completed(phases),total=totalMilestones(phases);
 const selectProject=(id:string)=>{const next=projects.find(p=>p.id===id);if(!next)return;setSelected(id);setExpanded(next.phases.find(p=>p.milestones.some(m=>!m.done))?.id??null)};
 const openAdd=()=>{readVersion.current++;setPreview(null);setFileName('');setError('');setBusy(false);setAddOpen(true)};
 const closeAdd=()=>{readVersion.current++;setAddOpen(false);setBusy(false);setDragging(false)};
 const readFile=async(file:File)=>{
  const version=++readVersion.current;setPreview(null);setFileName(file.name);setError('');setBusy(true);
  try{
   if(!/\.(md|markdown)$/i.test(file.name))throw new Error('Choose a .md or .markdown file.');
   if(file.size>250000)throw new Error('File exceeds 250 KB.');
   const result=parseProjectMarkdown(await file.text());
   if(projects.some(p=>p.name.trim().toLowerCase()===result.name.trim().toLowerCase()))throw new Error('A project with this name already exists.');
   if(version===readVersion.current)setPreview(result);
  }catch(e){if(version===readVersion.current)setError(e instanceof Error?e.message:'Unable to read roadmap.')}
  finally{if(version===readVersion.current)setBusy(false)}
 };
 const addProject=async()=>{
  if(!preview||saving)return;
  if(projects.some(p=>p.name.trim().toLowerCase()===preview.name.trim().toLowerCase())){setError('A project with this name already exists.');return}
  const next={...preview,id:crypto.randomUUID()};
  setSaving(true);try{await update({...changes,projects:[...(changes.projects||[]),next]});setSelected(next.id);setExpanded(next.phases.find(p=>p.milestones.some(m=>!m.done))?.id??null);closeAdd()}finally{setSaving(false)}
 };
 const [burst,setBurst]=useState<number>();
 const toggle=(id:string,current:boolean)=>{
  const index=phases.findIndex(p=>p.milestones.some(m=>m.id===id));
  if(!current && index>=0 && phases[index].milestones.every(m=>m.done||m.id===id)){
   setBurst(Date.now());
   const next=phases.slice(index+1).find(p=>p.milestones.some(m=>!m.done));
   if(next)setExpanded(next.id);
  }
  const now=new Date();
  const day=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
  const activityId=project.id===AWS_ID?id:project.name+' / '+id;
  const ids=new Set(changes.milestoneActivity?.[day]||[]);
  if(current)ids.delete(activityId);else ids.add(activityId);
  const activity={...changes.milestoneActivity,[day]:[...ids]};
  if(project.id===AWS_ID){void update({...changes,milestones:{...changes.milestones,[id]:!current},milestoneActivity:activity});return}
  void update({...changes,projects:(changes.projects||[]).map(p=>p.id===project.id?{...p,phases:p.phases.map(ph=>({...ph,milestones:ph.milestones.map(m=>m.id===id?{...m,done:!current}:m)}))}:p),milestoneActivity:activity});
 };
 const copyTemplate=async(withInstructions=true)=>{try{await navigator.clipboard.writeText(withInstructions?PROJECT_FORMAT_INSTRUCTIONS+'\n\n'+PROJECT_TEMPLATE:PROJECT_TEMPLATE);notifications.show({message:withInstructions?'AI instructions and template copied':'Markdown template copied'})}catch{setError('Clipboard unavailable. Select and copy the template manually.')}};
 return <div className="bento-grid projects-grid">
  <section className="bento-card span-12 project-toolbar"><div className="card-title"><span className="card-icon lavender-icon"><IconRosette size={22}/></span><h2>Projects</h2></div><div className="project-toolbar-controls"><Select aria-label="Select project" value={project.id} allowDeselect={false} onChange={id=>id&&selectProject(id)} data={projects.map(p=>({value:p.id,label:p.name}))}/><Button onClick={openAdd} leftSection={<IconPlus size={17}/>}>Add project</Button></div></section>
  <section className="bento-card span-12 mission-overview"><div className="mission-summary-text"><span className="overline">PROJECT {projects.indexOf(project)+1} / {projects.length}</span><h2>{project.name}</h2><p>{project.description}</p>{project.repository&&<a href={project.repository} target="_blank" rel="noreferrer" className="pill-link">View source repository <IconArrowUpRight size={17}/></a>}</div><div className="mission-score"><GoalOrbit value={done} target={total} size={150}/><div><strong>{done}<span> / {total}</span></strong><small><span className="remaining" key={total-done}>{total-done}</span> REMAINING</small></div></div></section>
  <section className="bento-card span-12"><div className="card-head"><div className="card-title"><span className="card-icon lavender-icon"><IconRosette size={22}/></span><h2>Milestone board</h2></div><span className="little-pill">{phases.filter(p=>p.id>0).length} PHASES{phases.some(p=>p.id===0)?' + FOUNDATIONS':''}</span></div>
  {burst&&<div key={burst} className="burst" aria-hidden="true" onAnimationEnd={()=>setBurst(undefined)}>{Array.from({length:18},(_,i)=><i key={i} style={{rotate:i*20+'deg',background:['var(--mint)','var(--lavender)','var(--yellow)'][i%3]}}/>)}</div>}
  <div className="phase-board">{phases.map((phase,i)=>{const n=phase.milestones.filter(m=>m.done).length,all=phase.milestones.length,percent=fraction(n,all),Icon=phaseIcons[i%phaseIcons.length]||IconCode;return <div className={`phase-section ${expanded===phase.id?'expanded':''}`} key={project.id+':'+phase.id}>
   <button type="button" className="phase-heading" onClick={()=>setExpanded(expanded===phase.id?null:phase.id)} aria-expanded={expanded===phase.id}>
    <span className={`phase-symbol tone-${tones[i%tones.length]}`}><Icon size={24} stroke={1.65}/></span><span className="phase-description"><small>{phase.id===0?'FOUNDATIONS':`PHASE ${String(phase.id).padStart(2,'0')}`}{phase.subtitle!==phase.title?' · '+phase.subtitle.toUpperCase():''}</small><strong>{phase.title}</strong></span><span className="phase-right"><b>{n}/{all}</b><span>{n===all?'COMPLETED':n?'IN PROGRESS':'UP NEXT'}</span></span><span className={`phase-arrow ${expanded===phase.id?'open':''}`}>↗</span>
   </button><div className="phase-meter"><span style={{width:`${percent}%`}}/></div>
   {expanded===phase.id&&<div className="phase-detail"><div className="milestone-grid">{phase.milestones.map(m=><label key={m.id} className={`milestone-line ${m.done?'is-done':''}`}><Checkbox checked={m.done} onChange={()=>toggle(m.id,m.done)} color="dark" radius="sm" size="md"/><span><b>{m.id}</b><strong>{m.title}</strong><small>{m.description}</small></span></label>)}</div>{phase.exitCriteria&&<div className="exit-criteria"><IconCheck size={18}/><div><b>Exit criteria</b><p>{phase.exitCriteria}</p></div></div>}</div>}
  </div>})}</div><div className="project-note">Projects and progress are encrypted on this device. Export an encrypted backup in Settings to move them to another device.</div></section>
  <Modal opened={addOpen} onClose={closeAdd} title="Add project from Markdown" centered size="lg" radius="xl"><div className="dialog-stack">
   <input ref={inputRef} type="file" accept=".md,.markdown,text/markdown" hidden onChange={e=>{const file=e.target.files?.[0];if(file)void readFile(file);e.target.value=''}}/>
   <button type="button" className={`project-drop ${dragging?'dragging':''}`} onClick={()=>inputRef.current?.click()} onDragOver={e=>{e.preventDefault();setDragging(true)}} onDragLeave={()=>setDragging(false)} onDrop={e=>{e.preventDefault();setDragging(false);if(e.dataTransfer.files.length!==1){setError('Drop exactly one Markdown file.');setPreview(null);return}void readFile(e.dataTransfer.files[0])}}><IconUpload size={26}/><strong>{busy?'Reading roadmap…':fileName||'Drop Markdown file here'}</strong><small>or click to select · .md / .markdown</small></button>
   {error&&<p role="alert" className="error-msg">{error}</p>}
   {preview&&<div className="project-import-preview"><strong>{preview.name}</strong><p>{preview.description}</p><small>{preview.phases.length} phases · {totalMilestones(preview.phases)} milestones · {completed(preview.phases)} completed</small></div>}
   <Button disabled={!preview||busy||saving} loading={saving} onClick={()=>void addProject()}>Import project</Button>
   <div className="project-template-header"><strong>AI roadmap format</strong><Button size="xs" variant="light" leftSection={<IconCopy size={15}/>} onClick={()=>void copyTemplate()}>Copy AI prompt</Button><Button size="xs" variant="subtle" leftSection={<IconCopy size={15}/>} onClick={()=>void copyTemplate(false)}>Copy Markdown</Button></div>
   <p className="muted-note">{PROJECT_FORMAT_INSTRUCTIONS}</p><pre className="project-template">{PROJECT_TEMPLATE}</pre>
  </div></Modal>
 </div>;
}
