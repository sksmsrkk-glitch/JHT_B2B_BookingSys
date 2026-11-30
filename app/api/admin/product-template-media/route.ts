import {api} from '@/lib/service';
export const dynamic='force-dynamic';
export const GET=(request:Request)=>api(request,'product-template-media');
export const HEAD=(request:Request)=>api(request,'product-template-media');
