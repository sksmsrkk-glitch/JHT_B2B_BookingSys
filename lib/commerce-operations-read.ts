import {env} from 'cloudflare:workers';
import {AppError} from './booking-logic';
import {calendar,currencies} from './commerce';
import {currencyDigits as fxCurrencies} from './procurement-types';
import type {AuthorizationGuard} from './authorization-transaction';
import type {CommerceOperationSelection} from './commerce-operations-types';
import {commerceOperationsSchema,commerceOperationKey} from './commerce-operations-types';
import {operationProductChoices} from './commerce-product-choices';
const db=()=>{if(!env.DB)throw new AppError('데이터베이스 연결이 필요합니다.',503);return env.DB};
export async function withCommerceRead<T>(guard:AuthorizationGuard,read:()=>Promise<T>):Promise<T&{revision:number}>{
 const fence=()=>db().prepare("SELECT COALESCE((SELECT revision FROM commerce_state WHERE id='global'),0) AS revision WHERE "+guard.sql).bind(...guard.args).first<{revision:number}>();
 const before=await fence();if(!before)throw new AppError('이 작업을 수행할 직원 권한이 없습니다.',403);
 const value=await read(),after=await fence();if(!after)throw new AppError('이 작업을 수행할 직원 권한이 없습니다.',403);
 if(after.revision!==before.revision)throw new AppError('편집 중 다른 변경이 반영되었습니다. 새로고침해 주세요.',409);
 return {...value,revision:after.revision};
}
export async function commerceOperationsOverview(selection:CommerceOperationSelection,guard:AuthorizationGuard){
 return withCommerceRead(guard,async()=>{
  const {section,productId,from,to}=selection,needsProducts=!['audit','fx'].includes(section),products=needsProducts?await operationProductChoices():[];
  if(productId&&!products.some(p=>p.id===productId))throw new AppError('상품을 찾을 수 없습니다.',404);
  const [days,promos,rates,audit]=await Promise.all([
   productId?calendar(productId,from,to):Promise.resolve([]),
   section==='promotions'?db().prepare('SELECT document FROM promotions ORDER BY updated_at DESC LIMIT 500').all<any>():Promise.resolve({results:[]}),
   section==='fx'?db().prepare('SELECT document FROM exchange_rates ORDER BY currency').all<any>():Promise.resolve({results:[]}),
   section==='audit'?db().prepare('SELECT actor,operation,summary,created_at FROM commerce_audit ORDER BY created_at DESC LIMIT 80').all<any>():Promise.resolve({results:[]})
  ]);
  return {schema:commerceOperationsSchema,selection,selectionKey:commerceOperationKey(selection),products,currencies,fxCurrencies,calendar:days,promotions:promos.results.map(x=>JSON.parse(x.document)),rates:rates.results.map(x=>JSON.parse(x.document)),audit:audit.results};
 });
}
