export function esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
export function button(label,action,value='',style='',disabled=false){
 return '<button type="button" class="'+esc(style)+'" data-action="'+esc(action)+'" data-value="'+esc(value)+'" '+(disabled?'disabled':'')+'>'+esc(label)+'</button>';
}
export function link(label,route,secondary=false){return '<a class="action '+(secondary?'secondary':'')+'" href="#/'+esc(route)+'">'+esc(label)+'</a>';}
export function tag(text){const kind=['Blocked','Requested','Returned'].includes(text)?'warn':['Draft','Remaining','In progress','Review needed'].includes(text)?'neutral':'';return '<span class="tag '+kind+'">'+esc(text)+'</span>';}
export function title(name,description='',context=''){return '<div class="pagehead">'+(context?'<div class="kicker">'+esc(context)+'</div>':'')+'<h1 tabindex="-1">'+esc(name)+'</h1><p class="lead">'+esc(description)+'</p></div>';}
export function item(left,right=''){return '<div class="item"><div>'+left+'</div><div>'+right+'</div></div>';}
export function card(head,body,extra=''){return '<section class="card '+extra+'"><h2>'+esc(head)+'</h2>'+body+'</section>';}
export function field(name,label,input){return '<label for="'+name+'">'+esc(label)+'</label>'+input;}
export function progress(a){return '<div class="credit">'+esc(a.earned)+' <small>of '+esc(a.required)+' credits earned</small></div><progress aria-label="Degree credits earned" value="'+a.earned+'" max="'+a.required+'"></progress><p>'+esc(a.remaining)+' credits remaining</p>';}
export function empty(t){return '<p class="empty">'+esc(t)+'</p>';}
