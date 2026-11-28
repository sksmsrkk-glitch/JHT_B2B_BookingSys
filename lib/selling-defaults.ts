import type {Product} from './catalog';
import type {SaleOption,SellingModel,StockPool} from './selling-types';
export const newId=(prefix:string)=>prefix+'_'+crypto.randomUUID().replaceAll('-','').slice(0,16);
export function newPool():StockPool{return {id:newId('pool'),name:'공유 정원',scope:'TIME',unit:'PERSON',unitLabel:'명',countInfants:true,slots:[{id:newId('slot'),name:'오전',start:'09:00',end:'12:00',enabled:true},{id:newId('slot'),name:'오후',start:'14:00',end:'17:00',enabled:true}]};}
export function newOption(pool:StockPool,price=0):SaleOption{return {id:newId('opt'),name:'기본 옵션',description:'',enabled:true,poolId:pool.id,slotIds:pool.slots.map(s=>s.id),pricingMode:'PAX',adultPrice:price,childAllowed:true,childPrice:price,infantAllowed:false,infantPrice:null,unitPrice:price,unitsPerBooking:1,minAdults:1,minPax:1,maxPax:20,childMinAge:2,childMaxAge:11,language:'한국어',pickup:''};}
export function newModel(p:Product):SellingModel{const pool=newPool();return {enabled:false,pools:[pool],packages:[{id:newId('pkg'),name:'기본 패키지',description:'',enabled:true,options:[{...newOption(pool,p.price??0),maxPax:p.maxPeople}]}]};}
