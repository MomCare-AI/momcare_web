import { useEffect } from "react";

import { PlatformApiError } from "@/features/platform-admin/api";

/**
 * A page that no longer exists goes back to the first one. Deciding the only
 * request on the last page of a filtered list empties that page; the refetch
 * then asked the server for it and the screen showed "Invalid page." with no
 * way back but a filter chip (review batch 46).
 */
export function usePageGone(
  error: unknown,
  page: number,
  setPage: (page: number) => void
) {
  useEffect(() => {
    if (page > 1 && error instanceof PlatformApiError && error.status === 404)
      setPage(1);
  }, [error, page, setPage]);
}
