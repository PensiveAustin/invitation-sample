// DEMO ONLY. Sample guest list shared by the RSVP form and the admin page when Supabase is not connected.
// Everything lives in this browser's localStorage, so a reply sent on the invitation shows up in admin.html.
// Not used at all once real Supabase keys are in js/env.js.
(()=>{
const KEY="demoGuests",day=n=>new Date(Date.now()-n*864e5).toISOString();
const CH="Roasted chicken",FI="Herb-crusted fish",RI="Wild mushroom risotto (vegetarian)";
let n=0;
const G=(full_name,code,max_guests,rsvp,expires_at)=>({id:"g"+(++n),full_name,code,max_guests,expires_at:expires_at||null,rsvp:rsvp||null});
const R=(attending,party_size,meal,ago,dietary,message)=>({attending,party_size:attending?party_size:0,meal:attending?meal:null,dietary:dietary||null,message:message||null,updated_at:day(ago)});
const seed=()=>{n=0;return[
  // codes to try on the invitation's RSVP form (still waiting for a reply)
  G("The Demo Family","DEMO2027",4),G("Alex & Sam Rivera","GUEST001",2),G("Jordan Lee","SOLO0001",1),
  G("Margaret & Tom Ashworth","MT4K9RW2",2,R(true,2,CH,21,null,"So happy for you both. We would not miss it!")),
  G("Priya Nair","PN7XQ3HD",2,R(true,2,RI,18,"Vegetarian","Congratulations, Eleanor and Julian!")),
  G("Daniel Okafor","DO2WJ8KT",1,R(true,1,FI,17)),
  G("The Whitfield Family","WF5RM9CE",5,R(true,4,CH,15,"One child with a nut allergy","The kids are already practising their dance moves.")),
  G("Chloe Bennett","CB8NV4AS",2,R(false,0,null,14,null,"So sorry, we will be abroad that weekend. Sending all our love.")),
  G("Henrik & Maja Lindqvist","HL3PY6ZB",2,R(true,2,FI,12,"Gluten-free (Maja)")),
  G("Aunt Rosalind Hart","RH9UD2FQ",1,R(true,1,CH,11,null,"Wouldn't miss it for the world, darlings.")),
  G("Samuel Ortega","SO6KT3MW",2),
  G("Fiona MacLeod","FM4GH7XN",2),
  G("Ben & Hannah Cho","BC2ZE8RV",3,R(true,3,FI,9,null,"Can we bring a wrap for the evening? Looking forward to it.")),
  G("Desmond Reyes","DR7AC5JP",2,R(false,0,null,8,null,"Clashes with a work trip, but we will raise a glass for you.")),
  G("Tessa Brandt","TB5QN2LY",1),
  G("Isabel & Marcus Delgado","ID8SW4KH",4,R(true,3,RI,6,"Dairy-free")),
  G("Oliver Grant","OG3MX9DT",1,R(true,1,CH,5)),
  G("Nadia Petrov","NP6BF2VC",2,null,day(20)),                       // invitation code already expired
  G("The Kowalski Family","KW4TJ7EA",6,R(true,5,CH,2,"Two vegetarians, one child's menu","Table near the dance floor please!"))
]};
let mem=null;
const read=()=>{try{const v=JSON.parse(localStorage.getItem(KEY));if(Array.isArray(v))return v}catch(_){}return mem};
const write=a=>{mem=a;try{localStorage.setItem(KEY,JSON.stringify(a))}catch(_){}};
window.DemoDB={
  all(){let a=read();if(!a){a=seed();write(a)}return a},
  save:write,
  reset(){mem=null;try{localStorage.removeItem(KEY)}catch(_){}return this.all()},
  uid:()=>"g"+Date.now().toString(36)+Math.random().toString(36).slice(2,6)};
})();
