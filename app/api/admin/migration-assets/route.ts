import {migrationAssetsApi} from '@/lib/migration-assets';
export const dynamic='force-dynamic';
export function POST(request:Request){return migrationAssetsApi(request)}
