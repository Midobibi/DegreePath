// Synthetic teaching data. Course codes and example prerequisites follow the Task 05 model.
export const members = {
 student:{account_id:1,display_name:"Noor",role:"student"},
 advisor:{account_id:3,display_name:"Leen",role:"advisor"},
 admin:{account_id:5,display_name:"Department",role:"admin"}
};
export const courseRows=[
 ["CSCI250","Introduction to Programming","Completed"],
 ["CSCI300","Intermediate Programming with Objects","In progress"],
 ["CSCI335","Database Systems","Remaining"],
 ["CSCI342","Fundamentals of Networking Technologies","Remaining"],
 ["CSCI345","Digital Logic","Remaining"],
 ["CSCI373","Robotics Design and Coding","Remaining"],
 ["CSCI390","Web Programming","Remaining"],
 ...Array.from({length:19},(_,i)=>["DEMO"+String(i+1).padStart(2,"0"),"Prior credit unit "+(i+1)+" (fictional)","Completed"])
];
export const initialEdition={version_id:1,label:"CS pilot v1",state:"Active",
 verified_codes:["CSCI335","CSCI342","CSCI345","CSCI373","CSCI390"],
 prerequisites:[...["CSCI335","CSCI342","CSCI345","CSCI373"].map(course=>({course,requires:"CSCI250"})),{course:"CSCI390",requires:"CSCI300"},{course:"CSCI390",requires:"CSCI335"}],
 policies:[{question:"What is a corequisite?",answer:"A corequisite is a course that can be taken alongside another course.",title:"LIU registration overview",url:"https://liu.edu.lb/cms26/public/page.php?slug=overview"}]};
export function initialState(){return {edition:structuredClone(initialEdition),plan:null,appointments:[],editions:[]};}
export function auditOf(edition){
 const courses=courseRows.map(([code,title,status])=>{
  const missing=edition.prerequisites.filter(e=>e.course===code && !courseRows.some(r=>r[0]===e.requires && r[2]==="Completed")).map(e=>e.requires);
  const verified=edition.verified_codes.includes(code);
  return {code,title,status,credits:3,verified,missing,eligible:verified && status==="Remaining" && !missing.length};
 });
 return {version_id:edition.version_id,earned:60,remaining:40,required:100,courses};
}
export function campusDate(){
 const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Beirut",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());
 const value=t=>parts.find(p=>p.type===t).value;
 return [value("year"),value("month"),value("day")].join("-");
}
export function validateRules(edges,known){
 const graph=new Map();
 for(const {course,requires} of edges){
  if(!known.includes(course)||!known.includes(requires))throw Error("Choose course codes in the current curriculum.");
  const list=graph.get(course)||[];
  if(list.includes(requires))throw Error("List each prerequisite only once.");
  list.push(requires);graph.set(course,list);
 }
 const done=new Set(),visiting=new Set();
 function visit(c){
  if(visiting.has(c))throw Error("This rule creates a prerequisite cycle.");
  if(done.has(c))return;
  visiting.add(c);for(const required of graph.get(c)||[])visit(required);
  visiting.delete(c);done.add(c);
 }
 for(const c of graph.keys())visit(c);
}
