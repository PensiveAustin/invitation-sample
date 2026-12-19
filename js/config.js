// Edit this file to personalise the invitation. Nothing else needs to change.
const CONFIG={
  first:"Eleanor",second:"Julian",
  date:"2027-09-18T16:00:00+08:00",dateLong:"Saturday, 18 September 2027",
  ceremonyTime:"4:00 in the afternoon",receptionTime:"6:00 in the evening",
  venue:"The Orchard House (sample venue)",address:"Poblacion, San Jose City, Nueva Ecija, Philippines",
  lat:15.7944,lng:120.9934, // map pin + GPS: currently the Poblacion (town centre) of San Jose City. Replace with the real venue's coordinates.
  rsvpBy:"1 August 2027",
  contactEmail:"hello@example.com", // SAMPLE address: replace with a real one
  retention:"30 days after the wedding",
  lastUpdated:"19 December 2026",
  gallery:[ // {src:"images/photos/…", cap:"…"}; leave src empty for a placeholder
    {src:"images/photos/moment-1.webp",cap:"Looking at each other"},
    {src:"images/photos/moment-2.webp",cap:"Walking together"},
    {src:"images/photos/moment-3.webp",cap:"A kiss on the forehead"},
    {src:"images/photos/moment-4.webp",cap:"Sharing a laugh"},
    {src:"images/photos/moment-5.webp",cap:"The dip"},
    {src:"images/photos/moment-6.webp",cap:"A happy embrace"}]
};
CONFIG.names=CONFIG.first+" & "+CONFIG.second;
CONFIG.initials=CONFIG.first[0]+" & "+CONFIG.second[0];

// Dress code preview. One transparent PNG per colour and guest, loaded from the path below,
// e.g. images/dress/olive-her.webp and images/dress/olive-him.webp (made by tools/prepare-dress-images.py).
// A colour whose image is missing still works: that panel shows "No gown/suit preview in this colour".
// To bring back chocolate brown: add {id:"chocolate",name:"Chocolate brown",hex:"#5E4631"} below, put chocolate-her.webp
// next to it (tools/prepare-dress-images.py makes it), and it works with no other change.
// hex is only the swatch colour; name is the accessible label. Add, remove or reorder colours freely.
CONFIG.dress={images:"images/dress/{id}-{who}.webp",colors:[
  {id:"olive",name:"Deep olive",hex:"#414638"},
  {id:"sage",name:"Muted sage",hex:"#A3A58C"},
  {id:"champagne",name:"Warm champagne",hex:"#B59A70"},
  {id:"rose",name:"Dusty rose",hex:"#B98B85"}]};
CONFIG.year=new Date().getFullYear();
