"use client";

import { usePersistedFlag } from "@/shared/hooks/usePersistedFlag";

/** Whether the console's menu is held open (per browser, shared across tabs).
 *  It starts closed, like the other portals. */
export function useConsoleMenuOpen() {
  return usePersistedFlag("momcare_platform_menu_open");
}
