import { AssetParams } from "../../types/algorand";
import { nativeTokenName, nativeTokenUnit } from "../../config/env";
import { safeText } from "../../composables/useContentFilter";

const cache = new Map<string, AssetParams>();

/** Masked copy for display; the cached and stored values stay raw. */
export const displayAssetParams = (params: AssetParams): AssetParams => ({
  ...params,
  name: safeText(params.name),
  unitName: safeText(params.unitName),
});

export const getTokenFromLocalStorage = (
  assetIdInput: bigint | number
): AssetParams | null => {
  const params = getRawToken(assetIdInput);
  return params ? displayAssetParams(params) : null;
};

/** As written on chain: only for callers that mask where they render. */
export const getRawToken = (assetIdInput: bigint | number): AssetParams | null => {
  if (typeof window === "undefined") {
    return null; // Ensure this runs only in the browser
  }
  const assetId = BigInt(assetIdInput);
  if (assetId === 0n || !assetId) {
    const defaultToken: AssetParams = {
      name: nativeTokenName,
      unitName: nativeTokenUnit,
      total: 10_000_000_000,
      decimals: 6,
    };
    return defaultToken;
  }
  if (cache.has(assetId.toString())) {
    return cache.get(assetId.toString()) || null;
  }

  const token = localStorage.getItem(`asset_${assetId.toString()}`);
  if (!token) {
    return null; // Token not found in localStorage
  }
  const parsedToken = JSON.parse(token) as AssetParams;
  cache.set(assetId.toString(), parsedToken);
  return parsedToken;
};
