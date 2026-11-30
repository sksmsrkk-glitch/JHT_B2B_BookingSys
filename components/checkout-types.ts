import type {Product} from '@/lib/catalog';
export type CheckoutProps={product:Product;email:string;subject?:string;onClose:()=>void;onSuccess:(b:any)=>void;onAdd?:(line:{snapshot:any;bookingAnswers?:any})=>Promise<void>|void;initial?:{snapshot:any;bookingAnswers?:any};cartOnly?:boolean;productLoading?:boolean;productError?:string;onProductRetry?:()=>void};
