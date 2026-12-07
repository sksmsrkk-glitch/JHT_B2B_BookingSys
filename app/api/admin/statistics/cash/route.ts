import {api} from '@/lib/service';
import {rejectStatisticsWrite} from '@/lib/statistics-http';
export const dynamic='force-dynamic';
export function GET(request:Request){return api(request,'cash-movements')}
export function POST(request:Request){return rejectStatisticsWrite(request)}
