import { render, screen } from "@testing-library/react";
import { Bell } from "lucide-react";
import { describe, expect, it } from "vitest";

import { SidebarNavItem } from "./SidebarNavItem";

const item = {
  href: "/dashboard/notifications",
  label: "Notifications",
  Icon: Bell,
};

describe("sidebar unread badge", () => {
  it("shows the count beside the label, capped at 99+", () => {
    const { rerender } = render(
      <SidebarNavItem
        item={{ ...item, badge: 4 }}
        active={false}
        collapsed={false}
      />
    );
    expect(screen.getByLabelText("4 unread").textContent).toBe("4");
    rerender(
      <SidebarNavItem
        item={{ ...item, badge: 150 }}
        active={false}
        collapsed={false}
      />
    );
    expect(screen.getByLabelText("150 unread").textContent).toBe("99+");
  });

  it("shows nothing for zero or no count", () => {
    const { container, rerender } = render(
      <SidebarNavItem
        item={{ ...item, badge: 0 }}
        active={false}
        collapsed={false}
      />
    );
    expect(container.querySelector(".mc-sidebar-badge")).toBeNull();
    rerender(<SidebarNavItem item={item} active={false} collapsed={false} />);
    expect(container.querySelector(".mc-sidebar-badge")).toBeNull();
  });
  it("keeps the count in sight on the icon when the menu is closed", () => {
    const { container } = render(
      <SidebarNavItem item={{ ...item, badge: 7 }} active={false} collapsed />
    );
    expect(container.querySelector(".mc-sidebar-iconcount")?.textContent).toBe(
      "7"
    );
    expect(container.querySelector("a")?.getAttribute("aria-label")).toBe(
      "Notifications, 7 unread"
    );
  });

  it("puts nothing on the icon when the menu is open", () => {
    const { container } = render(
      <SidebarNavItem
        item={{ ...item, badge: 7 }}
        active={false}
        collapsed={false}
      />
    );
    expect(container.querySelector(".mc-sidebar-iconcount")).toBeNull();
  });
});
