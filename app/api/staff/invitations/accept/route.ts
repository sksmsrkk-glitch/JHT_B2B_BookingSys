import {staffApi} from '@/lib/staff-management';
export const dynamic='force-dynamic';
export function POST(request:Request){return staffApi(request,true)}
