export function moveContentItem<T extends {id:string}>(items:readonly T[],sourceId:string,targetId:string):T[]|null {
 const ids=items.map(item=>item.id),from=ids.indexOf(sourceId),to=ids.indexOf(targetId);
 if(new Set(ids).size!==ids.length||from<0||to<0||from===to)return null;
 const next=[...items],item=next.splice(from,1)[0];next.splice(to,0,item);return next;
}

const messages={
 help:['끌어서 순서를 바꾸거나 이동 버튼을 사용하세요. 상품을 저장하면 변경한 순서가 반영됩니다.','Drag a handle or use the move buttons. Save the product to apply the new order.','拖动手柄或使用移动按钮调整顺序。保存商品后生效。','ハンドルをドラッグするか移動ボタンを使ってください。商品の保存後に新しい順序が反映されます。','Seret pegangan atau gunakan tombol pindah. Simpan produk untuk menerapkan urutan baru.','Arrastra el control o usa los botones para cambiar el orden. Guarda el producto para aplicar los cambios.'],
 drag:['{name} 순서 이동','Reorder {name}','调整{name}的顺序','{name}の順序を変更','Ubah urutan {name}','Cambiar el orden de {name}'],
 up:['{name} 위로 이동','Move {name} up','上移{name}','{name}を上へ移動','Pindahkan {name} ke atas','Mover {name} hacia arriba'],
 down:['{name} 아래로 이동','Move {name} down','下移{name}','{name}を下へ移動','Pindahkan {name} ke bawah','Mover {name} hacia abajo'],
 position:['{position}/{total}','{position} of {total}','第{position}项，共{total}项','{total}件中{position}番目','{position} dari {total}','{position} de {total}'],
 moved:['{name}: {position}/{total} 위치로 이동했습니다.','{name} moved to position {position} of {total}.','{name}已移至第{position}项，共{total}项。','{name}を{total}件中{position}番目に移動しました。','{name} dipindahkan ke posisi {position} dari {total}.','{name} se ha movido a la posición {position} de {total}.']
} as const;
export function contentOrderText(locale:string,key:keyof typeof messages,values:Record<string,string|number>={}) {
 const index=['ko','en','zh-CN','ja','id','es'].indexOf(locale),text=messages[key][index<0?1:index];
 return text.replace(/\{(name|position|total)\}/g,(_,k)=>String(values[k]??''));
}
