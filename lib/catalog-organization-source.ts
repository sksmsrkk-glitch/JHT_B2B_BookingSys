import{env}from'cloudflare:workers';
import{AppError}from'./booking-logic';
import{emptyTaxonomy,publicClassification,taxonomyClassifier,type CatalogTagPath,type CatalogTaxonomy}from'./catalog-organization-types';
import type{Product}from'./catalog';
export const organizationDb=()=>{if(!env.DB)throw new AppError('데이터베이스 연결이 필요합니다.',503);return env.DB};
export async function taxonomySource(){const row=await organizationDb().prepare("SELECT document,revision FROM catalog_taxonomy WHERE id='global'").first<any>();return{document:(row?JSON.parse(row.document):emptyTaxonomy()) as CatalogTaxonomy,revision:row?.revision??0}}
export async function enrichOrganization(products:Product[],admin=false,budget?:{links:number}):Promise<Product[]>{
 if(!products.length)return[];const source=await taxonomySource(),links=(await organizationDb().prepare('SELECT product_id,package_id,tag_id FROM catalog_tag_links WHERE product_id IN(SELECT value FROM json_each(?)) ORDER BY product_id,package_id,tag_id LIMIT 100001').bind(JSON.stringify(products.map(p=>p.id))).all<any>()).results;if(links.length>100000)throw new AppError('분류 연결 조회 한도를 초과했습니다.',413);
 return enrichOrganizationRows(products,source.document,links,admin,budget);
}
export function enrichOrganizationRows(products:Product[],taxonomy:CatalogTaxonomy,links:{product_id:string;package_id:string;tag_id:string}[],admin=false,budget?:{links:number}):Product[]{
 if(links.length>100000)throw new AppError('분류 연결 조회 한도를 초과했습니다.',413);
 if(budget){budget.links+=links.length;if(budget.links>100000)throw new AppError('분류 연결 조회 한도를 초과했습니다.',413);}
 const classify=taxonomyClassifier(taxonomy),byProduct=new Map<string,{tagId:string;packageId:string}[]>();for(const l of links){const rows=byProduct.get(l.product_id)??[];rows.push({tagId:l.tag_id,packageId:l.package_id});byProduct.set(l.product_id,rows)}return products.map(p=>{const tagged={...p,sortOrder:p.sortOrder??0,classification:classify(byProduct.get(p.id)??[])};return admin?tagged:{...tagged,classification:publicClassification(tagged)}})
}
export async function assertLinkedPackages(productId:string,ids:string[]){const found=await organizationDb().prepare("SELECT package_id FROM catalog_tag_links WHERE product_id=? AND package_id<>'' AND package_id NOT IN(SELECT value FROM json_each(?)) LIMIT 1").bind(productId,JSON.stringify(ids)).first();if(found)throw new AppError('삭제할 패키지의 태그 연결을 먼저 해제해 주세요.',409)}
export async function bookingClassification(id:string,version:number){const row=await organizationDb().prepare('SELECT document FROM booking_classifications WHERE booking_id=? AND booking_version=?').bind(id,version).first<any>();return row?JSON.parse(row.document):{version:1,coverage:'UNRECORDED_LEGACY',tags:[]}}
