import {siteImageReadRequest} from '@/lib/site-assets';
export const dynamic='force-dynamic';
export const GET=async(request:Request,{params}:{params:Promise<{id:string}>})=>siteImageReadRequest(request,(await params).id,true);
export const HEAD=GET;
