import {api} from '@/lib/service';
export const dynamic='force-dynamic';
export function POST(request:Request){return api(request,'agent-voucher-generate')}
