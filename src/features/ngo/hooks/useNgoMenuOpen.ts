"use client";

import { usePersistedFlag } from "@/shared/hooks/usePersistedFlag";

/** Whether the NGO portal's icon menu is held open (per browser, shared across
 *  tabs). It starts closed. */
export function useNgoMenuOpen() {
  return usePersistedFlag("momcare_ngo_menu_open");
}
