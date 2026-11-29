const labels:Record<string,[string,string,string]>={
 'en-ko':['쿠폰 / Coupon','쿠폰 적용 전 / Before coupon','쿠폰 할인 / Coupon discount'],
 'en-zh':['优惠券 / Coupon','使用优惠券前 / Before coupon','优惠券折扣 / Coupon discount'],
 en:['Coupon','Before coupon','Coupon discount'],ko:['쿠폰','쿠폰 적용 전','쿠폰 할인'],
 'zh-CN':['优惠券','使用优惠券前','优惠券折扣'],'zh-TW':['優惠券','使用優惠券前','優惠券折扣'],
 ja:['クーポン','クーポン適用前','クーポン割引'],id:['Kupon','Sebelum kupon','Diskon kupon'],es:['Cupón','Antes del cupón','Descuento del cupón'],
 th:['คูปอง','ก่อนใช้คูปอง','ส่วนลดคูปอง'],vi:['Phiếu giảm giá','Trước phiếu giảm giá','Giảm giá từ phiếu'],
 it:['Buono','Prima del buono','Sconto del buono'],fr:['Coupon','Avant le coupon','Remise du coupon'],pt:['Cupom','Antes do cupom','Desconto do cupom'],ms:['Kupon','Sebelum kupon','Diskaun kupon']
};
export function couponDocumentFields(snapshot:any,locale='en-ko'):[string,string][]{
 const c=snapshot?.coupon;if(!c)return [];
 if(!Number.isSafeInteger(c.discountKrw)||c.discountKrw<0||!Number.isSafeInteger(c.beforeKrw)||c.beforeKrw<c.discountKrw||Number.isSafeInteger(snapshot.total)&&c.beforeKrw-c.discountKrw!==snapshot.total)throw Error('Invalid coupon document amount.');
 if(c.discountKrw===0)return [];
 const copy=labels[locale]??labels.en,name=locale==='en-ko'||locale==='en-zh'?[...new Set([c.names?.en??c.name,c.names?.[locale==='en-ko'?'ko':'zh-CN']??c.name])].join(' / '):c.names?.[locale]??c.names?.en??c.name;
 const cash=(v:number)=>'KRW '+new Intl.NumberFormat('en-US',{maximumFractionDigits:0}).format(v);
 return [[copy[0],name+' · '+c.code],[copy[1],cash(c.beforeKrw)],[copy[2],'-'+cash(c.discountKrw)]];
}
