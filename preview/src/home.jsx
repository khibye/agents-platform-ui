import React from 'react';
import {ArrowUpRight, ChevronDown, MessageCircle, Blocks, Workflow} from 'lucide-react';

import {ListTitle} from './title-overflow.jsx';
import {SearchField} from "./chat-controls.jsx";
export function Home({chats,entries,he,open,select,visit,searching,query,filter,closeSearch}){
 const t=(en,h)=>he?h:en;
 const available=chats.filter(c=>!c.archived);
 const recent=available.filter(c=>!query||c.title.toLowerCase().includes(query.toLowerCase())).slice(0,query?Infinity:3);
 const pending=chats.filter(c=>!c.archived&&c.state==='approval').length;
 const utilities=['Approvals','Schedules','Memory','Reports'];
 function link([key,Icon,en,h]){
   return <button key={key} onClick={()=>visit(key)}><Icon/>{t(en,h)}{key==='Approvals'&&pending>0&&<sup>{pending}</sup>}</button>
 }
 return <main className="workspaceOverview">
   <h1>{t('Workspace','סביבת עבודה')}</h1>
   <div className="modeChoices">
     <button onClick={()=>open('Agents')}><Blocks/><strong>{t('Single agent','סוכן יחיד')}</strong><small>{t('Choose a specialist for one system','בחירת מומחה למערכת אחת')}</small><ArrowUpRight/></button>
     <button onClick={()=>visit('Orchestration')}><Workflow/><strong>{t('Orchestration','תזמור')}</strong><small>{t('Coordinate work across systems','תיאום עבודה בין מערכות')}</small><ArrowUpRight/></button>
   </div>
   <nav className="workspaceShortcuts" aria-label={t('Workspace tools','כלי סביבת העבודה')}>{utilities.map(key=>link(entries.find(e=>e[0]===key)))}</nav>
   <section className="recentWork"><div className="resumeHeading"><h2>{t('Recent conversations','שיחות אחרונות')}</h2><SearchField expanded={searching} expand={()=>open('Search')} label={t('Search conversations','חיפוש שיחות')} value={query} onChange={filter} close={closeSearch}/></div>
   {recent.map(c=><button className="resumeRow" key={c.id} onClick={()=>select(c.id)}><MessageCircle/><ListTitle title={c.title}/>{c.lastMessageAt&&<time className="lastVisited" dateTime={new Date(c.lastMessageAt).toISOString()}>{new Intl.DateTimeFormat(he?'he-IL':'en',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}).format(c.lastMessageAt)}</time>}<ArrowUpRight/></button>)}
   {!recent.length&&<p>{query?t('No matching conversations','אין שיחות תואמות'):t('Your conversations will appear here.','השיחות שלך יופיעו כאן.')}</p>}</section>
   <details className="resourceMenu"><summary>{t('Manage workspace','ניהול סביבת העבודה')}<ChevronDown/></summary><div>{entries.filter(e=>['Connections','Preferences','Notifications'].includes(e[0])).map(link)}</div></details>
 </main>
}
