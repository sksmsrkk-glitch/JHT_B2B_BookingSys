import type {Locale} from './i18n-data';
const rows={
 title:['상품 담당 OP','Product operator','产品负责人','商品担当 OP','Operator produk','Responsable del producto'],
 hint:['예약 담당 OP와 별도입니다. 요금·재고·기존 예약은 바뀌지 않습니다.','Separate from the booking operator. Rates, stock and existing bookings stay unchanged.','与预订负责人分开管理，不改变价格、库存或已有预订。','予約担当者とは別の設定です。料金・在庫・既存予約は変わりません。','Terpisah dari operator pemesanan. Tarif, stok, dan pemesanan yang ada tetap sama.','Se gestiona por separado del responsable de reservas. Se conservan tarifas, inventario y reservas existentes.'],
 unassigned:['미지정','Unassigned','未分配','未指定','Belum ditetapkan','Sin asignar'],inactive:['현재 비활성 담당자','Currently inactive operator','当前负责人已停用','現在無効な担当者','Operator saat ini tidak aktif','Responsable actualmente inactivo'],
 reason:['변경 사유','Reason for change','变更原因','変更理由','Alasan perubahan','Motivo del cambio'],save:['담당자 저장','Save operator','保存负责人','担当者を保存','Simpan operator','Guardar responsable'],
 refresh:['다시 조회','Refresh','刷新','再読み込み','Muat ulang','Actualizar'],loading:['담당자를 확인하는 중입니다.','Checking the product operator.','正在查询产品负责人。','商品担当者を確認しています。','Memeriksa operator produk.','Consultando el responsable del producto.'],
 saved:['변경이 저장되었습니다.','The change was saved.','更改已保存。','変更を保存しました。','Perubahan tersimpan.','El cambio se ha guardado.'],
 failed:['처리 결과를 확인하지 못했습니다. 같은 요청으로 다시 확인해 주세요.','The result could not be verified. Check again using the same request.','无法确认处理结果，请使用同一请求重试确认。','処理結果を確認できません。同じリクエストで再確認してください。','Hasil belum dapat dipastikan. Periksa lagi dengan permintaan yang sama.','No se pudo verificar el resultado. Vuelva a comprobar con la misma solicitud.'],
 changed:['조건 또는 권한이 변경되었습니다. 다시 조회한 뒤 검토해 주세요.','The data or permissions changed. Refresh and review again.','数据或权限已变更，请刷新后重新检查。','条件または権限が変わりました。再読み込みして確認してください。','Data atau izin berubah. Muat ulang dan periksa kembali.','Los datos o permisos han cambiado. Actualice y revise de nuevo.'],
 invalid:['담당자와 변경 사유를 확인해 주세요.','Check the selected operator and reason.','请检查所选负责人和变更原因。','選択した担当者と変更理由を確認してください。','Periksa operator dan alasan yang dipilih.','Revise el responsable y el motivo seleccionados.'],
 pending:['저장 결과 확인 중에는 같은 변경 내용과 요청 키를 유지합니다.','The same change and request key are retained until its result is verified.','确认保存结果前保留相同的更改内容和请求标识。','保存結果を確認するまで変更内容とリクエストキーを保持します。','Perubahan dan kunci permintaan yang sama dipertahankan hingga hasil dipastikan.','Se mantienen el mismo cambio y la misma clave hasta verificar el resultado.'],
 retry:['같은 변경 다시 확인','Check the same change again','再次确认同一更改','同じ変更を再確認','Periksa perubahan yang sama','Comprobar el mismo cambio'],
 history:['담당자 변경 이력','Operator history','负责人变更记录','担当者の変更履歴','Riwayat operator','Historial de responsables'],older:['이전 이력','Earlier changes','更早记录','以前の履歴','Riwayat sebelumnya','Cambios anteriores'],none:['기록된 변경이 없습니다.','No recorded changes.','暂无变更记录。','変更履歴はありません。','Belum ada perubahan tercatat.','No hay cambios registrados.']
} as const;
export type ProductOperatorMessage=keyof typeof rows;
export const productOperatorText=(locale:Locale,key:ProductOperatorMessage)=>rows[key][['ko','en','zh-CN','ja','id','es'].indexOf(locale)];
