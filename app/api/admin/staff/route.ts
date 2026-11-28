import {staffApi} from '@/lib/staff-management';
export const dynamic='force-dynamic';
export function GET(request:Request){return staffApi(request)}
export function POST(request:Request){return staffApi(request)}
