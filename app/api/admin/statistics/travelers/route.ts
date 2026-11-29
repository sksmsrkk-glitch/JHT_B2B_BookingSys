import {api} from '@/lib/service';
import {rejectStatisticsWrite} from '@/lib/statistics-http';
export const dynamic='force-dynamic';
export function GET(r:Request){return api(r,'traveler-statistics')}
export function POST(r:Request){return rejectStatisticsWrite(r)}
