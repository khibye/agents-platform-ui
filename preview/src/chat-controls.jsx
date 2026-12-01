import React,{useLayoutEffect,useRef,useEffect} from 'react';
import {useTitleEdges} from './title-overflow.jsx';
import * as Menu from '@radix-ui/react-dropdown-menu';
import {MoreHorizontal,Pencil,Archive,Trash2,SlidersHorizontal,Search,X,Plus,Paperclip,Mic,Share2,Download} from 'lucide-react';

export function Actions({label,items,composer=false,historyRow=false}){
 const restoring=useRef(true);
 return <Menu.Root modal={false} dir={document.documentElement.dir==='rtl'?'rtl':'ltr'}><Menu.Trigger className={composer?'ico':'ico conversationMenu'} aria-label={label} data-hint={label}>{composer?<Plus/>:<MoreHorizontal/>}</Menu.Trigger><Menu.Portal><Menu.Content className="actionList" side="bottom" align={historyRow?'center':'end'} collisionPadding={16} sideOffset={5} onCloseAutoFocus={e=>{if(!restoring.current)e.preventDefault();restoring.current=true}}>
 {items.map(([name,fn,disabled],i)=>{const I=composer?[Paperclip,Mic][i]:[Pencil,Share2,Download,Archive,Trash2][i];return <Menu.Item key={name} disabled={disabled} onSelect={()=>{restoring.current=false;fn()}}><I/>{name}</Menu.Item>})}</Menu.Content></Menu.Portal></Menu.Root>
}
export function EditableTitle({title,editing,onSave,onCancel,label,as:Tag="h1"}){
 const el=useRef(null);
 useTitleEdges(el,title,editing);
 useLayoutEffect(()=>{if(editing){el.current.focus();const range=document.createRange();range.selectNodeContents(el.current);range.collapse(false);const s=window.getSelection();s.removeAllRanges();s.addRange(range)}},[editing]);
 return <Tag key={String(editing)} dir="auto" ref={el} className={editing?'editingTitle':''} contentEditable={editing?'plaintext-only':undefined} suppressContentEditableWarning role={editing?'textbox':undefined} aria-label={editing?label:undefined} onBlur={e=>{if(editing){const v=e.currentTarget.textContent.trim();v?onSave(v):onCancel()}}} onKeyDown={e=>{if(!editing||e.nativeEvent.isComposing)return;if(e.key==='Enter'){e.preventDefault();e.currentTarget.blur()}if(e.key==='Escape'){e.currentTarget.textContent=title;onCancel()}}}>{title}</Tag>
}
export function SearchField({value,onChange,close,label,expanded,expand}){
 const input=useRef(null),trigger=useRef(null),field=useRef(null);
 useLayoutEffect(()=>{if(expanded)input.current?.focus()},[expanded]);
 useEffect(()=>{
   if(!expanded)return;
   function dismissOutside(event){if(!field.current?.contains(event.target))close()}
   document.addEventListener('click',dismissOutside,true);
   return ()=>document.removeEventListener('click',dismissOutside,true);
 },[expanded,close]);
 function collapse(restoreFocus){close();if(restoreFocus)requestAnimationFrame(()=>trigger.current?.focus())}
 if(!expanded)return <button type="button" ref={trigger} className="searchTrigger" aria-label={label} data-hint={label} aria-expanded={false} onClick={expand}><Search/></button>;
 return <div ref={field} className="localSearch"><Search/><input ref={input} type="text" aria-label={label} placeholder={label} value={value} onChange={e=>onChange(e.target.value)} onKeyDown={e=>{if(e.key==='Escape')collapse(true)}}/><button aria-label={label+' ×'} onClick={e=>collapse(e.detail===0)}><X/></button></div>
}
