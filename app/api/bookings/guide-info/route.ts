import {voucherGuideInfo} from '@/lib/voucher-guide-info';
export const dynamic='force-dynamic';
export function GET(request:Request){return voucherGuideInfo(request);}
