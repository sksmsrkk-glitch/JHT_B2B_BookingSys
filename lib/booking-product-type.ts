import {isProductType,productGroups,productTypes,type ProductGroup,type ProductType} from './product-discovery';
export const bookingProductGroups=[...productGroups,'UNCLASSIFIED'] as const;
export function isBookingProductGroup(value:unknown):value is ProductGroup|'UNCLASSIFIED'{return typeof value==='string'&&(bookingProductGroups as readonly string[]).includes(value);}
export function bookingProductType(snapshot:any):ProductType|null{return isProductType(snapshot?.product?.productType)?snapshot.product.productType:null;}
export function bookingProductGroup(snapshot:any){const type=bookingProductType(snapshot);return type?productTypes[type]:'UNCLASSIFIED';}
// Historical reservations use their immutable captured product. Never join the
// current catalog: later product reclassification must not rewrite past groups.
export function bookingProductTypeConditions(group?:string,type?:string){
 const sql:string[]=[],args:string[]=[];
 if(group){const codes=Object.keys(productTypes).filter(code=>group==='UNCLASSIFIED'||productTypes[code as keyof typeof productTypes]===group);sql.push(group==='UNCLASSIFIED'?"(json_extract(b.snapshot,'$.product.productType') IS NULL OR json_extract(b.snapshot,'$.product.productType') NOT IN(SELECT value FROM json_each(?)))":"json_extract(b.snapshot,'$.product.productType') IN(SELECT value FROM json_each(?))");args.push(JSON.stringify(codes));}
 if(type){sql.push("json_extract(b.snapshot,'$.product.productType')=?");args.push(type);}
 return {sql,args};
}
