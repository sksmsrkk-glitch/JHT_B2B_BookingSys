import type {AuthorizationGuard} from './authorization-transaction';

// Every committed import and rollback advances commerce revision exactly once.
// A later fully reverted job accounts for two advances. Equality leaves no room
// for an unrelated edit, a still-applied import, or an unfinished rollback.
// Keep the original apply revision: calendar rows are still checked against it.
export function migrationRollbackHistoryGuard(applied:number,current:number):AuthorizationGuard{
 if(!Number.isSafeInteger(applied)||applied<1||!Number.isSafeInteger(current)||current<applied)return {sql:'0',args:[]};
 return {sql:"? = ? + 2*(SELECT COUNT(DISTINCT applied_revision) FROM migration_jobs WHERE status='ROLLED_BACK' AND applied_revision>? AND expected_revision+1=applied_revision AND applied_at>0 AND rolled_back_at>=applied_at)",args:[current,applied,applied]};
}
