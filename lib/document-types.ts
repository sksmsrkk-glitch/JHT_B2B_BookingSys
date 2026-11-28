export type Issuer={name:string;englishName:string;address:string;phone:string;email:string;businessNumber:string;paymentInstructions:string};
export const defaultIssuer:Issuer={name:'정호여행사',englishName:'JUNG HO TRAVEL SERVICE CO., LTD',address:'11F, INUI BUILDING, 112-7, CHANG GYEONG GUNG RO, JONGNO-GU, SEOUL, KOREA',phone:'+82 (2) 3676-5004',email:'ceo@junghotravel.com',businessNumber:'',paymentInstructions:''};
export const documentStatusLabels:Record<string,string>={MISSING:'발급 전',PENDING:'발급 대기',GENERATING:'PDF 생성 중',READY:'발급 완료',FAILED:'발급 실패',VOID:'사용 중지'};
export const emailStatusLabels:Record<string,string>={PENDING:'발송 대기',SENDING:'발송 중',SENT:'발송 완료',FAILED:'발송 실패',UNKNOWN:'발송 결과 확인 필요',VOID:'발송 중지'};

export const documentNumber=(reference:string,kind:string,edition=1)=>reference+(kind==='invoice'?'-INV-':'-CF-')+String(edition).padStart(2,'0');
