import {env} from 'cloudflare:workers';
import type {PortalUser} from './partners';
import {AppError} from './booking-logic';

// Immutable provenance, deliberately absent from Product and every public DTO.
// An external source pin is opaque and never grants access or assigns an OP.
export function registrationStatement(productId:string,creator:PortalUser,now:number,condition:string,args:any[],originJobId='',sourceOperator=''){
 if(!env.DB)throw new AppError('데이터베이스 연결이 필요합니다.',503);
 return env.DB.prepare('INSERT INTO product_registrations(product_id,creator_user_id,creator_name,created_at,source_operator,origin_job_id) SELECT ?,?,?,?,?,? WHERE '+condition).bind(productId,creator.userId,creator.displayName||'',now,sourceOperator,originJobId,...args);
}
