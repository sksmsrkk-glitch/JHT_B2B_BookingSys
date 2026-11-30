import {api} from '@/lib/service';
export const dynamic='force-dynamic';
export const GET=(request:Request)=>api(request,'product-templates');
export const POST=(request:Request)=>api(request,'product-templates');
