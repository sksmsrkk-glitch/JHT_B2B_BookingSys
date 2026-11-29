import {api} from '@/lib/service';
import {rejectStatisticsWrite} from '@/lib/statistics-http';
export const dynamic='force-dynamic';
export function GET(request:Request){return api(request,'financial-statistics')}
export function POST(request:Request){return rejectStatisticsWrite(request)}
