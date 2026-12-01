const destinations=['Workspace','Schedules','Memory','Preferences','Orchestration','Approvals','Notifications','Connections','Reports'];
export function route(){
 const [kind,key]=location.hash.slice(1).split('/');
 if(kind==='chat')return {area:'Single agent',id:key||''};
 return {area:destinations.find(a=>a.toLowerCase()===kind)||'Workspace'};
}
export function destination(area,id){
 return area==='Single agent'?'#chat/'+(id||''):area==='Workspace'?'#workspace':'#'+area.toLowerCase();
}
