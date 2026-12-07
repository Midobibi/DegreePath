import {members,initialState,auditOf,campusDate,validateRules,courseRows} from './fixture.js';
const key = 'degreepath-front-end-record';
const sessionKey = 'degreepath-front-end-workspace';

export function session() {
 return JSON.parse(sessionStorage.getItem(sessionKey) || 'null');
}
export function demoLogin(role) {
 sessionStorage.setItem(sessionKey, JSON.stringify({user: members[role]}));
}
export async function logout() {
 sessionStorage.removeItem(sessionKey);
}
export function resetDemo() {
 localStorage.removeItem(key);
}

export async function call(path,method='GET',body){
 const s=session();if(!s)throw Error('Choose a workspace to continue.');
 const state=JSON.parse(localStorage.getItem(key)||'null')||initialState();
 const out=mock(state,s.user,path,method,body);
 if(method!=='GET')localStorage.setItem(key,JSON.stringify(state));
 return structuredClone(out);
}
function mock(s,user,path,method,b){
 const role=user.role;
 const requireRole=(...allowed)=>{if(!allowed.includes(role))throw Error('This workspace is restricted.');};
 const au=auditOf(s.edition);
 if(path==='/students/1/audit'){requireRole('student','advisor');return au;}
 if(path==='/students/1/plans'){requireRole('student','advisor');return s.plan?[s.plan]:[];}
 if(path==='/caseload'){requireRole('advisor');return [{student_id:1,display_name:'Noor',support_reason:'Repeated course attempt',pending_plans:Number(s.plan?.state==='Submitted')}];}
 if(path.startsWith('/policy?')){
  requireRole('student');const q=new URLSearchParams(path.split('?')[1]).get('question');
  const a=s.edition.policies.find(p=>p.question.toLowerCase()===q.toLowerCase());
  return a?{verified:true,answer:a.answer,source_title:a.title,source_url:a.url}:{verified:false,answer:'Check the official academic calendar or ask your assigned advisor.'};
 }
 if(path==='/plans' || /^\/plans\/\d+(\/(submit|approve))?$/.test(path)){
  const p=s.plan,approval=path.endsWith('/approve');
  requireRole(approval?'advisor':'student');
  function check(codes){
   if(new Set(codes).size!==codes.length||codes.some(code=>!au.courses.find(c=>c.code===code)?.eligible))throw Error('Choose eligible courses once each.');
   if(codes.length*3>9)throw Error('The pilot plan limit is 9 credits.');
  }
  if(path==='/plans' && method==='POST'){
   if(p)throw Error('A plan already exists. Reload the planner.');
   check(b.codes);return s.plan={plan_id:1,student_id:1,version_id:s.edition.version_id,term:b.term,codes:b.codes,credits:b.codes.length*3,state:'Draft',revision:1,advisor_note:null};
  }
  if(!p||Number(path.split('/')[2])!==p.plan_id)throw Error('Plan unavailable.');
  if(b.revision!==p.revision)throw Error('The plan changed. Reopen it before continuing.');
  if(method==='PUT'){
   if(p.state==='Approved')throw Error('Approved plans are final.');
   check(b.codes);Object.assign(p,{codes:b.codes,credits:b.codes.length*3,state:'Draft',version_id:s.edition.version_id});
  }else{
   if(!p.codes.length||p.version_id!==s.edition.version_id)throw Error('Save a nonempty plan under the current curriculum first.');
   check(p.codes);
   if(approval && p.state==='Submitted'){p.state='Approved';p.advisor_note=b.note;}
   else if(path.endsWith('/submit')&&p.state==='Draft'){p.state='Submitted';}
   else throw Error('This plan has already changed.');
  }
  p.revision++;return p;
 }
 if(path==='/students/1/appointments'){requireRole('student','advisor');return s.appointments;}
 if(path==='/appointments'){
  requireRole('student');if(!b.preferred_date||b.preferred_date<campusDate())throw Error('Choose today or a later date.');
  const same=s.appointments.find(a=>a.preferred_date===b.preferred_date);if(same)return same;
  if(s.appointments.some(a=>a.state==='Requested'))throw Error('You already have a pending request.');
  const a={appointment_id:s.appointments.length+1,student_id:1,preferred_date:b.preferred_date,state:'Requested'};s.appointments.unshift(a);return a;
 }
 if(/^\/appointments\/\d+\/confirm$/.test(path)){
  requireRole('advisor');const a=s.appointments.find(a=>a.appointment_id===Number(path.split('/')[2]));
  if(!a||a.preferred_date<campusDate())throw Error('This date is no longer available.');
  a.state='Confirmed';return a;
 }
 if(path.startsWith('/curricula')){
  requireRole('admin');
  if(path==='/curricula' && method==='GET')return [s.edition,...s.editions];
  if(path==='/curricula' && method==='POST'){
   validateRules(b.prerequisites,courseRows.map(c=>c[0]));
   if([s.edition,...s.editions].some(e=>e.label===b.label))throw Error('Use a new version name.');
   const v={...b,version_id:Math.max(s.edition.version_id,...s.editions.map(e=>e.version_id))+1,state:'Draft'};s.editions.push(v);return v;
  }
  const id=Number(path.split('/')[2]),v=[s.edition,...s.editions].find(e=>e.version_id===id);
  if(!v)throw Error('Unknown version.');
  if(method==='PUT'){
   if(v.state!=='Draft')throw Error('Only drafts can be edited.');
   validateRules(b.prerequisites,courseRows.map(c=>c[0]));
   Object.assign(v,b);
  }
  if(method==='POST'&&path.endsWith('/publish')){
   if(v.state!=='Draft')throw Error('Choose a draft version.');
   s.editions=s.editions.filter(e=>e!==v);s.editions.push({...s.edition,state:'Archived'});v.state='Active';s.edition=v;
  }
  return v;
 }
 throw Error('Unknown action.');
}
