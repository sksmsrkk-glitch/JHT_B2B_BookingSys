import type {AgreementLocale} from './agreement-types';
const names:Record<AgreementLocale,string>={ko:'약관 관리',en:'Agreements','zh-CN':'协议管理',ja:'規約管理',id:'Persetujuan',es:'Acuerdos'};
export const agreementNavTitle=(locale:AgreementLocale)=>names[locale]??names.en;
