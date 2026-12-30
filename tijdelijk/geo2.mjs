// Eenmalig: coördinaten van adressen en zalen uit een OpenStreetMap-bestand (Geofabrik), gefilterd met osmium.
import {readFileSync,writeFileSync,createReadStream,existsSync} from "node:fs";
import {createInterface} from "node:readline";
const [,,stap]=process.argv;
const steden=JSON.parse(readFileSync("tijdelijk/punten.json"));
const kaal=x=>String(x||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim();
if(stap==="filters"){for(const land of ["NL","BE"]){const f=[];for(const x of new Set(steden.filter(s=>s.land===land).flatMap(s=>s.punten.map(p=>p.straat)))){const v=land==="BE"?`*${x}*`:x;f.push(`nw/addr:street=${v}`,`w/name=${v}`)}
 f.push("nwr/amenity=theatre,arts_centre,cinema,nightclub,community_centre,music_venue,events_venue,conference_centre,concert_hall,exhibition_centre,parking");
 for(const w of ["heater","chouwburg","omedy","Aula","ircus","ultuur","Dome","Expo","allen"])f.push(`nwr/name=*${w}*`);writeFileSync(`filter-${land}.txt`,f.join("\n")+"\n")}process.exit()}
const D=(p,q)=>{const R=Math.PI/180;return 6371000*Math.hypot((q[1]-p[1])*R*Math.cos(p[0]*R),(q[0]-p[0])*R)};
const uit={};for(const s of steden)uit[s.land+"|"+s.plaats]={punten:{},namen:[],adr:[],weg:[]};
for(const land of ["NL","BE"]){const S=steden.filter(s=>s.land===land).map(s=>({...s,u:uit[land+"|"+s.plaats],k:s.punten.map(p=>kaal(p.straat))}));
 for await(const l of createInterface({input:createReadStream(land+".geojsonseq")})){let e;try{e=JSON.parse(l.replace(/^\x1e/,""))}catch{continue}
  const c=[];const loop=x=>typeof x[0]==="number"?c.push(x):x.forEach(loop);loop(e.geometry.coordinates);
  const xs=c.map(x=>x[0]),ys=c.map(x=>x[1]);const mx=a=>a.reduce((p,q)=>Math.max(p,q)),mn=a=>a.reduce((p,q)=>Math.min(p,q));
  const p=[+((mx(ys)+mn(ys))/2).toFixed(5),+((mx(xs)+mn(xs))/2).toFixed(5)],t=e.properties;
  for(const s of S){if(D(p,s.c)>9000)continue;
   if(t["addr:street"]){const k=kaal(t["addr:street"]);if(s.k.some(x=>k.includes(x)))s.u.adr.push([k,t["addr:housenumber"]||"",p])}
   if(t.highway&&t.name&&!t.amenity){const k=kaal(t.name);if(s.k.some(x=>k.includes(x)))s.u.weg.push([k,p])}
   if(t.name&&!t.highway&&!t.public_transport&&!t.route&&!(t.railway&&!t.amenity)&&(/^(theatre|arts_centre|cinema|nightclub|community_centre|music_venue|events_venue|conference_centre|concert_hall|exhibition_centre|parking)$/.test(t.amenity||"")||/theater|schouwburg|comedy|aula|circus|cultuur|dome|expo|hallen/i.test(t.name)))s.u.namen.push([t.name.replace(/q[\s-]?park/ig,"").trim(),t.amenity||t.building||t.leisure||t.tourism||"",t["addr:street"]?t["addr:street"]+" "+(t["addr:housenumber"]||""):"",...p])}}}
for(const s of steden){const u=uit[s.land+"|"+s.plaats];
 for(const p of s.punten){const k=kaal(p.straat),A=u.adr.filter(a=>a[0]===k||(s.land==="BE"&&a[0].includes(k)));
  const e=A.filter(a=>p.nr&&new RegExp("^"+p.nr+"([^0-9]|$)").test(a[1]));const b=A.filter(a=>p.nr&&parseInt(a[1])).sort((x,y)=>Math.abs(parseInt(x[1])-p.nr)-Math.abs(parseInt(y[1])-p.nr))[0];const w=u.weg.filter(a=>a[0]===k||(s.land==="BE"&&a[0].includes(k)));
  u.punten[p.id]=e.length?["adres",[...new Set(e.map(a=>a[2].join()))].slice(0,6)]:b?["buurnummer "+b[1],[b[2].join()]]:w.length?["straat",w.map(a=>a[1].join()).slice(0,12)]:["niets",[]]}
 delete u.adr;delete u.weg;console.log(s.plaats,Object.values(u.punten).map(x=>x[0].split(" ")[0][0]).join(""),u.namen.length)}
writeFileSync("tijdelijk/uit.json",JSON.stringify(uit));
