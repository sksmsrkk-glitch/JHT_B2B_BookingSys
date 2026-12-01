import type {Product} from './catalog';
import type {SaleOption,SellingModel,StockPool} from './selling-types';
export const newId=(prefix:string)=>prefix+'_'+crypto.randomUUID().replaceAll('-','').slice(0,16);
type Text=(source:string)=>string;
const original:Text=source=>source;
export function newPool(t:Text=original):StockPool{return {id:newId('pool'),name:t('공유 정원'),scope:'TIME',unit:'PERSON',unitLabel:t('명'),countInfants:true,slots:[{id:newId('slot'),name:t('오전'),start:'09:00',end:'12:00',enabled:true},{id:newId('slot'),name:t('오후'),start:'14:00',end:'17:00',enabled:true}]};}
export function newOption(pool:StockPool,price=0,t:Text=original):SaleOption{return {id:newId('opt'),name:t('기본 옵션'),description:'',enabled:true,poolId:pool.id,slotIds:pool.slots.map(s=>s.id),pricingMode:'PAX',adultPrice:price,childAllowed:true,childPrice:price,infantAllowed:false,infantPrice:null,unitPrice:price,unitsPerBooking:1,minAdults:1,minPax:1,maxPax:20,childMinAge:2,childMaxAge:11,language:'한국어',pickup:''};}
export function newModel(p:Product,t:Text=original):SellingModel{const pool=newPool(t);return {enabled:false,pools:[pool],packages:[{id:newId('pkg'),name:t('기본 패키지'),description:'',enabled:true,options:[{...newOption(pool,p.price??0,t),maxPax:p.maxPeople}]}]};}
