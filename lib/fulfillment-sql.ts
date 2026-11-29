// Service outcomes never alter reservation status, price, cash or inventory.
// Every reservation-changing transaction must also assert this guard.
import {unusedTicketsSql} from './ticket-sql';
export const unfulfilledSql=(bookingExpr='b.id')=>"NOT EXISTS(SELECT 1 FROM (SELECT "+bookingExpr+" AS id) outcome_booking_ref WHERE EXISTS(SELECT 1 FROM booking_fulfillments service_guard WHERE service_guard.booking_id=outcome_booking_ref.id AND service_guard.state IN ('COMPLETED','NO_SHOW')) OR NOT ("+unusedTicketsSql('outcome_booking_ref.id')+'))';
export const fulfillmentJoin=' LEFT JOIN booking_fulfillments fs ON fs.booking_id=b.id ';
export const fulfillmentColumns='fs.state AS fulfillment_state,fs.revision AS fulfillment_revision,fs.booking_version AS fulfillment_booking_version,fs.occurred_at AS fulfillment_occurred_at';
