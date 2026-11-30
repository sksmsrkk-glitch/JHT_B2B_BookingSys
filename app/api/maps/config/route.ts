import {serviceAreaMapConfig} from '@/lib/service-area-map-config';
import {AppError} from '@/lib/booking-logic';
export const dynamic='force-dynamic';
export function GET(){try{return Response.json(serviceAreaMapConfig(),{headers:{'Cache-Control':'public, max-age=60'}});}catch(error){return Response.json({error:error instanceof AppError?error.code:'AREA_MAP_CONFIGURATION_INVALID'},{status:503});}}
