// Called immediately before the provider boundary, after potentially slow object reads.
// The caller executes this statement with its current authorization guard.
export function mailSendFence(database:D1Database,input:{table:'booking_emails'|'voucher_deliveries';id:string;lease:string;now:number;sourceSql:string;sourceArgs:any[]}){
 const {table,id,lease,now,sourceSql,sourceArgs}=input;
 if(!['booking_emails','voucher_deliveries'].includes(table))throw Error('Invalid mail lease table');
 return database.prepare(`UPDATE ${table} SET lease_until=?,updated_at=?${table==='voucher_deliveries'?',revision=revision+1':''} WHERE id=? AND status='SENDING' AND lease_token=? AND lease_until>? AND (${sourceSql})`).bind(now+120000,now,id,lease,now,...sourceArgs);
}

// A provider status response belongs to the exact state observed before the lookup.
// It cannot release a replacement sender's lease or overwrite a terminal result.
export function mailReconcileFence(row:{status:string;lease_token:string;lease_until:number;updated_at:number},now:number){
 return {sql:"status=? AND lease_token=? AND lease_until=? AND updated_at=? AND (status<>'SENDING' OR lease_until<=?)",args:[row.status,row.lease_token,row.lease_until,row.updated_at,now]};
}

export const voucherDeliveryIdleSql="NOT EXISTS(SELECT 1 FROM voucher_deliveries active WHERE active.kind=? AND active.voucher_id=? AND active.id<>? AND active.status IN ('PENDING','SENDING','UNKNOWN'))";
