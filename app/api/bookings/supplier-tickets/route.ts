import {api} from '@/lib/service';
export const dynamic='force-dynamic';
export function GET(r:Request){return api(r,'booking-supplier-tickets')}
