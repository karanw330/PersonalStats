import { useEffect, useRef } from 'react';
import { animate, useReducedMotion } from 'motion/react';
import { fmt } from '../lib/utils';

export function Count({value, fast=false}:{value?:number|null; fast?:boolean}) {
 const node=useRef<HTMLSpanElement>(null);
 const previous=useRef<number|null>(null);
 const displayed=useRef(0);
 const reduced=useReducedMotion();
 useEffect(()=>{
  const el=node.current;
  const from=previous.current;
  previous.current=value??null;
  if(!el || value==null || reduced || fast){
   displayed.current=value??0;
   if(el)el.textContent=fmt(value);
   return;
  }
  if(from!==null && from!==value){
   el.closest('.summary-tile,.bento-card')?.animate([
    {boxShadow:'0 0 0 3px var(--lavender)'},{boxShadow:'0 0 0 8px transparent'}
   ],{duration:700});
  }
  const animation=animate(displayed.current,value,{duration:.6,ease:'easeOut',
   onUpdate:n=>{displayed.current=n;el.textContent=fmt(Math.round(n))}});
  return ()=>animation.stop();
 },[value,reduced,fast]);
 return <span className="dp-count" ref={node}>{fmt(value)}</span>;
}
