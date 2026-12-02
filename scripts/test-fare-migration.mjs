export function fareMigrationRows({externalId='owned-fare-tour',date='2031-04-06'}={}){
 const common={productExternalId:externalId},options=['regular','alternate'];
 return {
 products:[{externalId,title:'Owned passenger tour',region:'Seoul',unit:'PERSON',currency:'KRW',price:'',description:'Owned migration description',policy:'Owned terms',sourceLocale:'en','Unmapped original column':'preserve this source byte sequence'}],
 pools:[{...common,externalId:'shared',name:'Shared',scope:'TIME',unit:'PERSON',unitLabel:'people',countInfants:'false'},{...common,externalId:'student-stock',name:'Student physical stock',scope:'TIME',unit:'PERSON',unitLabel:'people',countInfants:'true'}],
 slots:[{...common,poolExternalId:'shared',externalId:'morning',name:'Morning service',start:'09:00',end:'10:00'},{...common,poolExternalId:'student-stock',externalId:'student-am',name:'Student physical slot',start:'09:00',end:'10:00'}],
 packages:options.map(id=>({...common,externalId:'pkg-'+id,name:'Package '+id,serviceLanguage:'EN_GUIDE',pickupHotelRequired:'true',dropoffHotelRequired:'false'})),
 options:options.map(id=>({...common,packageExternalId:'pkg-'+id,externalId:id,name:'Choice '+id,poolExternalId:'shared',slotExternalIds:'morning',pricingMode:'PAX',minAdults:'0'})),
 fares:options.flatMap(optionExternalId=>['PAX','ADULT','CHILD','SENIOR','YOUTH','STUDENT','INFANT','STUDENT'].map((kind,i)=>({...common,optionExternalId,externalId:i===7?'student-b':kind.toLowerCase(),kind,name:i===5?'Campus A':i===7?'Campus B':'',price:String([900,1000,500,800,600,650,0,700][i]),remarks:kind==='STUDENT'?'Student gate':'',...(kind==='INFANT'?{minAgeValue:'1',minAgeUnit:'MONTH',maxAgeValue:'12',maxAgeUnit:'MONTH'}:kind==='CHILD'?{minAgeValue:'0',minAgeUnit:'YEAR',maxAgeValue:'12',maxAgeUnit:'YEAR'}:kind==='STUDENT'?{minAgeValue:'13',minAgeUnit:'YEAR'}:{})}))),
 fare_inventory:options.flatMap(optionExternalId=>['student','student-b'].map(fareExternalId=>({...common,optionExternalId,fareExternalId,poolExternalId:'student-stock',slotExternalId:'morning',poolSlotExternalId:'student-am'}))),
 fare_return_times:options.flatMap(optionExternalId=>[{...common,optionExternalId,fareExternalId:'student',time:'18:30',description:'Return to Campus A'},{...common,optionExternalId,fareExternalId:'student-b',time:'19:45',description:'Return to Campus B'}]),
 pool_calendar:[{...common,poolExternalId:'shared',date,capacity:'20'},{...common,poolExternalId:'student-stock',date,capacity:'10'}],
 option_calendar:options.map(optionExternalId=>({...common,optionExternalId,slotExternalId:'morning',date})),
 fare_calendar:options.flatMap(optionExternalId=>[{...common,optionExternalId,fareExternalId:'adult',slotExternalId:'morning',date,price:'1200'}, {...common,optionExternalId,fareExternalId:'student',slotExternalId:'morning',date,price:'',quota:'2'}, {...common,optionExternalId,fareExternalId:'student-b',slotExternalId:'morning',date,blackout:'true'}, {...common,optionExternalId,fareExternalId:'infant',slotExternalId:'morning',date,price:'0',quota:'0'}]),
 };
}
export function fareMigrationFiles(csv,rows){return Object.entries(rows).map(([entity,data])=>{const headers=[...new Set(data.flatMap(Object.keys))];return {entity,name:'owned-'+entity+'.csv',text:csv.encodeCsv([headers,...data.map(row=>headers.map(k=>row[k]??''))])};});}
