import{api}from'@/lib/service';
export const dynamic='force-dynamic';
export function GET(request:Request){return api(request,'supplier-billing')}
export function POST(request:Request){return api(request,'supplier-billing')}
