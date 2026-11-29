import {api} from '@/lib/service';
export const dynamic='force-dynamic';
export const GET=(request:Request)=>api(request,'affiliate-finance');
export const POST=(request:Request)=>api(request,'affiliate-finance');
