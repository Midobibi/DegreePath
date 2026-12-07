import {session,demoLogin,logout,call,resetDemo} from './service.js';
import {campusDate,validateRules,courseRows} from './fixture.js';
import {esc,button,link,tag,title,item,card,field,progress,empty} from './ui.js';
const main=document.querySelector('main'),nav=document.querySelector('#navigation'),identity=document.querySelector('#identity');
const menus={
 student:[['overview','Overview'],['audit','Degree audit'],['planner','Course planner'],['policy','Policy guide'],['appointments','Appointments']],
 advisor:[['caseload','Caseload'],['review','Plan review'],['confirm','Appointments']],
 admin:[['rules','Rules and sources']]
};
const term='Spring 2027';
let cache={},notice='',question='What is a corequisite?',selectedStudent=null,renderId=0,locked=false,pendingEdition=null;
const route=()=>location.hash.slice(2)||'entry';
function home(){return menus[session()?.user.role]?.[0][0]||'entry';}
function go(name){if(route()===name)render();else location.hash='/'+name;}
function feedback(msg,bad=false){
 const el=document.getElementById('feedback');
 if(el){el.innerHTML='<div class="status '+(bad?'error':'')+'" role="'+(bad?'alert':'status')+'">'+esc(msg)+'</div>';if(bad)el.scrollIntoView({block:'nearest'});}
}
function errorAt(id,msg){
 const el=document.getElementById(id),target=document.getElementById(id+'-error');
 if(!el||!target){feedback(msg,true);return;}
 target.textContent=msg;el.setAttribute('aria-invalid','true');el.focus();
}
function fieldError(id){return '<div class="formerr" role="alert" id="'+id+'-error"></div>';}
function entry(){
 const roles=[['student','Student','Check courses, build a plan and request an appointment.'],['advisor','Advisor','Review Noor’s plan and confirm her appointment.'],['admin','Department','Maintain curriculum rules and policy sources.']];
 return '<section class="hero"><div><div class="kicker">LIU · Computer Science</div><h1 tabindex="-1">Plan your next semester.</h1><p>DegreePath helps you check course requirements and prepare a plan to discuss with your advisor.</p></div><div class="preview"><div class="kicker">Sample student · Noor</div><h2>A course choice</h2>'+item('<strong>Database Systems</strong><small>Introduction to Programming completed</small>',tag('Eligible'))+item('<strong>Web Programming</strong><small>Two prerequisites still needed</small>',tag('Blocked'))+'</div></section><h2 class="heading">Choose a workspace</h2><div class="grid">'+roles.map(([r,n,d])=>'<section class="card roles"><h3>'+n+'</h3><p>'+d+'</p>'+button('Open '+n.toLowerCase()+' demo','role',r)+'</section>').join('')+'</div><div class="entryfoot"><p class="muted">Demo changes are saved in this browser using fictional records.</p>'+button('Reset demo','reset','','link')+'</div>';
}
function navFor(name,s){
 const show=s&&name!=='entry';
 identity.innerHTML=show?'<span>'+esc(s.user.display_name)+'</span>'+button('Switch workspace','switch','','secondary'):'';
 nav.innerHTML=show?'<nav aria-label="Workspace" class="tabs">'+menus[s.user.role].map(([k,v])=>'<a href="#/'+k+'" '+(name===k?'aria-current="page"':'')+'>'+v+'</a>').join('')+'</nav>':'';
}
async function load(name,s){
 const id=s.user.account_id;
 const plans=async sid=>(await call('/students/'+sid+'/plans')).find(p=>p.term===term)||null;
 if(['overview','audit','planner'].includes(name)){
  const [audit,plan]=await Promise.all([call('/students/'+id+'/audit'),plans(id)]);return {audit,plan};
 }
 if(name==='policy')return {answer:await call('/policy?question='+encodeURIComponent(question))};
 if(name==='appointments')return {dates:await call('/students/'+id+'/appointments')};
 if(['caseload','review','confirm'].includes(name)){
  const students=await call('/caseload');
  if(!students.some(st=>st.student_id===selectedStudent))selectedStudent=students[0]?.student_id;
  if(!selectedStudent)return {students,dates:[]};
  if(name==='review')return {students,plan:await plans(selectedStudent)};
  if(name==='confirm')return {students,dates:await call('/students/'+selectedStudent+'/appointments')};
  return {students};
 }
 if(name==='rules'){
  const versions=await call('/curricula'),active=versions.find(v=>v.state==='Active');
  return {edition:await call('/curricula/'+active.version_id),versions};
 }
 return {};
}
function view(name,s,c){
 const user=s.user;const p=c.plan;const a=c.audit;const status=p?.state||'No plan yet';
 const studentName=c.students?.find(x=>x.student_id===selectedStudent)?.display_name||'';
 const choose=c.students?.length>1?field('casepick','Assigned student','<select id="casepick">'+c.students.map(x=>'<option value="'+x.student_id+'" '+(x.student_id===selectedStudent?'selected':'')+'>'+esc(x.display_name)+'</option>').join('')+'</select>'):'';
 if(name==='overview')return title('Welcome, '+user.display_name,'Your degree progress and advising decisions in one place.','Student workspace')+'<div class="cols">'+card('Degree progress',progress(a)+link('View degree audit','audit'),'light')+card(term+' plan',tag(status)+'<p class="gap">'+(p?esc(p.credits)+' selected credits.':'Choose a course to start your plan.')+'</p>'+link('Open planner','planner',true))+'</div><div class="grid gap">'+card('Policy questions','<p>Check the source behind a university rule.</p>'+link('Open policy guide','policy',true))+card('Advisor appointments','<p>Request a date or check a confirmation.</p>'+link('View appointments','appointments',true))+'</div>';
 if(name==='audit'){
  const line=x=>item('<span class="coursecode">'+esc(x.code)+'</span><strong>'+esc(x.title)+'</strong><small>'+x.credits+' credits</small>',tag(x.status));
  return title('Degree audit','Completed courses count toward earned credit. In-progress courses count after you pass.','Student workspace')+'<div class="cols">'+card('Computer Science courses',a.courses.filter(x=>!x.code.startsWith('DEMO')).map(line).join('')+'<details><summary>Prior credit units</summary>'+a.courses.filter(x=>x.code.startsWith('DEMO')).map(line).join('')+'</details>')+card('Degree progress',progress(a)+link('Choose courses','planner'),'light')+'</div>';
 }
 if(name==='planner'){
  const codes=p?.codes||[],final=p?.state==='Approved';
  const list=a.courses.filter(x=>x.verified&&x.status==='Remaining').map(x=>{
   const added=codes.includes(x.code);
   return item('<span class="coursecode">'+esc(x.code)+'</span><strong>'+esc(x.title)+'</strong><small>'+esc(x.missing.length?'Needs '+x.missing.join(' and '):'Prerequisites complete')+' · '+x.credits+' credits</small>',x.eligible?button(added?'Added':'Add','add',x.code,'secondary',added||final):tag('Blocked'));
  }).join('');
  const basket=codes.map(code=>item('<strong>'+esc(a.courses.find(x=>x.code===code)?.title||code)+'</strong><small>'+esc(code)+'</small>',final?'':button('Remove','remove',code,'link'))).join('');
  const stale=p&&p.version_id!==a.version_id&&!final;
  return title('Course planner','Choose eligible courses for '+term+'. The class pilot allows up to nine credits.','Student workspace')+'<div class="cols">'+card('Course options',list||empty('No eligible planning options in this catalog.'))+card('My semester plan',tag(status)+(basket||empty('Your plan is empty. Add a course to begin.'))+'<p class="gap"><strong>'+Number(p?.credits||0)+' / 9 credits</strong></p>'+(stale?'<p>Curriculum rules changed. Review your selection.</p>'+button('Recheck plan','recheck'):'')+(p?.advisor_note?'<p class="gap">Advisor note: '+esc(p.advisor_note)+'</p>':'')+'<div class="actionrow">'+(final?'<p>Continue to LIU to register.</p>':button('Submit for review','submitPlan','','',!codes.length||p?.state==='Submitted'||stale))+'</div>','light')+'</div>';
 }
 if(name==='policy'){
  const ans=c.answer;
  return title('Policy guide','Choose a question to see the reviewed answer or find out who can help.','Student workspace')+card('Ask a question',field('q','Policy question','<select id="q">'+['What is a corequisite?','When is my registration deadline?'].map(q=>'<option '+(q===question?'selected':'')+'>'+esc(q)+'</option>').join('')+'</select>')+'<div class="gap">'+tag(ans.verified?'Verified source':'Advisor guidance')+'<p class="gap">'+esc(ans.answer)+'</p>'+(ans.source_url?'<p><a href="'+esc(ans.source_url)+'" target="_blank" rel="noopener">'+esc(ans.source_title)+'</a></p>':'')+link('Request an appointment','appointments',true)+'</div>','smallcard');
 }
 if(name==='appointments'){
  const pending=c.dates.some(d=>d.state==='Requested');
  return title('Advisor appointments','Choose a preferred date. Your advisor will confirm it here.','Student workspace')+'<div class="cols">'+card('Your requests',dateList(c.dates,false))+card('Request a date',pending?empty('You have a request waiting for confirmation.'):'<form id="book" novalidate>'+field('day','Preferred date (required)','<input id="day" type="date" min="'+campusDate()+'" required aria-describedby="day-error">')+fieldError('day')+'<button>Send request</button></form>')+'</div>';
 }
 if(name==='caseload')return title('Assigned students','Open a student’s plan or review their appointment requests.','Advisor workspace')+card('My caseload',c.students.map(x=>item('<strong>'+esc(x.display_name)+'</strong><small>'+esc(x.support_reason||'No support flag')+' · '+x.pending_plans+' pending plans</small>','<div class="row">'+button('Review plan','case',x.student_id,'secondary')+button('Appointments','datesFor',x.student_id,'secondary')+'</div>')).join('')||empty('No students are assigned to this account.'));
 if(name==='review')return title('Plan review',studentName?studentName+' · '+term:'No assigned student','Advisor workspace')+choose+card('Semester plan',!p?empty('No plan has been saved for this term.') :tag(status)+p.codes.map(code=>item('<strong>'+esc(code)+'</strong>',courseRows.find(x=>x[0]===code)?esc(courseRows.find(x=>x[0]===code)[1]):'')).join('')+'<p class="gap">'+p.credits+' total credits</p>'+(p.state==='Submitted'?'<form id="approve">'+field('note','Advisor note (optional)','<textarea id="note" maxlength="400"></textarea>')+'<button>Approve plan</button></form>':p.advisor_note?'<p>Advisor note: '+esc(p.advisor_note)+'</p>':''),'smallcard');
 if(name==='confirm')return title('Appointment requests',studentName?'Preferred dates for '+studentName+'.':'No assigned student','Advisor workspace')+choose+card('Requests',dateList(c.dates,true),'smallcard');
 if(name==='rules')return rulesScreen(c);
}
function dateList(dates,editable){return dates.map(d=>item('<strong>'+esc(d.preferred_date)+'</strong><small>Preferred advising date</small>','<div class="row">'+tag(d.state)+(editable&&d.state==='Requested'?button('Confirm date','confirmDate',d.appointment_id):'')+'</div>')).join('')||empty('No appointment requests yet.');}
function rulesScreen(c){
 const e=c.edition,first=e.policies[0]||{title:'',url:'',question:'What is a corequisite?',answer:''};
 const input=(id,val)=>'<input id="'+id+'" value="'+esc(val)+'" aria-describedby="'+id+'-error">'+fieldError(id);
 const options=courseRows.filter(c=>!c[0].startsWith('DEMO')).map(c=>'<option '+(c[0]==='CSCI390'?'selected':'')+'>'+c[0]+'</option>').join('');
 return title('Rules and sources','Publish a new edition so future course checks use the reviewed rules.','Department workspace')+'<div class="cols">'+card('Edit a curriculum edition','<form id="publish" novalidate>'+field('edition','New version name (required)',input('edition',''))+field('course','Course to update','<select id="course">'+options+'</select>')+field('prereqs','Prerequisite codes (separated by commas)',input('prereqs',e.prerequisites.filter(r=>r.course==='CSCI390').map(r=>r.requires).join(', ')))+field('source','Policy source title (required)',input('source',first.title))+field('url','Official LIU source URL (required)',input('url',first.url))+'<div class="row"><button>Publish version</button>'+button('Discard edits','discard','','secondary')+'</div></form>')+card('Published edition','<p><strong>'+esc(e.label)+'</strong></p><p class="gap">Edits take effect after publication. Existing approved plans keep their recorded version.</p>','light')+'</div>';
}
async function render(){
 const serial=++renderId,name=route(),s=session();cache={};navFor(name,s);
 const permitted=s&&menus[s.user.role]?.some(([k])=>k===name);
 let html;
 try{
  if(name==='entry')html=entry();
  else if(!permitted)html=title('Access denied','Choose your workspace to continue.')+link('Back to my workspace',home());
  else{
   main.setAttribute('aria-busy','true');main.innerHTML='<p class="busy" role="status">Loading workspace…</p>';
   const data=await load(name,s);if(serial!==renderId)return;cache=data;html=view(name,s,data);
  }
 }catch(e){html=title('Could not load this screen',e.message)+button('Try again','retry')+' '+link('Choose workspace','entry',true);}
 if(serial!==renderId)return;
 main.innerHTML='<div id="feedback"></div>'+html;main.setAttribute('aria-busy','false');
 document.title=(main.querySelector('h1')?.textContent||'Workspace')+' · DegreePath';
 if(notice){feedback(notice);notice='';main.focus();}
}
async function action(fn){
 if(locked)return;locked=true;const trigger=document.activeElement;const canDisable=trigger?.tagName==='BUTTON';if(canDisable)trigger.disabled=true;
 main.setAttribute('aria-busy','true');
 try{await fn();}catch(e){feedback(e.message,true);}
 finally{locked=false;main.setAttribute('aria-busy','false');if(canDisable&&trigger.isConnected)trigger.disabled=false;}
}
async function changeCodes(codes){
 const p=cache.plan;if(codes.length*3>9)throw Error('The pilot limit is 9 credits. Remove a course first.');
 await (p?call('/plans/'+p.plan_id,'PUT',{codes,revision:p.revision}):call('/plans','POST',{term,codes}));
 notice='Draft saved. '+codes.length*3+' credits selected.';await render();
}
document.addEventListener('click',e=>{
 if(e.target.closest('.skip')){e.preventDefault();main.focus();return;}
 const b=e.target.closest('[data-action]');if(!b)return;
 const {action:key,value}=b.dataset;
 action(async()=>{
  switch(key){
   case 'role':await logout();demoLogin(value);pendingEdition=null;selectedStudent=null;question='What is a corequisite?';go(home());break;
   case 'switch':await logout();selectedStudent=null;go('entry');break;
   case 'reset':if(confirm('Reset the fictional demo plans, dates and rules in this browser?')){resetDemo();feedback('Demo data reset.');}break;
   case 'retry':await render();break;
   case 'discard':pendingEdition=null;notice='Edits discarded.';await render();break;
   case 'case':case 'datesFor':selectedStudent=Number(value);go(key==='case'?'review':'confirm');break;
   case 'add':await changeCodes([...(cache.plan?.codes||[]),value]);break;
   case 'remove':await changeCodes(cache.plan.codes.filter(c=>c!==value));break;
   case 'recheck':await changeCodes(cache.plan.codes);break;
   case 'submitPlan':await call('/plans/'+cache.plan.plan_id+'/submit','POST',{revision:cache.plan.revision});notice='Plan submitted to your assigned advisor.';await render();break;
   case 'confirmDate':await call('/appointments/'+value+'/confirm','POST');notice='Appointment date confirmed.';await render();break;
  }
 });
});
document.addEventListener('change',e=>{
 if(e.target.id==='q'){question=e.target.value;render().then(()=>document.getElementById('q')?.focus());}
 if(e.target.id==='casepick'){selectedStudent=Number(e.target.value);render();}
 if(e.target.id==='course'){document.querySelector('#prereqs').value=cache.edition.prerequisites.filter(r=>r.course===e.target.value).map(r=>r.requires).join(', ');}
});
document.addEventListener('submit',e=>{
 e.preventDefault();const f=e.target;const v=id=>document.getElementById(id).value.trim();
 action(async()=>{
  if(f.id==='book'){
   if(!v('day')||v('day')<campusDate())return errorAt('day','Choose today or a later date in Beirut.');
   await call('/appointments','POST',{preferred_date:v('day')});notice='Appointment requested. Your advisor will confirm the date.';await render();
  }
  if(f.id==='approve'){await call('/plans/'+cache.plan.plan_id+'/approve','POST',{revision:cache.plan.revision,note:v('note')});notice='Plan approved. The student can now see your decision.';await render();}
  if(f.id==='publish'){
   const label=v('edition'),code=v('course'),title=v('source'),url=v('url'),base=cache.edition;
   if(!label)return errorAt('edition','Enter a new version name.');
   if(!title)return errorAt('source','Enter the source title.');
   let u;try{u=new URL(url);}catch{}
   if(!u||u.protocol!=='https:'||!['liu.edu.lb','www.liu.edu.lb','admincmssas.liu.edu.lb'].includes(u.hostname)||u.username||u.password||u.port)return errorAt('url','Enter an approved LIU HTTPS address.');
   const all=base.prerequisites.filter(r=>r.course!==code).concat(v('prereqs').split(',').map(s=>s.trim().toUpperCase()).filter(Boolean).map(requires=>({course:code,requires})));
   try{validateRules(all,courseRows.map(c=>c[0]));}catch(err){return errorAt('prereqs',err.message);}
   const policies=base.policies.map((p,i)=>i?p:{...p,title,url});
   if(!policies.length)throw Error('This edition has no reviewed answer to update.');
   const body={label,prerequisites:all,policies,verified_codes:base.verified_codes};
   const draft=pendingEdition&&pendingEdition.label===label?await call('/curricula/'+pendingEdition.version_id,'PUT',body):await call('/curricula','POST',body);
   pendingEdition=draft;await call('/curricula/'+draft.version_id+'/publish','POST');pendingEdition=null;notice='Published '+label+'.';await render();
  }
 });
});
window.addEventListener('hashchange',async()=>{await render();main.focus();});
window.addEventListener('storage',()=>{if(session())render();});
render();
