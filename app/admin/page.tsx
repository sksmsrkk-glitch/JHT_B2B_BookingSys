import PartnerDesk from '../partner-desk';
import {requireChatGPTUser} from '../chatgpt-auth';
import {staffAccess,canUseAdmin} from '@/lib/staff-access';
export const dynamic='force-dynamic';
export default async function Page(){const user=await requireChatGPTUser('/admin');if(!canUseAdmin(await staffAccess(user)))return <main className="access-denied"><h1>관리자 권한이 필요합니다</h1><p>이 계정은 파트너 예약 화면을 이용할 수 있습니다.</p><a href="/">상품 화면으로 돌아가기</a></main>;return <PartnerDesk view="admin"/>}
