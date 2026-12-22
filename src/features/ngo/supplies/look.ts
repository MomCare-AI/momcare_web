import {
  Bone,
  CalendarX,
  Droplets,
  HandHeart,
  Package,
  PackagePlus,
  Pill,
  Scale,
  ShieldPlus,
  Tent,
  TestTubeDiagonal,
  type LucideIcon,
} from "lucide-react";

import type { Category, MovementKind } from "./types";

export const CATEGORY_ICON: Record<Category, LucideIcon> = {
  ifa_tablets: Pill,
  calcium: Bone,
  ors: Droplets,
  clean_delivery_kit: ShieldPlus,
  test_strips: TestTubeDiagonal,
  other: Package,
};

export const MOVEMENT_ICON: Record<MovementKind, LucideIcon> = {
  receive: PackagePlus,
  distribute: HandHeart,
  to_camp: Tent,
  expire: CalendarX,
  adjust: Scale,
};
