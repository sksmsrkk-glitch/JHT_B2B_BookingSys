import {env} from 'cloudflare:workers';
// Platform-provided stable subject IDs authorize administrators; email is contact data.
export function isPlatformAdmin(user:{userId:string}|null){return !!user&&String(env.ADMIN_USER_IDS??'').split(',').map(v=>v.trim()).filter(Boolean).includes(user.userId);}
