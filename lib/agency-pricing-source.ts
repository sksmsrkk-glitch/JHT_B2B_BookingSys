import {env} from 'cloudflare:workers';
import {AppError} from './booking-logic';
import {defaultAgencyPrices,type AgencyPriceContext,type AgencyPriceDocument} from './agency-pricing-core';
export async function agencyPriceSource(agencyId:string|null,publicOnly=false):Promise<AgencyPriceContext>{
 if(!env.DB)throw new AppError('데이터베이스 연결이 필요합니다.',503);
 const [state,current,rates]=await env.DB.batch<any>([env.DB.prepare("SELECT document FROM agency_pricing_state WHERE id='global'"),env.DB.prepare("SELECT COALESCE((SELECT revision FROM commerce_state WHERE id='global'),0) AS revision"),env.DB.prepare('SELECT document FROM exchange_rates')]);
 const document:AgencyPriceDocument=state.results[0]?JSON.parse(state.results[0].document):defaultAgencyPrices();
 return {document,agencyId:publicOnly?null:agencyId,publicOnly,revision:Number(current.results[0].revision),rates:rates.results.map(r=>JSON.parse(r.document)),bookingDate:new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(Date.now())};
}
