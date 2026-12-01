import {voucherTemplateApi} from '@/lib/voucher-template-api';
export const dynamic='force-dynamic';
export function GET(request:Request){return voucherTemplateApi(request,true);}
export function POST(request:Request){return voucherTemplateApi(request,true);}
