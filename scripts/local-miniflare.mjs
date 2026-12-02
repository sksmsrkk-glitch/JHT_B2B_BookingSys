import {Miniflare,convertV4MiniflareOptions} from 'miniflare';

// Fixture storage and the tiny Request-options verifier use the public v5
// adapter. The application still starts only through local-test-worker/api-off.
export function localMiniflare(options){
 return new Miniflare(convertV4MiniflareOptions({...options,cf:false,telemetry:{enabled:false}}));
}
