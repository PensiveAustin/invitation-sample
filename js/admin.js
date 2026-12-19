(()=>{
const $=id=>document.getElementById(id),E=window.ENV||{};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
// DEMO MODE: no Supabase keys, so sign-in and the guest list run on the sample data in js/demo-data.js (this browser only).
const DEMO=!(E.SUPABASE_URL&&E.SUPABASE_ANON_KEY&&window.supabase),sb=DEMO?null:supabase.createClient(E.SUPABASE_URL,E.SUPABASE_ANON_KEY);
const demoLogin=()=>{$("em").value="admin@demo.example";$("pw").value="demo-password"};
if(DEMO){$("demoBar").hidden=false;demoLogin();
  $("demoReset").onclick=()=>{if(!confirm("Reset the guest list back to the original sample data?"))return;DemoDB.reset();if(!$("app").hidden)load()}}
let rows=[],editing=null;
const show=id=>["setup","login","app"].forEach(x=>$(x).hidden=x!==id);
const status=g=>!g.rsvp?"pending":g.rsvp.attending?"yes":"no";
const LBL={yes:"Attending",no:"Declined",pending:"Pending"};
// Authorisation is enforced by the database (RLS). This check only decides which screen to show.
async function gate(){
  if(DEMO){let on=false;try{on=!!sessionStorage.getItem("demoAdmin")}catch(_){}if(on){show("app");load()}else show("login");return}
  const {data:{session}}=await sb.auth.getSession();if(!session)return show("login");
  const {data,error}=await sb.from("admins").select("user_id").maybeSingle();
  if(error||!data){await sb.auth.signOut();$("lerr").textContent="This account is not authorised for the dashboard.";return show("login")}
  show("app");load()}
$("lf").addEventListener("submit",async e=>{e.preventDefault();$("lerr").textContent="";
  if(!$("em").value||!$("pw").value){$("lerr").textContent="Enter your email and password.";return}
  if(DEMO){try{sessionStorage.setItem("demoAdmin","1")}catch(_){}$("pw").value="";gate();return}
  $("lbtn").disabled=true;
  const {error}=await sb.auth.signInWithPassword({email:$("em").value.trim(),password:$("pw").value});
  $("lbtn").disabled=false;$("pw").value="";
  if(error){$("lerr").textContent="Email or password is incorrect.";return}
  gate()});
$("out").onclick=async()=>{if(DEMO){try{sessionStorage.removeItem("demoAdmin")}catch(_){}rows=[];demoLogin();show("login");return}await sb.auth.signOut();rows=[];show("login")};
async function load(){
  if(DEMO){rows=DemoDB.all().map(g=>({...g}));render();return}
  const {data,error}=await sb.from("guests").select("*, rsvps(*)").order("full_name");
  if(error){$("tb").innerHTML="";$("empty").hidden=false;$("empty").textContent="Could not load guests. Check that you are signed in as an administrator.";return}
  rows=data.map(g=>({...g,rsvp:Array.isArray(g.rsvps)?g.rsvps[0]:g.rsvps}));render()}
function render(){
  const q=$("q").value.trim().toLowerCase(),fl=document.querySelector('input[name=fl]:checked').value;
  const all=rows,list=all.filter(g=>(fl==="all"||status(g)===fl)&&(!q||g.full_name.toLowerCase().includes(q)||g.code.toLowerCase().includes(q)));
  const yes=all.filter(g=>status(g)==="yes"),no=all.filter(g=>status(g)==="no"),pend=all.filter(g=>status(g)==="pending");
  $("stats").innerHTML=[["Invitations",all.length],["Confirmed",yes.length],["Declined",no.length],["Pending",pend.length],["Expected attendees",yes.reduce((a,g)=>a+g.rsvp.party_size,0)]].map(([l,n])=>`<div><b>${n}</b><span>${l}</span></div>`).join("");
  $("tb").innerHTML=list.map(g=>{const r=g.rsvp,s=status(g);return `<tr><td>${esc(g.full_name)}</td><td><code>${esc(g.code)}</code>${g.expires_at&&new Date(g.expires_at)<new Date()?" (expired)":""}</td><td>${g.max_guests}</td><td><span class="tag t-${s}">${LBL[s]}</span></td><td>${r?r.party_size:""}</td><td>${esc(r?.meal)}</td><td>${esc(r?.dietary)}</td><td>${esc(r?.message)}</td><td class="row-act"><button data-e="${g.id}">Edit</button><button data-d="${g.id}">Remove</button></td></tr>`}).join("");
  $("empty").hidden=list.length>0;$("empty").textContent="No guests match. Add a guest to create their invitation code."}
$("q").oninput=render;$("flt").onchange=render;
$("tb").addEventListener("click",async e=>{const b=e.target.closest("button");if(!b)return;
  if(b.dataset.e)return open(rows.find(g=>g.id===b.dataset.e));
  if(b.dataset.d){const g=rows.find(x=>x.id===b.dataset.d);if(!confirm("Remove "+g.full_name+" and their reply? This cannot be undone."))return;
    if(DEMO){DemoDB.save(DemoDB.all().filter(x=>x.id!==g.id));load();return}
    const {error}=await sb.from("guests").delete().eq("id",g.id);if(error)alert("Could not remove this guest.");else load()}});
const A="ABCDEFGHJKMNPQRSTUVWXYZ23456789",mk=()=>[...crypto.getRandomValues(new Uint8Array(8))].map(n=>A[n%A.length]).join("");
function open(g){editing=g||null;$("gt").textContent=g?"Edit guest":"Add guest";$("gerr").textContent="";
  $("gname").value=g?.full_name||"";$("gmax").value=g?.max_guests||1;$("gcode").value=g?.code||mk();
  $("gexp").value=g?.expires_at?g.expires_at.slice(0,10):"";
  document.querySelector('input[name=gs][value='+(g?status(g):"pending")+']').checked=true;
  $("gparty").value=g?.rsvp?.party_size||1;$("gd").showModal();$("gname").focus()}
$("add").onclick=()=>open(null);$("regen").onclick=()=>$("gcode").value=mk();$("gcancel").onclick=()=>$("gd").close();
$("gf").addEventListener("submit",async e=>{e.preventDefault();$("gerr").textContent="";
  const name=$("gname").value.trim(),max=+$("gmax").value,code=$("gcode").value.trim().toUpperCase(),st=document.querySelector('input[name=gs]:checked').value,party=+$("gparty").value;
  if(!name)return $("gerr").textContent="Enter the guest's name.";
  if(!(max>=1&&max<=10))return $("gerr").textContent="Guests allowed must be between 1 and 10.";
  if(!/^[A-Z0-9]{8}$/.test(code))return $("gerr").textContent="The code must be 8 letters or numbers.";
  if(st==="yes"&&!(party>=1&&party<=max))return $("gerr").textContent="Number attending must be between 1 and "+max+".";
  if(DEMO){const all=DemoDB.all();
    if(all.some(x=>x.code===code&&x.id!==editing?.id))return $("gerr").textContent="That invitation code is already in use. Generate a new one.";
    let g=editing&&all.find(x=>x.id===editing.id);if(!g){g={id:DemoDB.uid()};all.push(g)}
    const o=g.rsvp||{};
    Object.assign(g,{full_name:name,max_guests:max,code,expires_at:$("gexp").value?new Date($("gexp").value+"T23:59:59").toISOString():null});
    g.rsvp=st==="pending"?null:{attending:st==="yes",party_size:st==="yes"?party:0,meal:st==="yes"?(o.meal??null):null,dietary:o.dietary??null,message:o.message??null,updated_at:new Date().toISOString()};
    DemoDB.save(all);$("gd").close();load();return}
  $("gsave").disabled=true;
  try{const g={full_name:name,max_guests:max,code,expires_at:$("gexp").value?new Date($("gexp").value+"T23:59:59").toISOString():null};
    let id=editing?.id;
    if(id){const {error}=await sb.from("guests").update(g).eq("id",id);if(error)throw error}
    else{const {data,error}=await sb.from("guests").insert(g).select("id").single();if(error)throw error;id=data.id}
    if(st==="pending"){const {error}=await sb.from("rsvps").delete().eq("guest_id",id);if(error)throw error}
    else{const o=editing?.rsvp||{},{error}=await sb.from("rsvps").upsert({guest_id:id,attending:st==="yes",party_size:st==="yes"?party:0,meal:st==="yes"?(o.meal??null):null,dietary:o.dietary??null,message:o.message??null,updated_at:new Date().toISOString()});if(error)throw error}
    $("gd").close();load()
  }catch(err){$("gerr").textContent=err?.code==="23505"?"That invitation code is already in use. Generate a new one.":"Could not save. Check your connection and that you are signed in as an administrator."}
  $("gsave").disabled=false});
const cell=v=>{let s=String(v??"");if(/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};
$("exp").onclick=()=>{const head=["Guest","Status","Attending","Meal","Dietary","Message","Replied at"];
  const body=rows.map(g=>{const r=g.rsvp;return [g.full_name,LBL[status(g)],r?r.party_size:"",r?.meal,r?.dietary,r?.message,r?.updated_at]});
  const csv="\ufeff"+[head,...body].map(r=>r.map(cell).join(",")).join("\r\n");
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));a.download="rsvps.csv";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
if(sb)sb.auth.onAuthStateChange(ev=>{if(ev==="SIGNED_OUT")show("login")});
gate();
})();
