import {voucherDeliveryApi} from '@/lib/voucher-delivery-api';
export const dynamic='force-dynamic';
export function GET(request:Request){return voucherDeliveryApi(request);}
export function POST(request:Request){return voucherDeliveryApi(request);}
