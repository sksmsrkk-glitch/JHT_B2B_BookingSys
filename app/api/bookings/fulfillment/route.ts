import {api} from '@/lib/service';
import {rejectStatisticsWrite as rejectReadOnlyWrite} from '@/lib/statistics-http';
export const dynamic='force-dynamic';
export function GET(r:Request){return api(r,'fulfillment')}
export function POST(r:Request){return rejectReadOnlyWrite(r)}
