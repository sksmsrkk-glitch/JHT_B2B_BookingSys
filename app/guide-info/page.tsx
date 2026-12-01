import {requireChatGPTUser} from '@/app/chatgpt-auth';
import VoucherGuideInfo from '@/components/voucher-guide-info';
export const dynamic='force-dynamic';
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){const q=await searchParams,id=typeof q.bookingId==='string'?q.bookingId:'';await requireChatGPTUser('/guide-info?bookingId='+encodeURIComponent(id));return <VoucherGuideInfo bookingId={id}/>;}
