import {env} from 'cloudflare:workers';
import {AppError} from './booking-logic';
import {emptyServiceAreas,type ServiceAreaSet} from './service-area-core';
export function serviceAreaDatabase(){if(!env.DB)throw new AppError('Database unavailable.',503);return env.DB;}
/** One statement gives the geometry and the exact commercial revision used by quotation CAS. */
export async function serviceAreaSource(){
 const row=await serviceAreaDatabase().prepare("SELECT COALESCE((SELECT revision FROM commerce_state WHERE id='global'),0) AS revision,COALESCE((SELECT revision FROM service_area_state WHERE id='global'),0) AS state_revision,(SELECT document FROM service_area_state WHERE id='global') AS document").first<any>();
 return {revision:Number(row.revision),stateRevision:Number(row.state_revision),document:row.document?JSON.parse(row.document) as ServiceAreaSet:emptyServiceAreas()};
}
