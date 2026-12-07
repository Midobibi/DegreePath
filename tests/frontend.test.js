import assert from 'node:assert/strict';
import test,{beforeEach} from 'node:test';
import {call,demoLogin,logout} from '../dist/service.js';
import {validateRules} from '../dist/fixture.js';
class Storage {
 constructor(){this.data=new Map();}
 getItem(k){return this.data.get(k)??null;}
 setItem(k,v){this.data.set(k,v);}
 removeItem(k){this.data.delete(k);}
}
beforeEach(()=>{globalThis.localStorage=new Storage();globalThis.sessionStorage=new Storage();demoLogin('student');});
test('Noor sees completed credits and each missing prerequisite',async()=>{
 const audit=await call('/students/1/audit');assert.equal(audit.earned,60);assert.equal(audit.remaining,40);
 assert.deepEqual(audit.courses.find(c=>c.code==='CSCI390').missing,['CSCI300','CSCI335']);
});
test('draft, submission, advisor approval and student readback',async()=>{
 const p=await call('/plans','POST',{term:'Spring 2027',codes:['CSCI335']});
 assert.equal(p.credits,3);await call('/plans/1/submit','POST',{revision:1});
 await assert.rejects(call('/plans/1/approve','POST',{revision:2,note:'OK'}));
 await logout();demoLogin('advisor');await call('/plans/1/approve','POST',{revision:2,note:'OK'});
 await logout();demoLogin('student');const [saved]=await call('/students/1/plans');assert.equal(saved.state,'Approved');assert.equal(saved.advisor_note,'OK');
});
test('blocked course, duplicate, over cap and empty submit',async()=>{
 for(const codes of [['CSCI390'],['CSCI335','CSCI335'],['CSCI335','CSCI342','CSCI345','CSCI373']])await assert.rejects(call('/plans','POST',{term:'Spring 2027',codes}));
 await call('/plans','POST',{term:'Spring 2027',codes:[]});await assert.rejects(call('/plans/1/submit','POST',{revision:1}));
});
test('unknown deadline and appointment request through confirmation',async()=>{
 assert.equal((await call('/policy?question=Deadline')).verified,false);
 await assert.rejects(call('/appointments','POST',{preferred_date:'2000-01-01'}));
 const date='2099-04-15';await call('/appointments','POST',{preferred_date:date});
 await call('/appointments','POST',{preferred_date:date});
 demoLogin('advisor');await call('/appointments/1/confirm','POST');demoLogin('student');
 const dates=await call('/students/1/appointments');assert.equal(dates.length,1);assert.equal(dates[0].state,'Confirmed');assert.equal(dates[0].preferred_date,date);
});
test('restricted role and validated published edition',async()=>{
 await assert.rejects(call('/curricula'));demoLogin('admin');const e=await call('/curricula/1');
 assert.throws(()=>validateRules([{course:'A',requires:'B'},{course:'B',requires:'A'}],['A','B']));
 const draft=await call('/curricula','POST',{...e,label:'CS pilot v2',prerequisites:[...e.prerequisites,{course:'CSCI335',requires:'CSCI390'}].filter(x=>x.course!=='CSCI390')});
 await call('/curricula/'+draft.version_id+'/publish','POST');demoLogin('student');
 assert.equal((await call('/students/1/audit')).courses.find(c=>c.code==='CSCI335').eligible,false);
});
