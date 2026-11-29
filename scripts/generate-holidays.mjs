import fs from 'node:fs';
import Holidays from 'date-holidays';
import {holidaySources,chinaAnnual,indonesiaAnnual} from '../data/holiday-overrides.mjs';
const names={};for(const line of fs.readFileSync('data/holiday-names.txt','utf8').trim().split(/\r?\n/)){const [key,...values]=line.split('|');if(values.length!==6||values.some(v=>!v))throw Error('Invalid holiday names: '+key);names[key]=values;}
const result={provider:'date-holidays 3.39.2 + reviewed government annual notices',reviewedOn:'2026-11-29',license:'CC BY-SA 3.0 for derived rule data; government sources separately attributed',names,countries:{}};
const addDays=(iso,n)=>{const d=new Date(iso+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
for(const country of ['KR','US','CN','JP','ID','ES']){const years={};for(let year=2026;year<=2030;year++){
 let days=[],working=[];const add=(date,key,kind='PUBLIC',substitute=false)=>days.push({date,key,kind,...(substitute?{substitute:true}:{})});
 for(const h of new Holidays(country,{languages:['en'],types:['public']}).getHolidays(year)){const key=h.name.replace(/ \(substitute day\)$/,'');if(country==='CN'&&!['New Year’s Day','Spring Festival','Qingming Festival','Labour Day','Dragon Boat Festival','Mid-Autumn Festival','National Day'].includes(key))continue;const length=Math.max(1,Math.round((h.end-h.start)/86400000));for(let n=0;n<length;n++)add(addDays(h.date.slice(0,10),n),key,'PUBLIC',!!h.substitute);}
 if(country==='KR'){add(year+'-05-01','Labour Day');const day=new Date(year+'-05-01T12:00:00Z').getUTCDay();if(day===0||day===6)add(addDays(year+'-05-01',day===0?1:2),'Labour Day','PUBLIC',true);if(year===2026)add('2026-06-03','Local elections');}
 if(country==='US'&&year===2027)add('2027-12-31','New Year’s Day','PUBLIC',true); // OPM's 2028 schedule, observed in the preceding civil year.
 if(country==='CN'&&chinaAnnual[year]){days=[];const annual=chinaAnnual[year];for(const [from,to,key]of annual.ranges)for(let date=year+'-'+from;date<=year+'-'+to;date=addDays(date,1))add(date,key);working=annual.working.map(d=>year+'-'+d);}
 if(country==='ID'&&indonesiaAnnual[year]){days=[];for(const kind of ['public','collective'])for(const [date,key]of indonesiaAnnual[year][kind])add(year+'-'+date,key,kind==='public'?'PUBLIC':'COLLECTIVE');}
 days=[...new Map(days.filter(d=>d.date.startsWith(year+'-')).map(d=>[d.date+':'+d.key+':'+d.kind,d])).values()].sort((a,b)=>a.date.localeCompare(b.date)||a.key.localeCompare(b.key));for(const d of days)if(!names[d.key])throw Error('Missing holiday name '+country+' '+year+' '+d.key);
 const sources=holidaySources[country][year]??[];years[year]={quality:sources.length?'REVIEWED':'PROVISIONAL',sources,working,days};
 }result.countries[country]=years;}
fs.writeFileSync('lib/holiday-data.json',JSON.stringify(result)+'\n');console.log(JSON.stringify({countries:Object.keys(result.countries),years:[2026,2030],days:Object.values(result.countries).reduce((n,years)=>n+Object.values(years).reduce((m,y)=>m+y.days.length,0),0),bytes:fs.statSync('lib/holiday-data.json').size}));
