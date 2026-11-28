// BookingMeta classifications were observed; these posting rules are the explicit JHT contract.
export const agentEffects={CHARGE_DEBIT:'청구 증액',CHARGE_CREDIT:'청구 감액',RECEIPT:'확인된 고객 입금',REFUND:'확인된 고객 환급',OPERATING_INCOME:'기타 수익 발생',OPERATING_COST:'기타 비용 발생',CASH_IN:'기타 현금 유입 기록',CASH_OUT:'기타 현금 유출 기록'} as const;
export type AgentEffect=keyof typeof agentEffects;
export const agentCategories=[
 {id:'AMOUNT_DUE',label:'Agent 청구액',source:'Amount due from agent (Income)',effects:['CHARGE_DEBIT','RECEIPT']},
 {id:'ORDER_DISCOUNT',label:'주문 할인',source:'Main order discount to agent (store coupons, etc.) (Cost)',effects:['CHARGE_CREDIT']},
 {id:'AGENT_REFUND',label:'Agent 환급',source:'Refunds to agent (Cost)',effects:['REFUND']},
 {id:'AGENT_COMMISSION',label:'Agent 수수료',source:'Commissions to agent (Cost)',effects:['OPERATING_COST','CASH_OUT']},
 {id:'COMMISSION_RETURN',label:'Agent 수수료 반환',source:'Commissions refunded from agent (Income)',effects:['OPERATING_INCOME','CASH_IN']},
 {id:'PRICE_DIFFERENCE',label:'가격 차액 수취',source:'Price difference from agent (Income)',effects:['CHARGE_DEBIT','RECEIPT']},
 {id:'PRICE_DIFFERENCE_RETURN',label:'가격 차액 반환',source:'Price difference refunded to agent (Cost)',effects:['CHARGE_CREDIT','REFUND']},
 {id:'SHIPPING',label:'배송비 수취',source:'Shipping cost from agent (Income)',effects:['CHARGE_DEBIT','RECEIPT']},
 {id:'SHIPPING_RETURN',label:'배송비 반환',source:'Shipping cost refunded to agent (Cost)',effects:['CHARGE_CREDIT','REFUND']},
 {id:'PAYOUT',label:'Agent 기타 지급',source:'Payout to agent (Cost)',effects:['CASH_OUT']},
 {id:'PAYOUT_RETURN',label:'Agent 기타 지급 반환',source:'Payout refunded from agent (Income)',effects:['CASH_IN']},
 {id:'ALLOWANCE',label:'Agent 보상 수취',source:'Allowance from agent (Income)',effects:['OPERATING_INCOME','CASH_IN']},
 {id:'ALLOWANCE_RETURN',label:'Agent 보상 반환',source:'Allowance refunded to agent (Cost)',effects:['OPERATING_COST','CASH_OUT']},
 {id:'AFFILIATE_COMMISSION',label:'제휴자 수수료',source:'Commission to affiliator (Cost)',effects:['OPERATING_COST','CASH_OUT']},
 {id:'AFFILIATE_COMMISSION_RETURN',label:'제휴자 수수료 반환',source:'Commission refunded to affiliator (Income)',effects:['OPERATING_INCOME','CASH_IN']},
 {id:'ITEM_DISCOUNT',label:'하위 예약 할인',source:'Sub-order discounts to agent (for specific products or specifications) (Cost)',effects:['CHARGE_CREDIT']},
 {id:'OTHER',label:'기타',source:'Others',effects:Object.keys(agentEffects)}
] as const;
export const chargeEffect=(effect:string)=>effect==='CHARGE_DEBIT'?1:effect==='CHARGE_CREDIT'?-1:0;
export const operatingEffect=(effect:string)=>effect==='OPERATING_INCOME'?1:effect==='OPERATING_COST'?-1:0;
export const otherCashEffect=(effect:string)=>effect==='CASH_IN'?1:effect==='CASH_OUT'?-1:0;
export const agentEffectHelp:Record<AgentEffect,string>={CHARGE_DEBIT:'기존 예약 청구액에 추가합니다. 입금은 기록하지 않습니다.',CHARGE_CREDIT:'기존 청구액에서 차감합니다. 실제 환급은 별도 기록합니다.',RECEIPT:'외부에서 확인한 실제 입금을 기존 수납 원장에 한 번 기록합니다. 청구액은 바뀌지 않습니다.',REFUND:'외부에서 확인한 실제 환급을 수납 원장에 기록합니다. 청구 감액은 별도입니다.',OPERATING_INCOME:'청구·수납과 분리한 기타 수익입니다. 기여 이익 계산에 한 번 포함됩니다.',OPERATING_COST:'청구·수납과 분리한 기타 비용입니다. 기여 이익 계산에 한 번 포함됩니다.',CASH_IN:'고객 수납 외 현금 유입 기록입니다. 청구·순수납·수익을 자동 증가시키지 않습니다.',CASH_OUT:'고객 환급 외 현금 유출 기록입니다. 청구·순수납·비용을 자동 증가시키지 않습니다.'};
