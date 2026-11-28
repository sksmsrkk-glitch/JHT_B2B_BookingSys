import {api} from '@/lib/service';
export const dynamic='force-dynamic';
export function GET(r:Request){return api(r,'change-queue')}
export function POST(r:Request){return api(r,'change-review')}
