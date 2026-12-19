(()=>{
const $=id=>document.getElementById(id),E=window.ENV||{};
const real=E.SUPABASE_URL&&E.SUPABASE_ANON_KEY&&window.supabase?supabase.createClient(E.SUPABASE_URL,E.SUPABASE_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false}}):null;
// DEMO MODE: with no Supabase configured, a local stand-in answers the same two calls so the whole flow works.
// Guests and replies live in js/demo-data.js (this browser only), so replies show up in admin.html. Nothing is sent anywhere.
const demo={rpc:async(fn,a)=>{await new Promise(r=>setTimeout(r,450));
  const all=DemoDB.all(),g=all.find(x=>x.code===a.p_code);
  if(!g)return{data:{ok:false,error:"invalid_code"}};
  if(g.expires_at&&new Date(g.expires_at)<new Date())return{data:{ok:false,error:"expired_code"}};
  if(fn==="get_invitation")return{data:{ok:true,name:g.full_name,max_guests:g.max_guests,rsvp:g.rsvp}};
  if(a.p_attending&&(a.p_party_size<1||a.p_party_size>g.max_guests))return{data:{ok:false,error:"invalid_party_size"}};
  g.rsvp={attending:a.p_attending,party_size:a.p_party_size,meal:a.p_meal,dietary:a.p_dietary||null,message:a.p_message||null,updated_at:new Date().toISOString()};
  DemoDB.save(all);return{data:{ok:true}}}};
const sb=real||demo;
if(!real){const h=$("codeHelp");h.textContent="Demo site: try DEMO2027 (4 guests), GUEST001 (2) or SOLO0001 (1). Replies are saved only in this browser.";h.style.color=""}
const MSG={invalid_code:"That code was not recognised. Check it against your invitation and try again.",
  expired_code:"This invitation code has expired. Please contact us.",
  too_many_attempts:"Too many attempts. Please wait ten minutes and try again.",
  invalid_party_size:"That number of guests is not allowed on your invitation.",
  slow_down:"Please wait a few seconds before sending again.",
  invalid_input:"Some details look invalid. Please check the form and try again.",
  generic:"We could not reach the server. Check your connection and try again."};
const cf=$("codeForm"),f=$("f");let code="",inv=null;
const fail=(el,m)=>{el.textContent=m};
const busy=(b,on,t)=>{b.disabled=on;b.textContent=on?"Please wait…":t};
async function call(fn,args){try{const {data,error}=await sb.rpc(fn,args);if(error||!data)return{ok:false,error:"generic"};return data}catch(_){return{ok:false,error:"generic"}}}
cf.addEventListener("submit",async e=>{e.preventDefault();fail($("err1"),"");
  const v=$("code").value.trim().toUpperCase();
  if(!/^[A-Z0-9]{8}$/.test(v)){$("code").setAttribute("aria-invalid","true");fail($("err1"),"Enter the 8-character code from your invitation.");$("code").focus();return}
  $("code").removeAttribute("aria-invalid");busy($("findBtn"),true);
  const r=await call("get_invitation",{p_code:v});busy($("findBtn"),false,"Find my invitation");
  if(!r.ok){fail($("err1"),MSG[r.error]||MSG.generic);return}
  code=v;inv=r;cf.hidden=true;f.hidden=false;build();$("hello").focus()});
function pill(name,val,label,checked){const l=document.createElement("label");l.className="pick";
  const i=document.createElement("input");i.type="radio";i.name=name;i.value=val;i.checked=!!checked;
  const s=document.createElement("span");s.textContent=label;l.append(i,s);return l}
function build(){$("hello").textContent="Invitation for "+inv.name;
  const nb=$("nBox");nb.querySelectorAll(".pick").forEach(x=>x.remove());
  for(let i=1;i<=inv.max_guests;i++)nb.append(pill("n",i,String(i),false));
  const p=inv.rsvp;
  if(p){f.att.value=p.attending?"yes":"no";if(p.attending){f.n.value=p.party_size;f.meal.value=p.meal||""}
    $("diet").value=p.dietary||"";$("msg").value=p.message||""}
  else{f.att.value="yes";if(inv.max_guests===1)f.n.value="1"}
  toggle()}
function toggle(){$("more").hidden=f.att.value!=="yes"}
f.addEventListener("change",toggle);
$("back").onclick=()=>{f.hidden=true;cf.hidden=false;code="";inv=null;f.reset();$("code").value="";$("code").focus()};
f.addEventListener("submit",async e=>{e.preventDefault();fail($("err2"),"");
  const yes=f.att.value==="yes",n=yes?+f.n.value:0;
  if(!f.att.value){fail($("err2"),"Please tell us whether you will attend.");return}
  if(yes&&!n){fail($("err2"),"Please choose how many will attend.");return}
  if(yes&&!f.meal.value){fail($("err2"),"Please choose a meal.");return}
  busy($("go"),true);
  const r=await call("submit_rsvp",{p_code:code,p_attending:yes,p_party_size:n,p_meal:yes?f.meal.value:null,p_dietary:$("diet").value,p_message:$("msg").value});
  busy($("go"),false,"Send reply");
  if(!r.ok){fail($("err2"),MSG[r.error]||MSG.generic);return}
  $("who").textContent=inv.name;
  $("okmsg").textContent=yes?"Your reply is in for "+n+" guest"+(n>1?"s":"")+". We will see you on "+CONFIG.dateLong+". You can change your reply any time before "+CONFIG.rsvpBy+" using the same code.":"We will miss you, and we are grateful you let us know. You can change your reply with the same code.";
  f.hidden=true;$("ok").hidden=false;$("ok").focus()});
$("edit").onclick=()=>{$("ok").hidden=true;f.hidden=false;$("hello").focus()};
})();
