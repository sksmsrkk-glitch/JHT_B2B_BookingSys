import {readMedia} from '@/lib/media';
export const dynamic='force-dynamic';
export const GET=async(request:Request,{params}:{params:Promise<{id:string}>})=>readMedia(request,(await params).id);
