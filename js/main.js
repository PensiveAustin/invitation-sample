document.querySelectorAll("[data-k]").forEach(e=>e.textContent=CONFIG[e.dataset.k]);
const $=id=>document.getElementById(id),reduce=matchMedia("(prefers-reduced-motion:reduce)").matches;

/* Envelope: image-layer animation (see css/envelope.css, css/envelope-anim.css) */
const intro=$("intro"),env=$("env"),status=$("envStatus"),SEQ_HANDOFF=4000; // ms; keyframes run 4.4s, the page fades in over the last stretch
let busy=false,timer=0;
const behind=[...document.querySelectorAll("body>nav,body>main,body>footer")]; // not reachable while the envelope covers the page
const setBehind=on=>behind.forEach(e=>{e.inert=on});setBehind(true);
const layers=[...env.querySelectorAll("img")];
function fit(){const u=env.offsetWidth/354,card=Math.min(innerWidth*.88,460,innerHeight*.8);env.style.setProperty("--fs",Math.max(1,Math.min(1.9,card/(306*u))).toFixed(3));
  env.style.setProperty("--pan",Math.max(0,Math.min(160,345-(innerHeight/2-14)/u)).toFixed(1))} // keeps the rising card on screen in short viewports
fit();addEventListener("resize",fit);
$("cardImg").alt=CONFIG.names+" — "+CONFIG.dateLong+". Together with their families. With love, to our dear guest.";
function enter(){clearTimeout(timer);busy=false;status.textContent="Invitation opened.";intro.classList.add("gone");document.body.classList.remove("locked");
  intro.setAttribute("aria-hidden","true");setBehind(false);scrollTo(0,0);
  const top=$("top");if(top){top.tabIndex=-1;top.focus({preventScroll:true})}}
async function openEnv(){if(busy)return;busy=true;
  if(reduce){enter();return}
  // make sure every PNG layer is decoded so the first frames never pop in
  try{await Promise.all(layers.map(i=>i.decode?i.decode():0))}catch(e){}
  if(!busy)return; // skipped while decoding
  status.textContent="Opening your invitation.";fit();
  env.classList.add("press","play");env.style.setProperty("--rx","0deg");env.style.setProperty("--ry","0deg");
  timer=setTimeout(enter,SEQ_HANDOFF)}
$("seal").onclick=e=>{e.stopPropagation();openEnv()};
env.addEventListener("click",openEnv);
$("skip").onclick=enter;
addEventListener("keydown",e=>{if(e.key==="Escape"&&!intro.classList.contains("gone"))enter()});
$("replay").onclick=()=>{clearTimeout(timer);busy=false;env.classList.remove("press","play");void env.offsetWidth;
  status.textContent="";intro.removeAttribute("aria-hidden");intro.classList.remove("gone");document.body.classList.add("locked");setBehind(true);fit();setTimeout(()=>$("seal").focus({preventScroll:true}),60)}; // wait for the fade-in: hidden elements cannot take focus
if(!reduce)intro.addEventListener("pointermove",e=>{if(env.classList.contains("press"))return;const r=intro.getBoundingClientRect();env.style.setProperty("--ry",((e.clientX/r.width-.5)*10)+"deg");env.style.setProperty("--rx",((.5-e.clientY/r.height)*8)+"deg")});

/* Countdown */
const target=new Date(CONFIG.date).getTime();
function tick(){let t=Math.max(0,target-Date.now())/1000;
  $("d").textContent=Math.floor(t/86400);$("h").textContent=Math.floor(t%86400/3600);
  $("m").textContent=Math.floor(t%3600/60);$("s").textContent=Math.floor(t%60)}
tick();setInterval(tick,1000);

/* Gallery + lightbox */
const gal=$("gal"),lb=$("lb");
CONFIG.gallery.forEach((g,i)=>{const b=document.createElement("button");b.className="g"+(i+1);b.setAttribute("aria-label","Open photograph: "+g.cap);
  b.innerHTML='<div class="in" style="background:linear-gradient(150deg,'+(g.tone||"#A3A58C")+',#414638)">'+(g.src?'<img loading="lazy" alt="'+g.cap+'" src="'+g.src+'">':"")+'</div><span class="cap">'+g.cap+"</span>";
  b.onclick=()=>{$("lbimg").style.background="linear-gradient(150deg,"+(g.tone||"#A3A58C")+",#414638)";
    $("lbimg").innerHTML=g.src?'<img alt="'+g.cap+'" src="'+g.src+'">':"";$("lbcap").textContent=g.cap;lb.showModal()};
  gal.appendChild(b)});
$("lbx").onclick=()=>lb.close();lb.addEventListener("click",e=>{if(e.target===lb)lb.close()});

/* Dress code preview: one transparent PNG per colour and guest, stacked and cross-faded (see css/style.css) */
const sw=$("swatches"),cols=CONFIG.dress.colors,figs={her:$("figHer"),him:$("figHim")},
  KIND={her:"gown",him:"suit"},CAP={her:"For her",him:"For him"},imgs={her:{},him:{}},dst={her:{},him:{}};
let cur=0,said="";
const url=(c,w)=>CONFIG.dress.images.replace("{id}",c.id).replace("{who}",w);
for(const w in figs){
  figs[w].innerHTML='<div class="dstage"></div><p class="nopic"></p><figcaption>'+CAP[w]+"</figcaption>";
  const stage=figs[w].firstChild;
  cols.forEach(c=>{const im=new Image();im.className="pic";im.alt=c.name+" "+KIND[w]+" on a mannequin";im.decoding="async";
    im.draggable=false;im.setAttribute("aria-hidden","true");
    im.onload=()=>{dst[w][c.id]="ok";if(cols[cur]===c)show()};
    im.onerror=()=>{dst[w][c.id]="missing";im.remove();if(cols[cur]===c)show()}; // no file for this colour: panel shows a note instead
    imgs[w][c.id]=im;stage.appendChild(im)})}
function request(c){for(const w in figs){const im=imgs[w][c.id];if(im&&!dst[w][c.id]){dst[w][c.id]="loading";im.src=url(c,w)}}}
function show(){const c=cols[cur],gone=[];
  for(const w in figs){const f=figs[w],n=f.querySelector(".nopic"),miss=dst[w][c.id]==="missing";
    for(const id in imgs[w]){const on=id===c.id&&dst[w][id]==="ok",im=imgs[w][id];im.classList.toggle("on",on);im.setAttribute("aria-hidden",on?"false":"true")}
    n.textContent="No "+KIND[w]+" preview in this colour.";n.classList.toggle("on",miss);if(miss)gone.push(KIND[w])}
  const say=c.name+(gone.length?". No "+gone.join(" or ")+" preview in this colour.":"");
  if(say!==said){said=say;const e=$("colName");e.textContent=c.name;
    if(gone.length){const x=document.createElement("span");x.className="sr";x.textContent=say.slice(c.name.length);e.appendChild(x)}}}
function pickColor(i){cur=i;const c=cols[i];request(c);
  [...sw.children].forEach((b,j)=>{b.setAttribute("aria-checked",j===i);b.tabIndex=j===i?0:-1});show()}
cols.forEach((c,i)=>{const b=document.createElement("button");b.type="button";b.className="swb";b.setAttribute("role","radio");
  b.setAttribute("aria-label",c.name);b.title=c.name;b.style.background=c.hex;
  b.onclick=()=>pickColor(i);
  b.onkeydown=e=>{const n={ArrowRight:(i+1)%cols.length,ArrowDown:(i+1)%cols.length,ArrowLeft:(i-1+cols.length)%cols.length,
    ArrowUp:(i-1+cols.length)%cols.length,Home:0,End:cols.length-1}[e.key];
    if(n!==undefined){e.preventDefault();pickColor(n);sw.children[n].focus()}};
  sw.appendChild(b)});
pickColor(0);
// the other colours load once the page is idle; a click on one that has not loaded yet requests it at once
const rest=()=>cols.forEach(request);
addEventListener("load",()=>"requestIdleCallback"in window?requestIdleCallback(rest,{timeout:4000}):setTimeout(rest,1500));

/* Mobile menu */
const mb=$("menuBtn"),nl=$("navList");
mb.onclick=()=>{const o=nl.classList.toggle("open");mb.setAttribute("aria-expanded",o)};
nl.addEventListener("click",e=>{if(e.target.tagName==="A"){nl.classList.remove("open");mb.setAttribute("aria-expanded","false")}});
/* Directions, copy address, calendar, print */
/* Venue map + GPS (Google Maps embed): everything comes from CONFIG.lat / CONFIG.lng */
{const ll=CONFIG.lat+","+CONFIG.lng,V=[CONFIG.lat,CONFIG.lng],msg=$("distMsg"),btn=$("distBtn"),simBtn=$("simBtn"),rb=$("resetBtn"),f=$("venueMap");
const embed=q=>"https://www.google.com/maps?"+q+"&hl=en&output=embed";
const home=()=>{f.src=embed("q="+ll+"("+encodeURIComponent(CONFIG.venue)+")&z=15");rb.hidden=true};
home();
$("mapLink").href="https://www.google.com/maps/search/?api=1&query="+ll;
$("dirLink").href="https://www.google.com/maps/dir/?api=1&destination="+ll+"&travelmode=driving"; // Google starts from the visitor's own location
$("wazeLink").href="https://waze.com/ul?ll="+ll+"&navigate=yes";
const dist=(a,b)=>{const r=x=>x*Math.PI/180,h=Math.sin(r(b[0]-a[0])/2)**2+Math.cos(r(a[0]))*Math.cos(r(b[0]))*Math.sin(r(b[1]-a[1])/2)**2;return 12742*Math.asin(Math.sqrt(h))};
const show=(a,acc,sim)=>{const km=dist(a,V);
  msg.textContent=(sim?"Demo spot: ":"")+(km<1?"You are less than 1 km from the venue":"You are about "+km.toFixed(km<10?1:0)+" km from the venue")+", in a straight line. The map shows the driving route."+(acc>1500&&!sim?" Your device gave only an approximate location.":"")+(sim?" This is a sample position, not your real location.":"");
  f.src=embed("saddr="+a[0].toFixed(5)+","+a[1].toFixed(5)+"&daddr="+ll);rb.hidden=false};
btn.onclick=()=>{
  if(!navigator.geolocation||!window.isSecureContext){msg.textContent="Your browser cannot share its location on this page. Please use Get directions.";return}
  msg.textContent="Finding your location\u2026";btn.disabled=true;
  navigator.geolocation.getCurrentPosition(p=>{btn.disabled=false;btn.textContent="Update my location";show([p.coords.latitude,p.coords.longitude],p.coords.accuracy,false)},
    e=>{btn.disabled=false;msg.textContent=e.code===1?"Location permission was declined. Please use Get directions instead.":"We could not get your location. Please use Get directions instead."},{enableHighAccuracy:true,timeout:15000,maximumAge:30000})};
// Demo helper: most visitors of this sample site are nowhere near San Jose City, so offer a pretend guest about 2 km away.
simBtn.onclick=()=>show([CONFIG.lat-.0122,CONFIG.lng+.0137],0,true);
rb.onclick=()=>{home();msg.textContent=""}}
$("copyAddr").onclick=async()=>{const t=CONFIG.venue.replace(/ \(.*\)/,"")+", "+CONFIG.address,s=$("copyMsg");
  try{await navigator.clipboard.writeText(t);s.textContent="Address copied."}catch(_){s.textContent="Copy failed. Select the address above and copy it manually."}};
const st=new Date(CONFIG.date),en=new Date(st.getTime()+8*36e5),fd=d=>d.toISOString().replace(/[-:]/g,"").replace(/\.\d{3}/,""),
  title="Wedding of "+CONFIG.names,loc=CONFIG.venue+", "+CONFIG.address;
$("gcal").href="https://calendar.google.com/calendar/render?action=TEMPLATE&text="+encodeURIComponent(title)+"&dates="+fd(st)+"/"+fd(en)+"&location="+encodeURIComponent(loc);
$("ics").onclick=()=>{const esc=s=>s.replace(/[\\;,]/g,"\\$&"),
  t=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Wedding Invitation//EN","BEGIN:VEVENT","UID:"+fd(st)+"@wedding-invitation","DTSTAMP:"+fd(new Date()),"DTSTART:"+fd(st),"DTEND:"+fd(en),"SUMMARY:"+esc(title),"LOCATION:"+esc(loc),"END:VEVENT","END:VCALENDAR"].join("\r\n"),
  a=document.createElement("a");a.href=URL.createObjectURL(new Blob([t],{type:"text/calendar"}));a.download="wedding.ics";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
$("printBtn").onclick=()=>window.print();
$("mailLink").href="mailto:"+CONFIG.contactEmail;
