// A bookmark inside the existing workspace, not a separate unprotected route.
export const PERMISSIONS_PAGE = "User Permissions";
export const PERMISSIONS_HASH = "#user-permissions";
export function permissionPageFromHash(hash: string) {
  return hash === PERMISSIONS_HASH ? PERMISSIONS_PAGE : "Dashboard";
}
