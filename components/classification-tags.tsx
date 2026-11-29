'use client';
import type{CatalogTagPath}from'@/lib/catalog-organization-types';
import{useI18n}from'./i18n';
export default function ClassificationTags({tags,internal=false}:{tags?:CatalogTagPath[];internal?:boolean}){const{t}=useI18n(),visible=(tags??[]).filter(x=>internal||x.public);return visible.length?<ul className="classification-tags">{visible.map((x,i)=><li key={x.packageId+':'+x.tagId+':'+i}><span>{x.groupName}</span> {x.path.map(n=>n.name).join(' / ')}{internal&&!x.public&&<small> · {t('내부용')}</small>}</li>)}</ul>:null}
