import {api} from '@/lib/service';
export const dynamic='force-dynamic';
export const GET=(request:Request)=>api(request,'coupons-admin');
export const POST=(request:Request)=>api(request,'coupons-admin');
