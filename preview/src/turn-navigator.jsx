import React,{useEffect,useLayoutEffect,useRef,useState} from 'react';
import {ArrowUpRight,Bookmark} from 'lucide-react';
import {ListTitle} from './title-overflow.jsx';

const markerWidths=[32,24,17,12,8];

function messageIndex(chat,he){
 const items=[];
 if(chat.kind==='stock')items.push({key:'stock',prompt:'Check availability for Piranesi at Central branch and reserve a copy for me.',reply:'Piranesi is available. Central branch has four hardcover copies in stock.'});
 for(const [index,turn] of chat.turns.entries()){
   if(turn.user)items.push({key:String(index),prompt:turn.user,reply:turn.answer||''});
   else if(items.length)items[items.length-1].reply=turn.answer||(turn.gap?(he?'נדרשת מערכת אחרת.':'This request needs another system.'):'');
 }
 return items;
}

export function TurnNavigator({chat,feed,mark,he}){
 const items=messageIndex(chat,he);
 const [open,setOpen]=useState(false),[active,setActive]=useState(0),[view,setView]=useState(0);
 const nav=useRef(null),list=useRef(null),buttons=useRef([]),timer=useRef(),touch=useRef(false);
 const destinationTop=useRef(null),card=useRef(null);
 const item=items[view],saved=item&&chat.bookmarks?.includes(item.key);
 const label=he?'ניווט בין הודעות':'Message navigator';

 useLayoutEffect(()=>{
   const pane=feed.current;if(!pane)return;
   const nodes=[...pane.querySelectorAll('[data-turn-anchor]')];
   function sync(){
     if(destinationTop.current!==null&&Math.abs(pane.scrollTop-destinationTop.current)<1)return;
     destinationTop.current=null;
     const edge=pane.getBoundingClientRect().top+24;
     let i=0;for(const node of nodes){if(node.getBoundingClientRect().top>edge)break;i++}
     const bottom=pane.scrollHeight>pane.clientHeight+1&&pane.scrollTop+pane.clientHeight>=pane.scrollHeight-1;
     setActive(Math.max(0,bottom?nodes.length-1:i-1));
   }
   const observer=new ResizeObserver(sync);
   sync();observer.observe(pane);pane.addEventListener('scroll',sync,{passive:true});
   return()=>{observer.disconnect();pane.removeEventListener('scroll',sync);clearTimeout(timer.current)};
 },[chat.id,chat.turns.length,feed]);

 function revealMarker(index){
   const button=buttons.current[index],rail=list.current;if(!button||!rail)return;
   const top=button.offsetTop,bottom=top+button.offsetHeight;
   if(top<rail.scrollTop)rail.scrollTop=top;
   else if(bottom>rail.scrollTop+rail.clientHeight)rail.scrollTop=bottom-rail.clientHeight;
 }
 useLayoutEffect(()=>{revealMarker(active)},[active,chat.id]);

 useEffect(()=>{
   if(!open)return;
   const outside=e=>{if(!nav.current?.contains(e.target))setOpen(false)};
   document.addEventListener('pointerdown',outside,true);
   return()=>document.removeEventListener('pointerdown',outside,true);
 },[open]);

 useLayoutEffect(()=>{
   const preview=card.current,stage=nav.current?.parentElement,rail=list.current,button=buttons.current[view];
   if(!open||!preview||!stage||!rail||!button)return;
   function place(){
     const stageBox=stage.getBoundingClientRect(),navBox=nav.current.getBoundingClientRect(),markerBox=button.getBoundingClientRect();
     const height=preview.offsetHeight;
     const edge=6;
     const preferred=markerBox.top+markerBox.height/2-height/2;
     const top=Math.max(stageBox.top+edge,Math.min(preferred,stageBox.bottom-edge-height));
     preview.style.top=(top-navBox.top)+'px';
   }
   place();
   const observer=new ResizeObserver(place);
   for(const element of [stage,rail,preview])observer.observe(element);
   rail.addEventListener('scroll',place,{passive:true});
   return()=>{observer.disconnect();rail.removeEventListener('scroll',place)};
 },[open,view,items.length]);
 if(items.length<2)return null;
 function preview(i){clearTimeout(timer.current);setView(i);setOpen(true)}
 function leave(){clearTimeout(timer.current);timer.current=setTimeout(()=>{if(!nav.current?.contains(document.activeElement))setOpen(false)},180)}
 function jump(i){
   const pane=feed.current,node=pane?.querySelector('[data-turn-anchor="'+items[i].key+'"]');if(!node)return;
   const top=pane.scrollTop+node.getBoundingClientRect().top-pane.getBoundingClientRect().top-20;
   pane.scrollTo({top,behavior:'instant'});
   destinationTop.current=pane.scrollTop;
   setActive(i);
   setOpen(false);pane.focus({preventScroll:true});
 }
 function keys(e){
   if(e.key==='Escape'){e.preventDefault();setOpen(false);return}
   if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
   e.preventDefault();const current=open?view:active;
   const idx=Math.max(0,Math.min(items.length-1,e.key==='Home'?0:e.key==='End'?items.length-1:current+(e.key==='ArrowDown'?1:-1)));
   setOpen(true);setView(idx);requestAnimationFrame(()=>{revealMarker(idx);buttons.current[idx]?.focus({preventScroll:true})});
 }
 return <nav ref={nav} className="turnNav" aria-label={label} onKeyDown={keys}
   onPointerLeave={e=>{if(e.pointerType==='mouse')leave()}} onPointerDown={e=>{touch.current=e.pointerType==='touch'}}
   onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setOpen(false)}}>
   <div className="turnMarks" ref={list}>{items.map((v,i)=><button type="button" key={v.key} ref={n=>buttons.current[i]=n}
     aria-label={(he?'הודעה ':'Message ')+(i+1)+' · '+v.prompt} aria-current={i===active?'location':undefined}
     tabIndex={i===(open?view:active)?0:-1} className={i===(open?view:active)?'highlighted':''} onFocus={()=>preview(i)} onPointerEnter={e=>{if(e.pointerType==='mouse'){touch.current=false;preview(i)}}}
     onClick={()=>{if(touch.current)preview(i);else jump(i)}}><i style={{width:markerWidths[Math.min(markerWidths.length-1,Math.abs(i-(open?view:active)))]}}/>{chat.bookmarks?.includes(v.key)&&<b/>}</button>)}</div>
   {open&&item&&<div className="turnPreview" ref={card} onPointerEnter={()=>clearTimeout(timer.current)}><div className="turnMeta"><small>{he?'הודעה':'Message'} {view+1} / {items.length}</small><button type="button"
     aria-label={saved?(he?'הסרת סימנייה':'Remove bookmark'):(he?'הוספת סימנייה':'Bookmark message')} aria-pressed={!!saved} onClick={()=>mark(item.key)}><Bookmark size={15} fill={saved?'currentColor':'none'}/></button></div>
     <button type="button" className="turnPrompt" onClick={()=>jump(view)}><ListTitle title={item.prompt}/><ArrowUpRight size={14}/></button>
     {item.reply&&<p dir="auto">{item.reply}</p>}</div>}
 </nav>
}
