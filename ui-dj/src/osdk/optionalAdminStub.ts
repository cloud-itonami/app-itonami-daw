/**
 * Fail-closed local stub for the unused optional peer `@osdk/foundry.admin`
 * referenced by `@osdk/react`'s uninvoked platform admin hooks.
 */
const disabled = async (): Promise<never> => {
  throw new Error("Foundry admin APIs are unavailable in offline local KAMI DJ mode.");
};

export const CbacBanners = { get: disabled };
export const CbacMarkingRestrictionsObjects = { get: disabled };
export const Users = { get: disabled, getCurrent: disabled, list: disabled, getMarkings: disabled };
export const MarkingCategories = { get: disabled, list: disabled };
export const Markings = { get: disabled, list: disabled };
