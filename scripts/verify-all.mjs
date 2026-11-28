import {spawnSync} from 'node:child_process';
const origin=process.env.TEST_ORIGIN||'http://127.0.0.1:8787';
if(!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(origin))throw Error('Integration tests may use only a local synthetic Worker.');
for(const name of ['verify-booking','verify-commerce','verify-selling','verify-reservation-status','verify-documents','verify-mail-bridge','verify-tenancy-settlements','verify-i18n','verify-migration','verify-staff','verify-authorization','verify-product-rules','verify-rich-content','verify-product-operations','verify-booking-intake','verify-intake-api','verify-public-catalog','verify-cancellations']){const result=spawnSync(process.execPath,['scripts/'+name+'.mjs'],{stdio:'inherit',env:process.env});if(result.status!==0)process.exit(result.status??1);}
