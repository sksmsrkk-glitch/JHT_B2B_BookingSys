import {AppError} from './booking-logic';
export const currencies:Record<string,number>={KRW:0,USD:2,EUR:2,JPY:0,CNY:2,THB:2,SGD:2,TWD:2,HKD:2};
export function minor(v:unknown,currency:string){if(!(currency in currencies)||typeof v!=='number'||!Number.isFinite(v)||v<0||v>100000000)throw new AppError('통화와 금액을 확인해 주세요.');const n=v*10**currencies[currency];if(Math.abs(n-Math.round(n))>.00001)throw new AppError(currency+'의 소수 자릿수를 확인해 주세요.');return Math.round(n);}
export const major=(v:number,currency:string)=>v/10**currencies[currency];
