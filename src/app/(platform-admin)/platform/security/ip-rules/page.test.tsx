import { fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { stubNgoApi, type StubRoute } from "@/features/ngo/testing/stubNgoApi";
import {
  IP_ENFORCED,
  IP_OPEN,
  RULES,
} from "@/features/platform-admin/testing/oversight";

import IpRulesPage from "./page";

vi.mock("next/navigation", () => ({
  usePathname: () => "/platform/security/ip-rules",
}));

resetNgoTestState();

const LIST = "/api/platform-admin/security/ip-rules/";

const stubs = (extra: Record<string, StubRoute> = {}, rules = RULES) =>
  stubNgoApi({ [`GET ${LIST}`]: { body: rules }, ...extra });

const LOCKOUT = {
  detail:
    "This would leave your own address (203.0.113.7) outside the active rules.",
  code: "confirm_lockout_required",
  your_address: "203.0.113.7",
};

describe("admin network allow-list", () => {
  it("says whether it is enforced and where she stands", async () => {
    stubs();
    renderWithClient(<IpRulesPage />);
    expect(await screen.findByText("Enforced")).toBeTruthy();
    expect(screen.getByText("203.0.113.7")).toBeTruthy();
    expect(screen.getByText(/which the active rules allow\./)).toBeTruthy();
  });

  it("says nothing is restricted while no rule is active", async () => {
    stubs({}, { ...RULES, status: IP_OPEN, results: [] });
    renderWithClient(<IpRulesPage />);
    expect(await screen.findByText("Not enforced")).toBeTruthy();
    expect(screen.getByText("No networks yet")).toBeTruthy();
  });

  it("says the emergency override has switched it off", async () => {
    stubs(
      {},
      {
        ...RULES,
        status: { ...IP_ENFORCED, enforced: false, break_glass: true },
      }
    );
    renderWithClient(<IpRulesPage />);
    expect(
      await screen.findByText("Switched off by the emergency override")
    ).toBeTruthy();
  });

  it("lists each network with whether it is on", async () => {
    stubs();
    renderWithClient(<IpRulesPage />);
    const office = (await screen.findByText("Head office")).closest(
      ".mc-row"
    ) as HTMLElement;
    expect(within(office).getByText("203.0.113.0/24")).toBeTruthy();
    expect(within(office).getByText("Active")).toBeTruthy();
    const branch = screen
      .getByText("Branch office")
      .closest(".mc-row") as HTMLElement;
    expect(within(branch).getAllByText("Off").length).toBeGreaterThan(0);
    expect(within(office).queryByText("Off")).toBeNull();
  });
});

describe("adding a network", () => {
  const open = async () => {
    fireEvent.click(
      await screen.findByRole("button", { name: "Add a network" })
    );
    return screen.findByRole("dialog");
  };

  it("offers her own address, and sends the network she typed", async () => {
    const { calls } = stubs({
      [`POST ${LIST}`]: {
        status: 201,
        body: { ...RULES.results[0], id: "r9", status: IP_ENFORCED },
      },
    });
    renderWithClient(<IpRulesPage />);
    const dialog = await open();

    fireEvent.click(
      within(dialog).getByRole("button", {
        name: "Use my address (203.0.113.7)",
      })
    );
    expect(
      (within(dialog).getByLabelText("Network") as HTMLInputElement).value
    ).toBe("203.0.113.7");
    fireEvent.change(within(dialog).getByLabelText("Network"), {
      target: { value: " 192.0.2.0/24 " },
    });
    fireEvent.change(within(dialog).getByLabelText("Name"), {
      target: { value: " Warehouse " },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Add network" })
    );

    expect(await screen.findByText("Warehouse added.")).toBeTruthy();
    expect(calls.find((c) => c.method === "POST")?.body).toEqual({
      cidr: "192.0.2.0/24",
      label: "Warehouse",
      is_active: true,
    });
  });

  it("asks for a network and a name before calling the server", async () => {
    const { calls } = stubs();
    renderWithClient(<IpRulesPage />);
    const dialog = await open();
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Add network" })
    );
    expect(await within(dialog).findByText("Enter a network.")).toBeTruthy();
    expect(
      within(dialog).getByText("Give it a name people will recognise.")
    ).toBeTruthy();
    expect(calls.filter((c) => c.method === "POST")).toHaveLength(0);
  });

  it("shows the server's complaint under the network", async () => {
    stubs({
      [`POST ${LIST}`]: {
        status: 400,
        body: { cidr: ["A network in CIDR notation with its host bits zero."] },
      },
    });
    renderWithClient(<IpRulesPage />);
    const dialog = await open();
    fireEvent.change(within(dialog).getByLabelText("Network"), {
      target: { value: "10.0.0.5/24" },
    });
    fireEvent.change(within(dialog).getByLabelText("Name"), {
      target: { value: "X" },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Add network" })
    );
    expect(
      await within(dialog).findAllByText(
        "A network in CIDR notation with its host bits zero."
      )
    ).not.toHaveLength(0);
  });

  it("asks before shutting her own address out, and only then sends the confirmation", async () => {
    let attempt = 0;
    const { calls } = stubs({
      [`POST ${LIST}`]: () => {
        attempt += 1;
        return attempt === 1
          ? { status: 409, body: LOCKOUT }
          : {
              status: 201,
              body: { ...RULES.results[0], id: "r9", status: IP_ENFORCED },
            };
      },
    });
    renderWithClient(<IpRulesPage />);
    const dialog = await open();
    fireEvent.change(within(dialog).getByLabelText("Network"), {
      target: { value: "192.0.2.0/24" },
    });
    fireEvent.change(within(dialog).getByLabelText("Name"), {
      target: { value: "Elsewhere" },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Add network" })
    );

    expect(await screen.findByText("This would shut you out")).toBeTruthy();
    expect(screen.getByText(/outside the active rules/)).toBeTruthy();
    expect(calls.filter((c) => c.method === "POST")).toHaveLength(1);
    expect(
      (calls.find((c) => c.method === "POST")?.body as Record<string, unknown>)
        .confirm_lockout
    ).toBeUndefined();

    fireEvent.click(
      screen.getByRole("button", { name: "Shut my address out anyway" })
    );
    expect(await screen.findByText("Elsewhere added.")).toBeTruthy();
    const posts = calls.filter((c) => c.method === "POST");
    expect(posts).toHaveLength(2);
    expect(posts[1].body).toEqual({
      cidr: "192.0.2.0/24",
      label: "Elsewhere",
      is_active: true,
      confirm_lockout: true,
    });
  });

  it("does nothing more when she cancels the lock-out warning", async () => {
    const { calls } = stubs({
      [`POST ${LIST}`]: { status: 409, body: LOCKOUT },
    });
    renderWithClient(<IpRulesPage />);
    const dialog = await open();
    fireEvent.change(within(dialog).getByLabelText("Network"), {
      target: { value: "192.0.2.0/24" },
    });
    fireEvent.change(within(dialog).getByLabelText("Name"), {
      target: { value: "Elsewhere" },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Add network" })
    );
    await screen.findByText("This would shut you out");
    const cancels = screen.getAllByRole("button", { name: "Cancel" });
    fireEvent.click(cancels[cancels.length - 1]);
    expect(calls.filter((c) => c.method === "POST")).toHaveLength(1);
  });
});

describe("changing and switching a network", () => {
  it("sends only the name that changed", async () => {
    const { calls } = stubs({
      [`PATCH ${LIST}r1/`]: {
        body: { ...RULES.results[0], label: "HQ", status: IP_ENFORCED },
      },
    });
    renderWithClient(<IpRulesPage />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Change Head office" })
    );
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(
      await within(dialog).findByText("Change something first.")
    ).toBeTruthy();

    fireEvent.change(within(dialog).getByLabelText("Name"), {
      target: { value: "HQ" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(await screen.findByText("HQ saved.")).toBeTruthy();
    expect(calls.find((c) => c.method === "PATCH")?.body).toEqual({
      label: "HQ",
    });
  });

  it("switches a network off, never deleting it", async () => {
    const { calls } = stubs({
      [`PATCH ${LIST}r1/`]: {
        body: { ...RULES.results[0], is_active: false, status: IP_OPEN },
      },
    });
    renderWithClient(<IpRulesPage />);
    fireEvent.click(
      await screen.findByRole("switch", { name: "Head office active" })
    );
    expect(await screen.findByText("Head office switched off.")).toBeTruthy();
    expect(calls.find((c) => c.method === "PATCH")?.body).toEqual({
      is_active: false,
    });
    expect(calls.some((c) => c.method === "DELETE")).toBe(false);
  });

  it("asks before a switch would shut her out, then repeats it with the confirmation", async () => {
    let attempt = 0;
    const { calls } = stubs({
      [`PATCH ${LIST}r1/`]: () => {
        attempt += 1;
        return attempt === 1
          ? { status: 409, body: LOCKOUT }
          : {
              body: { ...RULES.results[0], is_active: false, status: IP_OPEN },
            };
      },
    });
    renderWithClient(<IpRulesPage />);
    fireEvent.click(
      await screen.findByRole("switch", { name: "Head office active" })
    );
    fireEvent.click(
      await screen.findByRole("button", { name: "Shut my address out anyway" })
    );
    expect(await screen.findByText("Head office switched off.")).toBeTruthy();
    const patches = calls.filter((c) => c.method === "PATCH");
    expect(patches[0].body).toEqual({ is_active: false });
    expect(patches[1].body).toEqual({
      is_active: false,
      confirm_lockout: true,
    });
  });

  it("shows the server's reason when a switch is refused otherwise", async () => {
    stubs({
      [`PATCH ${LIST}r2/`]: {
        status: 400,
        body: { detail: "At most 50 networks.", code: "too_many_rules" },
      },
    });
    renderWithClient(<IpRulesPage />);
    fireEvent.click(
      await screen.findByRole("switch", { name: "Branch office active" })
    );
    expect(await screen.findByText("At most 50 networks.")).toBeTruthy();
  });
});
