import {env} from 'cloudflare:workers';
import {AppError} from './booking-logic';
import type {SellingModel} from './selling-types';
import type {TransferRuleSet} from './transfer-rule-core';
import {assertVehicleProductBindings}from'./transfer-vehicle-bindings';
export async function assertTransferProductBindings(productId:string,unit:string,model?:SellingModel){
 await assertVehicleProductBindings(productId,unit,model);
 if(!env.DB)throw new AppError('Database unavailable.',503);const row=await env.DB.prepare("SELECT document FROM transfer_rule_state WHERE id='global'").first<any>();if(!row)return;const document:TransferRuleSet=JSON.parse(row.document);
 for(const b of document.bindings.filter(b=>b.productId===productId)){if(b.optionId?!model?.enabled||!model.packages.some(p=>p.options.some(o=>o.id===b.optionId&&o.pricingMode==='UNIT')):!!model?.enabled||unit!=='VEHICLE')throw new AppError('Unlink the transfer rule before removing or changing this option.',409);}
}
