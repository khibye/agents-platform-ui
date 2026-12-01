import React,{useLayoutEffect,useState} from 'react';
import {ArrowDown} from 'lucide-react';
import './jump-to-latest.css';

export function JumpToLatest({feed,he,chat}){
 const [visible,setVisible]=useState(false);
 useLayoutEffect(()=>{
   const pane=feed.current;
   if(!pane)return;
   function measure(){
     setVisible(pane.scrollHeight-pane.clientHeight-pane.scrollTop>40);
   }
   measure();
   const observer=new ResizeObserver(measure);
   observer.observe(pane);
   pane.addEventListener('scroll',measure,{passive:true});
   return ()=>{observer.disconnect();pane.removeEventListener('scroll',measure)};
 },[feed,chat.id,chat.partial,chat.turns.length,chat.state]);

 function jump(){
   const pane=feed.current;
   pane.focus({preventScroll:true});
   pane.scrollTo({
     top:pane.scrollHeight,
     behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'
   });
 }
 const label=he?'מעבר להודעה האחרונה':'Jump to latest';
 return visible&&<button type="button" className="jumpToLatest" aria-label={label} data-hint={label} onClick={jump}><ArrowDown size={17} aria-hidden="true"/></button>;
}
