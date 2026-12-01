import React,{useEffect,useLayoutEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {autoUpdate,computePosition,flip,offset,shift} from '@floating-ui/dom';
import './tooltip.css';

function hintFor(element){
 const button=element?.closest?.('button');
 if(!button)return null;
 const title=button.matches('.thread,.resumeRow')&&button.querySelector('.listTitle[data-overflow]');
 const text=title?.textContent||button.dataset.hint;
 return text?{button,text,full:!!title}:null;
}

export function Tooltips(){
 const [hint,setHint]=useState(null),panel=useRef(null);
 useEffect(()=>{
   let timer,leaveTimer,current;
   function close(){clearTimeout(timer);clearTimeout(leaveTimer);current=null;setHint(null)}
   function schedule(e){
     clearTimeout(leaveTimer);
     if(panel.current?.contains(e.target))return;
     if(e.pointerType==='touch')return;
     const candidate=hintFor(e.target);
     if(!candidate){leaveTimer=setTimeout(close,120);return}
     if(e.type==='focusin'&&!candidate.button.matches(':focus-visible'))return;
     if(current?.button===candidate.button)return;
     clearTimeout(timer);current=candidate;
     timer=setTimeout(()=>setHint(candidate),e.type==='focusin'?80:candidate.full?700:400);
   }
   function leave(e){if(!e.relatedTarget)close()}
   function dismiss(e){if(e.key==='Escape')close()}
   function press(e){if(!panel.current?.contains(e.target))close()}
   function blur(e){if(!e.relatedTarget||!hintFor(e.relatedTarget))close()}
   const handlers={pointerover:schedule,focusin:schedule,pointerout:leave,focusout:blur,keydown:dismiss,pointerdown:press};
   for(const [event,fn] of Object.entries(handlers))document.addEventListener(event,fn);
   window.addEventListener('blur',close);
   return()=>{clearTimeout(timer);clearTimeout(leaveTimer);for(const [event,fn] of Object.entries(handlers))document.removeEventListener(event,fn);window.removeEventListener('blur',close)};
 },[]);
 useLayoutEffect(()=>{
   if(!hint)return;
   const node=panel.current;
   let live=true;
   const update=async()=>{
     if(!hint.button.isConnected){setHint(null);return}
     const rtl=document.documentElement.dir==='rtl';
     const placement=hint.full&&hint.button.matches('.thread')?(rtl?'left':'right'):'bottom';
     const {x,y}=await computePosition(hint.button,node,{placement,strategy:'fixed',middleware:[offset(7),flip(),shift({padding:10})]});
     if(live)Object.assign(node.style,{left:x+'px',top:y+'px',visibility:'visible'});
   };
   const stop=autoUpdate(hint.button,node,update);
   return()=>{live=false;stop()};
 },[hint]);
 return hint&&createPortal(<div ref={panel} className={'appHint'+(hint.full?' fullName':'')} role="tooltip" dir="auto">{hint.text}</div>,document.body);
}
