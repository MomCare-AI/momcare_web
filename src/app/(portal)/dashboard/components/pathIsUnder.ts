/**
 * Whether `pathname` is `base` or a page beneath it.
 *
 * `/dashboard` itself matches only exactly (or the Overview entry would light
 * up on every page); any other address also matches the pages under it, so
 * /dashboard/patients/123 still marks Patients as current.
 */
export function pathIsUnder(pathname: string, base: string): boolean {
  if (base === "/dashboard") return pathname === base;
  return pathname === base || pathname.startsWith(`${base}/`);
}
