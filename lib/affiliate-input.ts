import {decimalInteger} from './procurement-types';
/** No grouping separators; decimal comma is accepted for Spanish and Indonesian input. */
export function affiliateDecimalInput(value:string,digits:number,locale:string){if(typeof value!=='string')throw Error('Check the financial amount.');let text=value.trim();if(text.includes(',')){if(!['id','es'].includes(locale)||text.includes('.'))throw Error('Check the financial amount.');text=text.replace(',','.');}return decimalInteger(text,digits);}
export function affiliateDecimalText(value:string,locale:string){return ['id','es'].includes(locale)?value.replace('.',','):value;}
