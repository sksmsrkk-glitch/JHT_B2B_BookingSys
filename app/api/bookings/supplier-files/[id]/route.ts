import {downloadSupplierOrderFile} from '@/lib/supplier-order-files';
export const dynamic='force-dynamic';
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}){return downloadSupplierOrderFile(request,(await params).id)}
