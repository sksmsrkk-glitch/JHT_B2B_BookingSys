import {api} from '@/lib/service';
export const dynamic='force-dynamic';
export const POST=(request:Request)=>api(request,'affiliate-invitation');
