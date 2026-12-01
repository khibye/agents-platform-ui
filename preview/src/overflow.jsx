import React,{useLayoutEffect,useRef,useState} from 'react';
import {ChevronDown,ChevronUp} from 'lucide-react';

function useRange(ref,change){
 const [range,set]=useState({fraction:1,position:0});
 useLayoutEffect(()=>{const n=ref.current;if(!n)return;
 const measure=()=>{const max=n.scrollHeight-n.clientHeight;set({fraction:Math.min(1,n.clientHeight/(n.scrollHeight||1)),position:max>0?n.scrollTop/max:0})};
 const ro=new ResizeObserver(measure);ro.observe(n);measure();n.addEventListener('scroll',measure,{passive:true});
 return()=>{n.removeEventListener('scroll',measure);ro.disconnect()}},[ref,change]);
 return range;
}
export function WritingScroll({writer,text,children}){
 const {fraction,position}=useRange(writer,text);const drag=useRef(null);
 const thumb=Math.max(.1,fraction);
 function move(e){if(!drag.current)return;const el=writer.current;el.scrollTop=drag.current.start+(e.clientY-drag.current.y)*(el.scrollHeight-el.clientHeight)/(e.currentTarget.clientHeight*(1-thumb))}
 return <div className="writingSurface">{children}{fraction<.995&&<div className="scrollHit" aria-hidden="true" onPointerDown={e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);drag.current={y:e.clientY,start:writer.current.scrollTop}}} onPointerMove={move} onPointerUp={()=>drag.current=null} onPointerCancel={()=>drag.current=null}><i style={{top:(1-thumb)*position*100+'%',height:thumb*100+'%'}}/></div>}</div>
}
export function QueueList({count,label,he,children}){
 const ref=useRef(null);const {fraction,position}=useRange(ref,children);
 function jump(sign){ref.current.scrollBy({top:sign*ref.current.clientHeight*.8,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})}
 return <section className="queueFrame"><div className="queueLabel"><small>{label} · {count}</small>{fraction<.995&&<div><button type="button" aria-label={he?'הודעות קודמות':'Earlier queued messages'} disabled={position<.01} onClick={()=>jump(-1)}><ChevronUp/></button><button type="button" aria-label={he?'הודעות נוספות':'More queued messages'} disabled={position>.99} onClick={()=>jump(1)}><ChevronDown/></button></div>}</div><div className="queue" ref={ref}>{children}</div></section>
}
