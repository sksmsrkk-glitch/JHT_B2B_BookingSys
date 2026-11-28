import{downloadFinancialFile}from'@/lib/financial-files';
export const dynamic='force-dynamic';
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}){return downloadFinancialFile(request,(await params).id)}
