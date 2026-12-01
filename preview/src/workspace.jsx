import React from 'react';
import {Home} from './home.jsx';
import {Workflow,CalendarDays,Brain,Blocks,ShieldCheck,Bell,Plug,ChevronRight,Settings2,ChartColumn,LogIn} from 'lucide-react';
const entries=[
 ['Agents',Blocks,'Agent directory','ספריית סוכנים','Browse specialists','בחירת סוכן מומחה'],
 ['Orchestration',Workflow,'Orchestration','תזמור','Coordinate multiple agents','תיאום בין סוכנים'],
 ['Schedules',CalendarDays,'Schedules','תזמונים','Recurring work','עבודה מחזורית'],
 ['Memory',Brain,'Memory','זיכרון','Saved context','הקשר שמור'],
 ['Approvals',ShieldCheck,'Approvals','אישורים','Requests awaiting a decision','בקשות הממתינות להחלטה'],
 ['Notifications',Bell,'Notifications','התראות','Updates from your workspace','עדכונים מסביבת העבודה'],
 ['Connections',Plug,'Connected systems','מערכות מחוברות','Identity and system access','זהות וגישה למערכות'],
 ['Reports',ChartColumn,'Reports','דוחות','Structured and visual responses','תשובות מובנות וחזותיות'],
 ['Preferences',Settings2,'Preferences','העדפות','Language, appearance and account','שפה, מראה וחשבון']
];
export function workspaceName(area,he){const row=entries.find(e=>e[0]===area);return row?.[he?3:2]||(he?'סביבת עבודה':'Workspace')}
export function Workspace({area,he,visit,open,chats,select,...search}){
 const t=(en,h)=>he?h:en;const waiting=chats.filter(c=>c.state==='approval'&&!c.archived);
 if(area==='Workspace')return <Home {...search} {...{chats,entries,he,open,select,visit}}/>;
 return <main className="hub"><h1>{workspaceName(area,he)}</h1>{area==='Approvals'?<>{waiting.length?waiting.map(c=><button className="hubrow" key={c.id} onClick={()=>select(c.id)}><ShieldCheck/>{c.title}<ChevronRight/></button>):<p>{t('No pending approvals.','אין בקשות ממתינות.')}</p>}</>:area==='Notifications'?<p>{t('No new notifications.','אין התראות חדשות.')}</p>:area==='Connections'?<><div className="hubrow"><Plug/>Bookstore · {t('Connected','מחובר')}</div><button className="hubrow" onClick={()=>open('SignIn')}><LogIn/>{t('Organization sign-in','כניסה ארגונית')}<ChevronRight/></button></>:<figure className="sampleReport"><figcaption>{t('Available copies by branch · sample report','עותקים זמינים לפי סניף · דוח לדוגמה')}</figcaption>{[['Central',4],['North',2],['West',3]].map(([b,v])=><div key={b}>{b}<i style={{width:v*30}}/>{v}</div>)}</figure>}</main>
}
