import {richImages,replaceRichImages} from './rich-text';
// Original locale layouts can differ. Retain them privately instead of forcing
// their text into the display language's unrelated HTML node positions.
type Archive={format:'BOOKINGMETA_CONTENT_V1';fields:Record<string,Record<string,string>>};
export function sourceContentArchive(raw:string):Archive{
 if(typeof raw!=='string'||raw.length>500000)throw Error('Source content archive exceeds the supported size.');
 const value=JSON.parse(raw);if(!value||value.format!=='BOOKINGMETA_CONTENT_V1'||Object.keys(value).some(k=>!['format','fields'].includes(k))||!value.fields||Array.isArray(value.fields)||typeof value.fields!=='object'||Object.keys(value.fields).length>24)throw Error('Invalid source content archive.');
 for(const [field,locales]of Object.entries(value.fields) as [string,any][]){if(!/^[a-zA-Z][a-zA-Z0-9]{0,79}$/.test(field)||!locales||typeof locales!=='object'||Array.isArray(locales)||Object.keys(locales).length>20)throw Error('Invalid source content field.');for(const [locale,text]of Object.entries(locales))if(!/^[a-zA-Z][a-zA-Z0-9_-]{0,29}$/.test(locale)||typeof text!=='string'||text.length>100000)throw Error('Invalid original locale content.');}
 return value;
}
export function sourceContentImages(source?:Record<string,string>){return source?.sourceContentJson?[...new Set(Object.values(sourceContentArchive(source.sourceContentJson).fields).flatMap(locales=>Object.values(locales).flatMap(richImages)))]:[];}
export function linkSourceContentImages(source:Record<string,string>,mapping:Record<string,string>){
 if(!source.sourceContentJson)return source;const archive=sourceContentArchive(source.sourceContentJson);
 for(const locales of Object.values(archive.fields))for(const locale of Object.keys(locales))locales[locale]=replaceRichImages(locales[locale],mapping);
 return {...source,sourceContentJson:JSON.stringify(archive)};
}
