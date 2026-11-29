import fs from 'node:fs';
import path from 'node:path';
import {getPluginApi} from '@vitejs/plugin-rsc';

const styleId=/\.(?:css|scss|sass|less|styl|stylus)(?:\?|$)/;
const placeholder=code=>String(code).replace(/\/\*[\s\S]*?\*\/|\/\/[^\r\n]*/g,'').replace(/\bexport\s*\{\s*\}\s*;?/g,'').replace(/[\s;]/g,'')==='';

/** Record before Vite's CSS post hook removes stylesheet-only JS placeholders. */
export function styleOnlyChunks(bundle){
 const result=new Map();
 for(const output of Object.values(bundle))if(output.type==='chunk'&&output.moduleIds?.length&&output.moduleIds.every(id=>styleId.test(id))&&!output.exports.length&&!output.dynamicImports.length&&placeholder(output.code)){
  const css=[...output.viteMetadata?.importedCss??[]];if(css.length)result.set(output.fileName,{css,moduleIds:[...output.moduleIds]});
 }
 return result;
}

/** Only removed, proven stylesheet placeholders may be omitted from JS preload hints. */
export function reconcileBrowserAssets(manifest,bundle,removedStyles,base='/'){
 if(!manifest?.clientReferenceDeps||!manifest.serverResources)throw Error('RSC browser asset manifest unavailable. Check the pinned build plugins.');
 const origin='https://jht-build.invalid',baseURL=new URL(base,origin),prefix=baseURL.pathname.endsWith('/')?baseURL.pathname:baseURL.pathname+'/',files=new Set(Object.keys(bundle)),removed=new Set();let checkedEdges=0,checkedHints=0;
 const fileOf=href=>{if(typeof href!=='string')throw Error('RSC browser asset URL must be a static string.');const url=new URL(href,baseURL);if(url.origin!==baseURL.origin||!url.pathname.startsWith(prefix))throw Error('Unexpected browser asset base: '+href);return decodeURIComponent(url.pathname.slice(prefix.length));};
 const hrefOf=file=>new URL(file,baseURL).href.replace(baseURL.origin,baseURL.origin===origin?'':baseURL.origin);
 for(const output of Object.values(bundle))if(output.type==='chunk')for(const dependency of [...output.imports,...output.dynamicImports]){checkedEdges++;if(bundle[dependency]?.type!=='chunk')throw Error('Missing executable browser dependency: '+output.fileName+' -> '+dependency);}
 const next={...manifest,clientReferenceDeps:{},serverResources:{}};
 const reconcile=deps=>{if(!Array.isArray(deps.js)||!Array.isArray(deps.css))throw Error('Invalid RSC browser asset dependency list.');const css=[...deps.css],js=[];for(const href of deps.js){checkedHints++;const file=fileOf(href);if(files.has(file)){if(bundle[file].type!=='chunk')throw Error('Browser JS preload is not an executable chunk: '+href);js.push(href);continue;}const style=removedStyles.get(file);if(!style?.css.length)throw Error('Missing browser preload without a removed stylesheet placeholder: '+href);for(const stylesheet of style.css){if(bundle[stylesheet]?.type!=='asset'||!stylesheet.endsWith('.css'))throw Error('Missing extracted browser stylesheet: '+stylesheet);const value=hrefOf(stylesheet);if(!css.includes(value))css.push(value);}removed.add(file);}for(const href of css){checkedHints++;const file=fileOf(href);if(bundle[file]?.type!=='asset'||!file.endsWith('.css'))throw Error('Missing browser CSS preload: '+href);}return {...deps,js,css};};
 for(const [id,deps]of Object.entries(manifest.clientReferenceDeps))next.clientReferenceDeps[id]=reconcile(deps);
 for(const [id,deps]of Object.entries(manifest.serverResources))next.serverResources[id]=reconcile(deps);
 const bootstrap=manifest.bootstrapScriptContent?.match(/^import\(("(?:[^"\\]|\\.)*")\)$/);if(!bootstrap||bundle[fileOf(JSON.parse(bootstrap[1]))]?.type!=='chunk')throw Error('Missing executable browser bootstrap.');
 return {manifest:next,report:{checkedEdges,checkedHints,clientFiles:files.size,removedStylePreloads:[...removed].map(file=>({file,...removedStyles.get(file)}))}};
}

/** @returns {import('vite').Plugin} */
export function clientAssetIntegrity(){
 let manager,root,base,styles=new Map();
 return {name:'jht-client-asset-integrity',apply:'build',configResolved(config){manager=getPluginApi(config)?.manager;if(!manager)throw Error('JHT browser asset audit requires the configured RSC plugin.');root=config.root;base=config.base;},
  generateBundle:{order:'pre',handler(_options,bundle){if(this.environment.name==='client')styles=styleOnlyChunks(bundle);}},
  writeBundle:{order:'post',handler(_options,bundle){if(this.environment.name!=='client')return;const result=reconcileBrowserAssets(manager.buildAssetsManifest,bundle,styles,base);manager.buildAssetsManifest=result.manifest;const folder=path.join(root,'.sites-runtime');fs.mkdirSync(folder,{recursive:true});fs.writeFileSync(path.join(folder,'client-asset-build.json'),JSON.stringify(result.report,null,2));this.info('Verified '+result.report.checkedEdges+' browser import edges; removed '+result.report.removedStylePreloads.length+' extracted-CSS JS preload hints.');}}
 };
}
