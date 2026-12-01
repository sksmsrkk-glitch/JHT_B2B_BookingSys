'use client';
import {useI18n} from './i18n';
import {cancellationOperationProblem,cancellationOperationText} from '@/lib/cancellation-operation-messages';
import {operationErrorText} from '@/lib/operations-locale';
import {useWorkflowMutation} from './use-workflow-mutation';
export default function WorkflowMutationFeedback({mutation,allowed,onResult,onRefresh}:{mutation:ReturnType<typeof useWorkflowMutation>;allowed:boolean;onResult:(data:any)=>void;onRefresh:()=>void}){const {locale}=useI18n(),T=(key:Parameters<typeof cancellationOperationText>[1])=>cancellationOperationText(locale,key);return <>{mutation.error&&<p className="alert error" role="alert">{cancellationOperationProblem(locale,mutation.error)??operationErrorText(locale,mutation.error)}</p>}{mutation.uncertain&&<div className="portal-card" data-workflow-pending="true"><p role="status">{T('unknown')}</p><button type="button" className="button secondary" disabled={mutation.busy||!allowed} onClick={()=>void mutation.retry(onResult)}>{T('retry')}</button><button type="button" className="button secondary" disabled={mutation.busy} onClick={onRefresh}>{T('readCurrent')}</button></div>}</>;}
