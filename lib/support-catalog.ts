import {listProducts} from './commerce';
import {publicProduct} from './catalog-public';
import {publicPriceCatalog} from './agency-pricing-public';
import type {AgencyPriceContext} from './agency-pricing-core';

/** Support receives the public catalog projection, never private migration source records. */
export async function supportCatalog(audience:AgencyPriceContext){
 return (await publicPriceCatalog(await listProducts(),audience)).map(publicProduct);
}
