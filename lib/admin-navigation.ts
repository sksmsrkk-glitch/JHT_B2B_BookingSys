import {sectionPermissions} from './permissions';
export function requestedAdminSection(search:string):string|null{const section=new URLSearchParams(search).get('section');return section&&Object.hasOwn(sectionPermissions,section)?section:null;}
export function adminSectionUrl(href:string,section:string){if(!Object.hasOwn(sectionPermissions,section))throw Error('Unknown admin section');const url=new URL(href);url.pathname='/admin';url.searchParams.set('section',section);return url.pathname+url.search+url.hash;}
