import {reservationDisplayFixture} from './test-reservation-display.mjs';
export async function cashFixture(){
 let current={userId:'qa-admin',email:'admin@example.test'};
 const e=await reservationDisplayFixture({'@/app/chatgpt-auth':{getChatGPTUser:async()=>current}}),{sql,load}=e;
 const insert=(table,data)=>{const row={};for(const c of sql.prepare('PRAGMA table_info('+table+')').all())if(c.notnull&&c.dflt_value===null)row[c.name]=c.type==='INTEGER'?0:'';e.insert(table,{...row,...data})};
 const start=Date.parse('2030-01-01T15:00:00Z'),end=start+86400000;
 const settlement=(id,amount,type='RECEIPT',extra={})=>insert('settlement_entries',{id,booking_id:'own',type,amount,currency:'KRW',occurred_on:'2030-01-02',occurred_at:start+1000,created_at:start+2000,payment_timezone:'Asia/Seoul',request_key:id,...extra});
 const journal=(id,amount,effect,extra={})=>insert('agent_financial_entries',{id,booking_id:'own',booking_version:1,amount,currency:'KRW',effect,category:'OTHER',source_currency:'KRW',source_minor:amount,occurred_on:'2030-01-02',occurred_at:start+1000,created_at:start+2000,payment_timezone:'Asia/Seoul',event_id:id,attachment_ids:'[]',...extra});
 insert('suppliers',{id:'supplier',name:'Cash supplier',code:'CASH',status:'ACTIVE'});
 insert('purchase_orders',{id:'po',booking_id:'own',supplier_id:'supplier',currency:'USD',status:'DRAFT'});
 const supplier=(id,amount,type='PAYMENT',extra={})=>insert('supplier_payments',{id,order_id:'po',type,category:type==='PAYMENT'?'PURCHASE_PRICE':'REFUND',amount_minor:amount,actual_krw:amount,channel:'OFFLINE',occurred_on:'2030-01-01',occurred_at:start+1000,created_at:start+2000,payment_timezone:'America/New_York',...extra});
 settlement('receipt',1000,'RECEIPT',{occurred_at:start});
 journal('linked',2000,'RECEIPT',{source_currency:'USD',source_minor:150});settlement('foreign',2000,'RECEIPT',{journal_id:'linked'});
 settlement('refund',100,'REFUND');supplier('payment',300);supplier('supplier-refund',50,'REFUND');supplier('balance',80,'PAYMENT',{channel:'ACCOUNT_BALANCE'});
 journal('cash-in',70,'CASH_IN');journal('cash-out',20,'CASH_OUT');journal('accrual',100000,'OPERATING_INCOME');journal('charge',100000,'CHARGE_DEBIT');
 settlement('void',999,'RECEIPT',{voided_at:start+3000});settlement('unknown',400,'RECEIPT',{occurred_at:0});settlement('undated',500,'RECEIPT',{occurred_at:0,created_at:0});
 settlement('before',7,'RECEIPT',{occurred_at:start-1,created_at:start-1});settlement('after',8,'RECEIPT',{occurred_at:end,created_at:end});
 sql.exec("UPDATE bookings SET status='CANCELLED',product_title='=Cash product' WHERE id='own'");
 const permissions=load('lib/permissions.ts').expandedPermissions(['statistics.financial.read']);
 insert('staff_roles',{id:'cash-role',name:'Cash reader',permissions:JSON.stringify(permissions),status:'ACTIVE',revision:1});
 insert('staff_accounts',{id:'cash-reader',user_id:'cash-reader',role_id:'cash-role',status:'ACTIVE',revision:1});
 const params=(extra={})=>new URLSearchParams({from:'2030-01-02',to:'2030-01-02',locale:'en',...extra});
 const api=async(extra={},subject='qa-admin')=>load('app/api/admin/statistics/cash/route.ts').GET(new Request('http://localhost/api/admin/statistics/cash?'+params(extra),{headers:subject===null?{}:{'X-JHT-Subject':subject}}));
 return {...e,insert,settlement,journal,supplier,start,end,params,api,setUser:v=>current=v};
}
