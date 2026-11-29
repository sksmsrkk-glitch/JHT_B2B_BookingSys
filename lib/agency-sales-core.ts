import {AppError} from './booking-logic';
import type {AgencyPriceContext} from './agency-pricing-core';

export type AgencyProductSale={target:'GROUP'|'AGENCY'|'PUBLIC';targetId:string;productId:string;enabled:boolean};
export const saleKey=(v:Pick<AgencyProductSale,'target'|'targetId'|'productId'>)=>JSON.stringify([v.target,v.targetId,v.productId]);
export function normalizeProductSale(v:any):AgencyProductSale{
 const valid=(id:any)=>typeof id==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(id);
 if(!v||!['GROUP','AGENCY','PUBLIC'].includes(v.target)||v.target!=='PUBLIC'&&!valid(v.targetId)||!valid(v.productId)||typeof v.enabled!=='boolean')throw new AppError('Check the product sales policy.');
 return {target:v.target,targetId:v.target==='PUBLIC'?'':v.targetId,productId:v.productId,enabled:v.enabled};
}
export function productSaleAllowed(context:AgencyPriceContext|undefined,productId:string){
 if(!context)return true;
 const policies=context.document.sales??[],group=!context.publicOnly?context.document.groups.find(g=>g.active&&g.agencyIds.includes(context.agencyId??'')):undefined;
 const find=(target:AgencyProductSale['target'],targetId:string)=>policies.find(p=>p.target===target&&p.targetId===targetId&&p.productId===productId);
 const policy=(!context.publicOnly&&context.agencyId?find('AGENCY',context.agencyId):undefined)??(group?find('GROUP',group.id):undefined)??find('PUBLIC','');
 return policy?.enabled??true;
}
export function assertProductSale(context:AgencyPriceContext|undefined,productId:string){
 if(!productSaleAllowed(context,productId))throw new AppError('This product is not available for this account.',404);
}
