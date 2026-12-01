import {voucherFinanceApi} from '@/lib/voucher-finance-api';
export const dynamic='force-dynamic';
export function GET(request:Request){return voucherFinanceApi(request);}
export function POST(request:Request){return voucherFinanceApi(request);}
