import {AppError} from './booking-logic';
export type AuthorizationGuard={sql:string;args:any[]};
// The assertion and all business writes share one D1 transaction. A revoked role
// aborts the transaction; a successful assertion leaves no persistent marker.
export async function authorizedBatch<T=unknown>(database:D1Database,statements:D1PreparedStatement[],guard?:AuthorizationGuard):Promise<D1Result<T>[]>{
 if(!guard||guard.sql==='1=1')return database.batch<T>(statements);
 const id=crypto.randomUUID();
 try{
  const result=await database.batch<T>([
   database.prepare('INSERT INTO mutation_guards(id,valid) SELECT ?,CASE WHEN '+guard.sql+' THEN 1 ELSE 0 END').bind(id,...guard.args),
   ...statements,
   database.prepare('DELETE FROM mutation_guards WHERE id=?').bind(id)
  ]);
  return result.slice(1,-1);
 }catch(e){if(String(e).includes('mutation_guard_valid'))throw new AppError('저장 중 직원 역할 또는 이용 상태가 변경되었습니다. 새로고침해 주세요.',409);throw e;}
}
export async function authorizedRun(database:D1Database,statement:D1PreparedStatement,guard?:AuthorizationGuard){return (await authorizedBatch(database,[statement],guard))[0];}
