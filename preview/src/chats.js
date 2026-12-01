const make=(id,title,kind='chat')=>({id,title,kind,state:'idle',turns:[],queue:[],active:'',qty:1,decision:'',archived:false});
export const initialChats=[
 {...make('stock','Central branch inventory','stock'),state:'approval'},
 {...make('reading','Weekend reading list'),turns:[{user:'Which Ursula Le Guin books are in the catalog?',answer:'The Dispossessed and A Wizard of Earthsea are listed.'}]}
];
export function newChat(){return make(crypto.randomUUID(),'New conversation')}
export function begin(chat,text){return {...chat,state:'running',lastMessageAt:Date.now(),active:text,until:Date.now()+320,partial:'',decision:'',turns:[...chat.turns,...(chat.partial?[{answer:chat.partial}]:[]),{user:text}]}}
export function complete(chat){
 const external=/mail|message|email|schedule/i.test(chat.active);
 const reservation=/reserv|hold a copy/i.test(chat.active);
 const turn=external?{gap:true}:reservation?{answer:'Piranesi is available at Central branch.',source:true}:/hours|weekend/i.test(chat.active)?{answer:'Pickup is available Saturday from 10:00 to 16:00.'}:{answer:'Central branch has four hardcover copies of Piranesi at the time of lookup.',source:true};
 const answer=external?'This request needs another system. The bookstore agent cannot send messages or schedule meetings.':turn.answer;
 const count=(chat.partial||'').length;
 if(count<answer.length){
   const end=answer.indexOf(' ',count+5);
   return {...chat,partial:answer.slice(0,end===-1?answer.length:end+1),until:Date.now()+65};
 }
 const next={...chat,partial:'',lastMessageAt:Date.now(),turns:[...chat.turns,turn],state:reservation&&!external?'approval':'idle',active:'',decision:''};
 return drain(next);
}
export function drain(chat){if(chat.state!=='idle'||!chat.queue.length)return chat;return begin({...chat,queue:chat.queue.slice(1)},chat.queue[0])}
