import {api} from '@/lib/service';
export const dynamic='force-dynamic';
export const GET=(request:Request)=>api(request,'affiliates-admin');
export const POST=(request:Request)=>api(request,'affiliates-admin');
