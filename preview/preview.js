const el=id=>document.getElementById(id);
const paths={plus:'M12 5v14 M5 12h14',grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',search:'M17 17l5 5 M19 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',chat:'M3 4h18v13H9l-6 4z',panel:'M3 4h18v16H3z M15 4v16',menu:'M3 6h18 M3 12h18 M3 18h18',book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',link:'M9 15l6-6 M7 12l-2 2a4 4 0 0 0 6 6l3-3 M10 7l3-3a4 4 0 1 1 6 6l-2 2',shield:'M12 2l8 3v7q0 6-8 10-8-4-8-10V5z M8 12l3 3 5-6',file:'M5 2h9l5 5v15H5z M14 2v6h5 M8 12h8 M8 16h6'};
document.querySelectorAll('[data-icon]').forEach(node=>{node.outerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[node.dataset.icon]+'"/></svg>'});
let copies=1;
function show(title,body){el('modalTitle').textContent=title;el('modalBody').innerHTML=body;el('modal').showModal()}
function inspect(open){el('details').hidden=!open;el('toggle').setAttribute('aria-expanded',String(open))}
inspect(innerWidth>1130);
function finish(ok){el('decision').hidden=true;el('receipt').hidden=false;el('receipt').textContent=ok?'Reserved '+el('quantity').textContent+' for Charlie at Central branch.':'Reservation rejected. No copies were reserved.';el('step').className='';el('step').textContent=ok?'Reservation confirmed':'Reservation rejected';el('draft').disabled=el('submit').disabled=false;el('draft').placeholder='Message Bookstore agent';}
const actions={
context:()=>inspect(el('details').hidden),menu:()=>el('rail').classList.toggle('open'),close:()=>el('modal').close(),restore:()=>location.reload(),
agents:()=>show('Agent directory','<button class="choice" data-act="restore"><span><strong>Bookstore</strong><em>Catalog, inventory and reservations</em></span></button><p>Mail <em>Unavailable in this preview</em></p><p>Analytics <em>Unavailable in this preview</em></p>'),
search:()=>show('Search conversations','<input type="search" aria-label="Search conversations" placeholder="Search by title"><button class="choice" data-act="restore">Central branch inventory</button>'),
source:()=>show('Central branch stock record','<strong>Piranesi</strong><em>Susanna Clarke · Hardcover</em><dl><div><dt>Branch</dt><dd>Central</dd></div><div><dt>Available at lookup</dt><dd>4 copies</dd></div><div><dt>Evidence confidence</dt><dd>98%</dd></div></dl>'),
edit:()=>show('Edit reservation','<label>Copies for Charlie at Central branch<input id="count" type="number" min="1" max="4" required value="'+copies+'"></label><button class="primary" data-act="save">Save changes</button>'),
save:()=>{if(!el('count').reportValidity())return;copies=Number(el('count').value);el('quantity').textContent=copies+(copies===1?' copy':' copies');el('modal').close()},
approve:()=>finish(true),reject:()=>finish(false),
send:()=>{const text=el('draft').value.trim();if(!text)return;const line=document.createElement('p');line.textContent='You · '+text;el('extra').append(line);el('draft').value='';const note=document.createElement('em');note.textContent='Saved in this preview. Live agent replies require a connection.';el('extra').append(note)}
};
document.addEventListener('click',e=>{const button=e.target.closest('[data-act]');if(button)actions[button.dataset.act]()});
document.addEventListener('input',e=>{if(e.target.type==='search')el('modalBody').querySelector('button').hidden=!'central branch inventory'.includes(e.target.value.toLowerCase())});
el('draft').onkeydown=e=>{if(e.key==='Enter')actions.send()};
