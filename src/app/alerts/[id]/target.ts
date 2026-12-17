/** Where an alert email's link goes: that alert opened, or the list. */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function alertTarget(id: string): string {
  return UUID.test(id)
    ? `/dashboard/alerts?open=${id.toLowerCase()}`
    : "/dashboard/alerts";
}
