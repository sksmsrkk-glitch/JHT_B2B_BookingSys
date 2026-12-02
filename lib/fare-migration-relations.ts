import type {ImportProduct,MigrationIssue} from './migration-plan';
import type {FareMigrationDay} from './migration-fares';
export function fareCalendarRelationIssues(plan:{products:ImportProduct[];optionDays:any[];poolDays:any[];fareDays?:FareMigrationDay[]}):MigrationIssue[]{
 const issues:MigrationIssue[]=[],poolDays=new Set(plan.poolDays.map(d=>JSON.stringify([d.productId,d.poolId,d.date]))),optionDays=new Set(plan.optionDays.map(d=>JSON.stringify([d.productId,d.optionId,d.slotId,d.date])));
 for(const d of plan.fareDays??[])if(!optionDays.has(JSON.stringify([d.productId,d.optionId,d.slotId,d.date])))issues.push({file:'fare_calendar',record:0,message:'Fare calendar has no corresponding option operating day: '+d.date});
 for(const d of plan.optionDays){const p=plan.products.find(p=>p.id===d.productId),o=p?.sellingModel?.packages.flatMap(pkg=>pkg.options).find(o=>o.id===d.optionId);for(const f of o?.fareCategories??[])if(!poolDays.has(JSON.stringify([d.productId,f.inventory?.poolId??o!.poolId,d.date])))issues.push({file:'fare_calendar',record:0,message:'Fare physical pool has no operating day: '+d.date+' / '+f.id});}
 return issues;
}
