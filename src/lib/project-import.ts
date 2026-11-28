import type { ImportedProject, Phase } from '../types';

export const PROJECT_TEMPLATE = `# Project: Example Project

**Description:** Explain the project in one or two sentences.
**Repository:** https://github.com/owner/repo

## Phase 1 — Foundation
- [ ] **M1.1 — Define requirements** Document the scope and acceptance criteria.
- [x] **M1.2 — Initialize repository** Create the repository and basic project structure.
**Exit criteria:** Requirements and project structure are ready.

## Phase 2 — Implementation
- [ ] **M2.1 — Implement core feature** Build and verify the main workflow.
**Exit criteria:** The core workflow works end to end.
`;

export const PROJECT_FORMAT_INSTRUCTIONS = 'Generate a raw UTF-8 .md file using the exact template below. Use one project title and description, an optional HTTPS repository URL (or omit that line), numbered phases starting at 1, sequential milestone IDs M<phase>.<number> starting at 1 in each phase, one milestone per line, [ ] for pending and [x] only for completed work, and exactly one exit criteria line per phase. Keep titles and descriptions on one line. Use as many phases and milestones as necessary. Do not wrap the file in a code fence, add other headings, or add extra prose.';

const plain=(value:string)=>value.replace(/\*\*([^*]+)\*\*/g,'$1').replace(/`([^`]+)`/g,'$1').trim();

export function parseProjectMarkdown(markdown:string):Omit<ImportedProject,'id'>{
 if(markdown.length>250_000)throw new Error('Roadmap exceeds 250 KB.');
 const lines=markdown.replace(/^\uFEFF/,'').split(/\r?\n/);
 let name='',description='',repository:string|undefined;
 const phases:Phase[]=[];
 let phase:Phase|undefined;
 const fail=(i:number,message:string):never=>{throw new Error('Line '+(i+1)+': '+message)};
 for(const [i,raw] of lines.entries()){
  const line=raw.trim();if(!line||line==='---')continue;
  let match:RegExpMatchArray|null;
  if((match=line.match(/^# Project: (.+)$/))){
   if(name||description||phases.length)fail(i,'Only one project title is allowed, at the beginning.');
   name=plain(match[1]);if(!name)fail(i,'Project name is required.');continue;
  }
  if(!name)fail(i,'Start with # Project: Your Project Name');
  if((match=line.match(/^\*\*Description:\*\* (.+)$/))){
   if(description||phase)fail(i,'Description must appear once before the phases.');
   description=plain(match[1]);if(!description)fail(i,'Description is required.');continue;
  }
  if((match=line.match(/^\*\*Repository:\*\* (.+)$/))){
   if(repository||phase||!description)fail(i,'Repository must appear once after the description.');
   try{const url=new URL(match[1].trim());if(url.protocol!=='https:'||url.username||url.password)throw Error();repository=url.href}catch{fail(i,'Repository must be a valid HTTPS URL or omitted.')}
   continue;
  }
  if((match=line.match(/^## Phase (\d+) — (.+)$/))){
   if(!description)fail(i,'Add **Description:** before the phases.');
   if(phase&&(!phase.milestones.length||!phase.exitCriteria))fail(i,'Previous phase needs milestones and exit criteria.');
   const id=Number(match[1]);if(id!==phases.length+1)fail(i,'Phase numbers must start at 1 and be sequential.');
   const title=plain(match[2]);if(!title)fail(i,'Phase title is required.');
   phase={id,title,subtitle:title,exitCriteria:'',milestones:[]};phases.push(phase);continue;
  }
  if(!phase)fail(i,'Expected a phase heading.');
  const current=phase!;
  if((match=line.match(/^- \[([ xX])\] \*\*(M(\d+)\.(\d+) — ([^*]+))\*\* (.+)$/))){
   if(current.exitCriteria)fail(i,'Milestones must precede exit criteria.');
   if(Number(match[3])!==current.id||Number(match[4])!==current.milestones.length+1)fail(i,'Milestone IDs must match the phase and be sequential.');
   const title=plain(match[5]),detail=plain(match[6]);if(!title||!detail)fail(i,'Milestone title and description are required.');
   current.milestones.push({id:'M'+current.id+'.'+(current.milestones.length+1),title,description:detail,done:match[1].toLowerCase()==='x'});continue;
  }
  if((match=line.match(/^\*\*Exit criteria:\*\* (.+)$/))){
   if(!current.milestones.length||current.exitCriteria)fail(i,'Exit criteria must appear once after at least one milestone.');
   current.exitCriteria=plain(match[1]);if(!current.exitCriteria)fail(i,'Exit criteria are required.');continue;
  }
  fail(i,'Unrecognized content. Follow the Markdown template exactly.');
 }
 if(!name||!description||!phases.length||!phase?.milestones.length||!phase.exitCriteria)throw new Error('A project needs a name, description, and at least one complete phase with exit criteria.');
 return {name,description,repository,phases};
}
