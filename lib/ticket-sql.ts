import {ticketCategoryKeys} from './package-operations';
export const ticketCountSql=(column:string)=>'('+ticketCategoryKeys.map(k=>"COALESCE(json_extract("+column+",'$."+k+"'),0)").join('+')+')';
export const ticketUsedSql=(alias:string)=>ticketCountSql(alias+'.used');
export const ticketCapacitySql=(alias:string)=>ticketCountSql(alias+'.counts');
export const unusedTicketsSql=(booking='b.id')=>"NOT EXISTS(SELECT 1 FROM booking_ticket_states used_ticket_guard WHERE used_ticket_guard.booking_id="+booking+" AND used_ticket_guard.used_count>0) AND NOT EXISTS(SELECT 1 FROM ticket_codes active_used WHERE active_used.booking_id="+booking+" AND active_used.status='ACTIVE' AND "+ticketUsedSql('active_used')+'>0)';
export const ticketRevisionSql=(booking='b.id')=>'(SELECT COALESCE((SELECT revision FROM booking_ticket_states ticket_version WHERE ticket_version.booking_id='+booking+'),0))';
