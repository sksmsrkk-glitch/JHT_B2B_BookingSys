import type {ProductCard} from './catalog-public';
import type {Locale} from './i18n-data';
import {catalogSearchText} from './catalog-search-messages';
import {productGroups,productTypes,type ProductGroup,type ProductType} from './product-discovery';
export const unclassifiedFacet='UNCLASSIFIED';
export const catalogPageSize=10;
export type CatalogSearch={q:string;countries:string[];cities:string[];regions:string[];categories:string[];groups:ProductGroup[];types:ProductType[];tags:string[];page:number};
export const emptyCatalogSearch=():CatalogSearch=>({q:'',countries:[],cities:[],regions:[],categories:[],groups:[],types:[],tags:[],page:1});
const queryKeys={countries:'country',cities:'city',regions:'region',categories:'category',groups:'group',types:'type',tags:'tag'} as const;
const fold=(v:string)=>v.normalize('NFKC').toLocaleLowerCase('und').replace(/\s+/gu,' ').trim();
export function readCatalogSearch(params:URLSearchParams):CatalogSearch{
 const state=emptyCatalogSearch();state.q=(params.get('q')??'').slice(0,200);
 for(const [key,param]of Object.entries(queryKeys)){
  const values=[...new Set(params.getAll(param).filter(v=>v.length>0&&v.length<=1600).slice(0,50))];
  (state as any)[key]=key==='groups'?values.filter(v=>(productGroups as readonly string[]).includes(v)):key==='types'?values.filter(v=>Object.hasOwn(productTypes,v)):values;
 }
 const page=params.get('page');state.page=page&&/^[1-9]\d{0,5}$/.test(page)?Number(page):1;return state;
}
export function writeCatalogSearch(params:URLSearchParams,state:CatalogSearch){
 const out=new URLSearchParams(params);for(const key of ['q','page',...Object.values(queryKeys)])out.delete(key);
 if(state.q)out.set('q',state.q);for(const [key,param]of Object.entries(queryKeys))for(const value of [...new Set((state as any)[key] as string[])].sort())out.append(param,value);
 if(state.page>1)out.set('page',String(state.page));return out;
}
const facetKey=(p:ProductCard,key:'country'|'region'|'category')=>p.facets[key].key||unclassifiedFacet;
export function matchesCatalogSearch(p:ProductCard,s:CatalogSearch,locale:Locale,ignore:''|'destination'|'region'|'category'|'type'|'tags'=''){
 if(ignore!=='destination'&&(s.countries.length||s.cities.length)&&!s.countries.includes(facetKey(p,'country'))&&!s.cities.includes(p.facets.city.key))return false;
 if(ignore!=='region'&&s.regions.length&&!s.regions.includes(facetKey(p,'region')))return false;
 if(ignore!=='category'&&s.categories.length&&!s.categories.includes(facetKey(p,'category')))return false;
 const kind=p.productType??null;
 if(ignore!=='type'&&(s.groups.length||s.types.length)&&!(kind&&(s.types.includes(kind)||s.groups.includes(productTypes[kind]))))return false;
 if(ignore!=='tags'&&s.tags.length){
  const paths=p.classification??[],selectedGroups=new Map<string,string[]>();
  for(const key of s.tags){const parts=key.split(':');if(parts.length!==2||parts.some(v=>!/^[A-Za-z0-9_-]{1,80}$/.test(v)))return false;const [group,id]=parts,ids=selectedGroups.get(group)??[];ids.push(id);selectedGroups.set(group,ids);}
  if([...selectedGroups].some(([group,ids])=>!paths.some(path=>path.groupId===group&&path.path.some(n=>ids.includes(n.id)))))return false;
 }
 const haystack=fold([p.id,p.title,p.subtitle,p.region,p.category,p.searchText,kind?catalogSearchText(locale,kind):'',kind?catalogSearchText(locale,productTypes[kind]):''].join(' '));
 return fold(s.q).split(' ').filter(Boolean).every(token=>haystack.includes(token));
}
export function searchCatalog(products:ProductCard[],filters:CatalogSearch,locale:Locale){
 const matched=products.filter(p=>matchesCatalogSearch(p,filters,locale)),pages=Math.max(1,Math.ceil(matched.length/catalogPageSize)),page=Math.max(1,Math.min(filters.page,pages));
 return {total:matched.length,pages,page,items:matched.slice((page-1)*catalogPageSize,page*catalogPageSize),from:matched.length?(page-1)*catalogPageSize+1:0,to:Math.min(page*catalogPageSize,matched.length)};
}
export type CatalogChoice={key:string;label:string;count:number;translationPriority?:number};
export type CatalogCountry=CatalogChoice&{cities:CatalogChoice[]};
export function catalogSearchChoices(products:ProductCard[],s:CatalogSearch,locale:Locale){
 const sort=(a:CatalogChoice,b:CatalogChoice)=>a.label.localeCompare(b.label,locale)||a.key.localeCompare(b.key),label=(value:string)=>value||catalogSearchText(locale,'unclassified'),countries=new Map<string,CatalogCountry>(),regions=new Map<string,CatalogChoice>(),categories=new Map<string,CatalogChoice>(),tags=new Map<string,CatalogChoice&{groupId:string;groupName:string;depth:number}>(),groups=new Map<ProductGroup,number>(productGroups.map(g=>[g,0])),types=new Map<ProductType,number>((Object.keys(productTypes) as ProductType[]).map(t=>[t,0]));
 const promote=(choice:CatalogChoice,name:string,p:ProductCard)=>{const score=p.translationState==='REVIEWED'?1:0,next=label(name),oldScore=choice.translationPriority??-1;if(score>oldScore||score===oldScore&&next.localeCompare(choice.label,locale)<0){choice.label=next;choice.translationPriority=score;}};
 const tagGroupNames=new Map<string,CatalogChoice>();
 const add=(map:Map<string,CatalogChoice>,key:string,name:string,matched:boolean,p:ProductCard)=>{let choice=map.get(key);if(!choice){choice={key,label:label(name),count:0};map.set(key,choice);}promote(choice,name,p);if(matched)choice.count++;};
 for(const p of products){
  const destination=matchesCatalogSearch(p,s,locale,'destination'),countryKey=facetKey(p,'country');let country=countries.get(countryKey);if(!country){country={key:countryKey,label:label(p.facets.country.label),count:0,cities:[]};countries.set(countryKey,country);}promote(country,p.facets.country.label,p);if(destination)country.count++;
  if(p.facets.city.key){let city=country.cities.find(c=>c.key===p.facets.city.key);if(!city){city={key:p.facets.city.key,label:p.facets.city.label,count:0};country.cities.push(city);}promote(city,p.facets.city.label,p);if(destination)city.count++;}
  add(regions,facetKey(p,'region'),p.facets.region.label,matchesCatalogSearch(p,s,locale,'region'),p);
  add(categories,facetKey(p,'category'),p.facets.category.label,matchesCatalogSearch(p,s,locale,'category'),p);
  const seen=new Set<string>();for(const path of p.classification??[])for(let depth=0;depth<path.path.length;depth++){const n=path.path[depth],key=path.groupId+':'+n.id;if(seen.has(key))continue;seen.add(key);add(tagGroupNames,path.groupId,path.groupName,false,p);let tag=tags.get(key);if(!tag){tag={key,label:path.path.slice(0,depth+1).map(n=>n.name).join(' / '),count:0,groupId:path.groupId,groupName:path.groupName,depth};tags.set(key,tag);}promote(tag,path.path.slice(0,depth+1).map(n=>n.name).join(' / '),p);if(matchesCatalogSearch(p,s,locale,'tags'))tag.count++;}
  if(p.productType&&matchesCatalogSearch(p,s,locale,'type')){const type=p.productType,group=productTypes[type];types.set(type,types.get(type)!+1);groups.set(group,groups.get(group)!+1);}
 }
 return {countries:[...countries.values()].map(c=>({...c,cities:c.cities.sort(sort)})).sort(sort),regions:[...regions.values()].sort(sort),categories:[...categories.values()].sort(sort),tags:[...tags.values()].map(tag=>({...tag,groupName:tagGroupNames.get(tag.groupId)?.label??tag.groupName})).sort((a,b)=>a.groupName.localeCompare(b.groupName,locale)||sort(a,b)),groups,types};
}
export function toggleCatalogChoice(state:CatalogSearch,key:'countries'|'cities'|'regions'|'categories'|'groups'|'types'|'tags',value:string,parent=''):CatalogSearch{
 const next={...state,page:1,[key]:(state[key] as string[]).includes(value)?(state[key] as string[]).filter(v=>v!==value):[...state[key],value]} as CatalogSearch;
 if(key==='cities'&&next.cities.includes(value)&&parent)next.countries=next.countries.filter(v=>v!==parent);
 if(key==='countries'&&next.countries.includes(value))next.cities=next.cities.filter(v=>!v.startsWith(value===unclassifiedFacet?'city:/':'city:'+value.slice('country:'.length)+'/'));
 if(key==='types'&&next.types.includes(value as ProductType))next.groups=next.groups.filter(g=>g!==productTypes[value as ProductType]);
 if(key==='groups'&&next.groups.includes(value as ProductGroup))next.types=next.types.filter(t=>productTypes[t]!==value);
 return next;
}
