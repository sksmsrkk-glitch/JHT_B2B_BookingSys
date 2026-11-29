import {api} from '@/lib/service';
export const dynamic='force-dynamic';
export function POST(r:Request){return api(r,'fulfillment-edit')}
