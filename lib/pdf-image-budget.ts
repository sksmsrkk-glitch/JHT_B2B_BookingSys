export type PdfImageSize={sha256:string;mime:string;bytes:number;width:number;height:number};
export function checkPdfImageBudget(images:Iterable<PdfImageSize>){
 const unique=new Map<string,PdfImageSize>();for(const image of images){const prior=unique.get(image.sha256);if(prior&&(prior.mime!==image.mime||prior.bytes!==image.bytes||prior.width!==image.width||prior.height!==image.height))throw Error('PDF_IMAGE_INTEGRITY');unique.set(image.sha256,image)}
 const files=[...unique.values()];if(files.length>100||files.reduce((n,a)=>n+a.bytes,0)>4000000||files.filter(a=>a.mime==='image/png').reduce((n,a)=>n+a.width*a.height,0)>4000000||files.reduce((n,a)=>n+a.width*a.height,0)>100000000)throw Error('PDF_IMAGE_LIMIT');
}
