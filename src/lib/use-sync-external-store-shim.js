// ESM interop wrapper for react-redux -> use-sync-external-store/with-selector.js in Next.js Webpack
// eslint-disable-next-line @typescript-eslint/no-require-imports
const mod = require("use-sync-external-store/with-selector");
export const useSyncExternalStoreWithSelector =
  mod.useSyncExternalStoreWithSelector;
export default mod;
