import AdminAccessDenied from '@/components/admin-access-denied';
import PartnerDesk from '../partner-desk';
import {requireChatGPTUser} from '../chatgpt-auth';
import {staffAccess,canUseAdmin} from '@/lib/staff-access';
export const dynamic='force-dynamic';
export default async function Page(){const user=await requireChatGPTUser('/admin');if(!canUseAdmin(await staffAccess(user)))return <AdminAccessDenied/>;return <PartnerDesk view="admin"/>}
