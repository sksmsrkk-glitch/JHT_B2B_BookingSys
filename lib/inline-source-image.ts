// Original rich text can contain a small embedded PNG instead of an HTTP URL.
// Accept only bounded, canonical PNG bytes; never general data URLs or SVG.
export function inlineSourcePng(value:string):Uint8Array|null{
 const prefix='data:image/png;base64,';if(!value.startsWith(prefix))return null;
 if(value.length>65536)throw Error('Embedded PNG is too large');const encoded=value.slice(prefix.length);
 if(!encoded||encoded.length%4!==0||!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded))throw Error('Invalid embedded PNG');
 const raw=atob(encoded);if(btoa(raw)!==encoded)throw Error('Noncanonical embedded PNG');const bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));
 if(bytes.length<24||![137,80,78,71,13,10,26,10].every((n,i)=>bytes[i]===n)||String.fromCharCode(...bytes.slice(12,16))!=='IHDR')throw Error('Invalid embedded PNG signature');
 const view=new DataView(bytes.buffer),w=view.getUint32(16),h=view.getUint32(20);if(!w||!h||w*h>100000000)throw Error('Invalid embedded PNG dimensions');return bytes;
}
