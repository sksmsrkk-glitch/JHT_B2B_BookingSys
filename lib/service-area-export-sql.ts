const location=(side:'from'|'to')=>`json_object('kind',json_extract(b.snapshot,'$.serviceArea.${side}.kind'),'id',json_extract(b.snapshot,'$.serviceArea.${side}.id'),'address',json_extract(b.snapshot,'$.serviceArea.${side}.address'),'point',json_extract(b.snapshot,'$.serviceArea.${side}.point'))`;
// Export candidates need at most two selected airport labels, the declared points and fee.
// Do not load the complete area graph, geometry hashes, other airport memberships or provider metadata for 2,000 rows.
export const serviceAreaExportSql=`CASE WHEN json_type(b.snapshot,'$.serviceArea')='object' THEN json_object(
 'from',${location('from')},'to',${location('to')},'locale',json_extract(b.snapshot,'$.serviceArea.locale'),
 'route',json_object('name',json_extract(b.snapshot,'$.serviceArea.route.name')),
 'airports',json((SELECT json_group_array(json_object('id',json_extract(a.value,'$.id'),'name',json_extract(a.value,'$.name'),'iata',json_extract(a.value,'$.iata'))) FROM json_each(b.snapshot,'$.serviceArea.airports') a WHERE (json_extract(b.snapshot,'$.serviceArea.from.kind')='AIRPORT' AND json_extract(a.value,'$.id')=json_extract(b.snapshot,'$.serviceArea.from.id')) OR (json_extract(b.snapshot,'$.serviceArea.to.kind')='AIRPORT' AND json_extract(a.value,'$.id')=json_extract(b.snapshot,'$.serviceArea.to.id')))),
 'feeKrw',json_extract(b.snapshot,'$.serviceArea.feeKrw'),
 'fee',json_object('currency',json_extract(b.snapshot,'$.serviceArea.fee.currency'),'minor',json_extract(b.snapshot,'$.serviceArea.fee.minor'),'fx',CASE WHEN json_type(b.snapshot,'$.serviceArea.fee.fx')='object' THEN json_object('rate',json_extract(b.snapshot,'$.serviceArea.fee.fx.rate')) ELSE NULL END)
 ) ELSE NULL END`;
