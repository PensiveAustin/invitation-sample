// Demo notice: a popup shown every time this page is opened, so visitors know it is a portfolio demo.
(()=>{
const d=document.createElement("dialog");d.className="demo-dlg";d.setAttribute("aria-labelledby","demoTitle");d.setAttribute("aria-describedby","demoText");
d.innerHTML='<p class="demo-tag">Portfolio demo</p><h2 id="demoTitle">This is a demo live site</h2>'+
'<div id="demoText"><p><b>This site is entirely fictional and not real.</b> It was made only for portfolio purposes. There is no actual wedding: the couple, venue, date, photos and every detail are made up, and nothing here is a real invitation or event.</p>'+
'<ul><li>Go ahead and try everything: open the envelope, preview outfits and use the map and GPS buttons.</li>'+
'<li>RSVP with code <b>DEMO2027</b>. Replies and the admin guest list are saved only in your browser and are never sent anywhere.</li>'+
'<li>The GPS button uses your location only if you allow it.</li></ul></div>'+
'<button class="btn small" type="button" id="demoOk">Continue to the demo</button>';
document.body.appendChild(d);
d.addEventListener("keydown",e=>{if(e.key==="Escape")e.stopPropagation()}); // Esc closes the notice only, it must not also skip the envelope
d.querySelector("#demoOk").onclick=()=>d.close();
try{d.showModal()}catch(_){d.setAttribute("open","")}
})();
