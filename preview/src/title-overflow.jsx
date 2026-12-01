import React,{useLayoutEffect,useRef} from 'react';
import './title-overflow.css';

export function useTitleEdges(ref,title,editing){
 useLayoutEffect(()=>{
   const el=ref.current;if(!el)return;
   const measure=()=>{
     const max=Math.max(0,el.scrollWidth-el.clientWidth);
     const left=getComputedStyle(el).direction==='rtl'?max+el.scrollLeft:el.scrollLeft;
     el.style.setProperty('--title-left',Math.min(64,Math.max(0,left))+'px');
     el.style.setProperty('--title-right',Math.min(64,Math.max(0,max-left))+'px');
     if(el.tagName==='H1'&&!editing){if(max>1)el.tabIndex=0;else el.removeAttribute('tabindex')}
   };
   const wheel=e=>{
     if(editing||e.shiftKey||e.ctrlKey||e.deltaX||!e.deltaY)return;
     const direction=getComputedStyle(el).direction==='rtl'?-1:1;
     const old=el.scrollLeft;
     el.scrollLeft+=direction*e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?el.clientWidth:1);
     if(el.scrollLeft!==old)e.preventDefault();
   };
   measure();
   const ro=new ResizeObserver(measure);ro.observe(el);
   el.addEventListener('scroll',measure,{passive:true});
   el.addEventListener('input',measure);
   el.addEventListener('wheel',wheel,{passive:false});
   document.fonts.addEventListener('loadingdone',measure);
   return()=>{ro.disconnect();el.removeEventListener('scroll',measure);el.removeEventListener('input',measure);el.removeEventListener('wheel',wheel);document.fonts.removeEventListener('loadingdone',measure)};
 },[ref,title,editing]);
}

export function ListTitle({title}){
 const windowRef=useRef(null),textRef=useRef(null);
 useLayoutEffect(()=>{
   const window=windowRef.current,text=textRef.current;
   function measure(){
     const over=Math.max(0,text.offsetWidth-window.clientWidth);
     const rtl=getComputedStyle(window).direction==='rtl';
     window.toggleAttribute('data-overflow',over>1);
     window.style.setProperty('--travel',(rtl?over:-over)+'px');
     window.style.setProperty('--travel-time',Math.max(1.5,over/32)+'s');
   }
   measure();
   const ro=new ResizeObserver(measure);ro.observe(window);ro.observe(text);
   return()=>ro.disconnect();
 },[title]);
 return <span className="listTitle" dir="auto" ref={windowRef}><span ref={textRef}>{title}</span></span>
}
