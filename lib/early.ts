/** v1.53.2, for every page with products since v1.67.0 — ask for the product
    list while the page is still being read, instead of after its code has
    arrived. app/products.tsx takes the answer. */
export const EARLY_PRODUCTS = `if(/^\\/((shop|quick|cart|catalog|categories|wishlist)\\/?|p(\\/.*)?)?$/.test(location.pathname))try{window.elfiaProducts=fetch("/api/v1/products").then(function(r){if(!r.ok)throw 0;return r.json()});window.elfiaProducts.catch(function(){})}catch(e){}`;
