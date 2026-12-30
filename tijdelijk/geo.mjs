// Eenmalig: coördinaten van adressen en zalen uit OpenStreetMap (Overpass), per plaats twee vragen.
import {readFileSync,writeFileSync} from "node:fs";
const steden=JSON.parse(readFileSync("tijdelijk/punten.json"));
const wacht=ms=>new Promise(r=>setTimeout(r,ms));
const H=["https://overpass-api.de/api/interpreter","https://maps.mail.ru/osm/tools/overpass/api/interpreter"];
async function vraag(q){for(let i=0;i<6;i++){const h=H[i%2];try{const r=await fetch(h,{method:"POST",body:"data="+encodeURIComponent(q),headers:{"user-agent":"zaal-coordinaten/1.0","content-type":"application/x-www-form-urlencoded"},signal:AbortSignal.timeout(150000)});if(r.ok){const j=await r.json();if(!j.remark)return j.elements;console.log(j.remark)}else console.log(r.status,h)}catch(e){console.log(e.message,h)}await wacht(8000*(i+1))}return null}
const kaal=x=>String(x||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim();
const re=x=>x.replace(/[.*+?^${}()|[\]\\]/g,"\\\\$&").replace(/"/g,"");
const pl=e=>[+(e.lat??e.center?.lat)?.toFixed(5),+(e.lon??e.center?.lon)?.toFixed(5)];
const uit={};
for(const s of steden){const [a,b]=s.c,om=`(around:9000,${a},${b})`;
 const straten=[...new Set(s.punten.map(p=>p.straat))];
 const q1=`[out:json][timeout:120];(`+straten.map(x=>s.land==="NL"?`nwr${om}["addr:street"="${x}"];way${om}["highway"]["name"="${x}"];`:`nwr${om}["addr:street"~"${re(x)}",i];way${om}["highway"]["name"~"${re(x)}",i];`).join("")+`);out tags center;`;
 const e1=await vraag(q1);await wacht(3000);
 const r={fout:!e1,punten:{}};
 for(const p of s.punten){const k=kaal(p.straat);
  const adr=(e1||[]).filter(e=>p.nr&&kaal(e.tags["addr:street"]).includes(k)&&new RegExp("^"+p.nr+"([^0-9]|$)").test(e.tags["addr:housenumber"]||""));
  const buur=(e1||[]).filter(e=>p.nr&&kaal(e.tags["addr:street"]).includes(k)&&parseInt(e.tags["addr:housenumber"])).sort((x,y)=>Math.abs(parseInt(x.tags["addr:housenumber"])-p.nr)-Math.abs(parseInt(y.tags["addr:housenumber"])-p.nr))[0];
  const weg=(e1||[]).filter(e=>e.tags.highway&&kaal(e.tags.name).includes(k));
  r.punten[p.id]=adr.length?["adres",[...new Set(adr.map(e=>pl(e).join()))].slice(0,4)]:buur?["buurnummer "+buur.tags["addr:housenumber"],[pl(buur).join()]]:weg.length?["straat",weg.map(e=>pl(e).join()).slice(0,12)]:["niets",[]]}
 const e2=await vraag(`[out:json][timeout:120];(nwr${om}["name"]["amenity"~"^(theatre|arts_centre|cinema|nightclub|community_centre|music_venue|events_venue|conference_centre|concert_hall|exhibition_centre|parking)$"];nwr${om}["name"~"theater|schouwburg|comedy|aula|circus|cultuur|dome|expo|hallen",i]["amenity"!="parking"][!"highway"][!"public_transport"];);out tags center;`);
 r.fout2=!e2;r.namen=(e2||[]).filter(e=>!e.tags.route).map(e=>[(e.tags.name||"").replace(/q[\s-]?park/ig,"").trim(),e.tags.amenity||e.tags.building||e.tags.leisure||e.tags.tourism||"",e.tags["addr:street"]?e.tags["addr:street"]+" "+(e.tags["addr:housenumber"]||""):"",...pl(e)]);
 uit[s.land+"|"+s.plaats]=r;console.log(s.plaats,e1?.length,e2?.length);await wacht(3000)}
writeFileSync("tijdelijk/uit.json",JSON.stringify(uit));
