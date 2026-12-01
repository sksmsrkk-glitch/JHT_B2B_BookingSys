import {api} from '@/lib/service';
export const dynamic='force-dynamic';
export const GET=(request:Request)=>api(request,'reference-numbers');
export const POST=(request:Request)=>api(request,'reference-numbers');
