import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";
import NgoSuppliesPage from "./page";

resetNgoTestState();

const IFA = {
  id: "s1",
  name: "IFA tablets 60 mg",
  category: "ifa_tablets",
  category_label: "Iron-folic acid tablets",
  unit: "tablet",
  reorder_level: 100,
  on_hand: 40,
  low_stock: true,
  description: "",
  is_active: true,
  deactivated_at: null,
  deactivation_reason: null,
  created_at: "2026-11-01T00:00:00Z",
  updated_at: "2026-12-01T00:00:00Z",
};
const ORS = {
  ...IFA,
  id: "s2",
  name: "ORS sachets",
  category: "ors",
  category_label: "Oral rehydration salts",
  unit: "sachet",
  reorder_level: 20,
  on_hand: 300,
  low_stock: false,
};
const OLD = {
  ...ORS,
  id: "s3",
  name: "Old test strips",
  category: "test_strips",
  category_label: "Test strips",
  is_active: false,
  deactivation_reason: "Out of date",
};

const MOVEMENT = {
  id: "mv1",
  item_id: "s1",
  kind: "receive",
  kind_label: "Received",
  quantity: 200,
  change: 200,
  batch_number: "B-77",
  expiry_date: "2027-06-30",
  camp: null,
  member: null,
  home_visit_id: null,
  note: "",
  recorded_by: { id: "u1", name: "Nadia Rauf" },
  recorded_via: "ngo_portal",
  occurred_at: "2026-12-01T09:00:00Z",
  created_at: "2026-12-01T09:00:00Z",
};

const ROUTES = {
  "GET /api/ngo/supplies/": { body: page([IFA, ORS]) },
  "GET /api/ngo/supplies/s1/movements/": { body: page([MOVEMENT]) },
  "GET /api/ngo/camps/": {
    body: page([
      {
        id: "c1",
        title: "Antenatal camp, Attock",
        status: "scheduled",
        starts_at: "2026-12-10T09:00:00Z",
        ends_at: "2026-12-10T15:00:00Z",
      },
    ]),
  },
  "GET /api/ngo/community-members/": {
    body: page([
      {
        id: "w1",
        name: "Rabia Noor",
        status: "active",
        deidentified: false,
      },
    ]),
  },
};

async function openFirst() {
  fireEvent.click(
    await screen.findByRole("button", { name: "Open IFA tablets 60 mg" })
  );
  return screen.findByRole("dialog");
}

describe("NGO supplies page", () => {
  it("lists items with stock and flags the one running low", async () => {
    stubNgoApi(ROUTES);
    renderWithClient(<NgoSuppliesPage />);
    // A low item is also in the "Order now" list: read the table's row.
    const row = (await screen.findByLabelText(`Open ${IFA.name}`)).closest(
      "tr"
    )!;
    expect(within(row).getByText("40 tablet")).toBeTruthy();
    expect(within(row).getByText("Running low")).toBeTruthy();
    const other = screen.getByLabelText(`Open ${ORS.name}`).closest("tr")!;
    expect(within(other).getByText("OK")).toBeTruthy();
  });

  it("sends the filters the server understands", async () => {
    const { calls } = stubNgoApi(ROUTES);
    renderWithClient(<NgoSuppliesPage />);
    await screen.findByLabelText(`Open ${IFA.name}`);
    // Default: items in use only.
    expect(
      calls.some(
        (c) =>
          c.method === "GET" &&
          c.pathname === "/api/ngo/supplies/" &&
          c.search.get("is_active") === "true"
      )
    ).toBe(true);

    fireEvent.change(screen.getByLabelText("Filter by kind"), {
      target: { value: "ors" },
    });
    fireEvent.change(screen.getByLabelText("Filter by state"), {
      target: { value: "all" },
    });
    fireEvent.click(screen.getByLabelText("Running low only"));
    await waitFor(() =>
      expect(
        calls.some(
          (c) =>
            c.pathname === "/api/ngo/supplies/" &&
            c.search.get("is_active") === "all" &&
            c.search.get("category") === "ors" &&
            c.search.get("low_stock") === "true"
        )
      ).toBe(true)
    );
  });

  it("shows a retired item as retired, not as running low", async () => {
    stubNgoApi({
      ...ROUTES,
      "GET /api/ngo/supplies/": {
        body: page([{ ...OLD, low_stock: true }]),
      },
    });
    renderWithClient(<NgoSuppliesPage />);
    const row = (await screen.findByLabelText(`Open ${OLD.name}`)).closest(
      "tr"
    )!;
    expect(within(row).getByText("Retired")).toBeTruthy();
    expect(within(row).queryByText("Running low")).toBeNull();
  });

  it("adds an item starting from zero and opens it", async () => {
    const created = { ...IFA, id: "s9", name: "Calcium 500", on_hand: 0 };
    const { calls } = stubNgoApi({
      ...ROUTES,
      "POST /api/ngo/supplies/": { status: 201, body: created },
      "GET /api/ngo/supplies/s9/movements/": { body: page([]) },
      "GET /api/ngo/supplies/": { body: page([IFA, created]) },
    });
    renderWithClient(<NgoSuppliesPage />);
    await screen.findByLabelText(`Open ${IFA.name}`);
    fireEvent.click(screen.getByRole("button", { name: "Add an item" }));
    fireEvent.change(screen.getByLabelText("Name"), {
      target: { value: "  Calcium 500 " },
    });
    fireEvent.change(screen.getByLabelText("Kind"), {
      target: { value: "calcium" },
    });
    fireEvent.change(screen.getByLabelText("Counted in"), {
      target: { value: "tablet" },
    });
    fireEvent.change(screen.getByLabelText("Reorder when at or below"), {
      target: { value: "50" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    await waitFor(() =>
      expect(calls.some((c) => c.method === "POST")).toBe(true)
    );
    expect(calls.find((c) => c.method === "POST")!.body).toEqual({
      name: "Calcium 500",
      category: "calcium",
      unit: "tablet",
      reorder_level: 50,
      description: "",
    });
    const dialog = await screen.findByRole("dialog");
    expect(
      await within(dialog).findByText("Nothing recorded yet.")
    ).toBeTruthy();
  });

  it("opens a new item even when the list does not show it (review batch 46)", async () => {
    // A filter (here: the list never returns it) left the drawer unopened.
    const created = { ...IFA, id: "s9", name: "Calcium 500", on_hand: 0 };
    stubNgoApi({
      ...ROUTES,
      "POST /api/ngo/supplies/": { status: 201, body: created },
      "GET /api/ngo/supplies/s9/movements/": { body: page([]) },
    });
    renderWithClient(<NgoSuppliesPage />);
    await screen.findByLabelText(`Open ${IFA.name}`);
    fireEvent.click(screen.getByRole("button", { name: "Add an item" }));
    fireEvent.change(screen.getByLabelText("Name"), {
      target: { value: "Calcium 500" },
    });
    fireEvent.change(screen.getByLabelText("Counted in"), {
      target: { value: "tablet" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    const dialog = await screen.findByRole("dialog");
    expect(
      await within(dialog).findByText("Nothing recorded yet.")
    ).toBeTruthy();
  });

  it("asks which camp stock went to, never leaving it unnamed (review batch 46)", async () => {
    stubNgoApi(ROUTES);
    renderWithClient(<NgoSuppliesPage />);
    const dialog = await openFirst();
    fireEvent.click(
      await within(dialog).findByRole("button", { name: "Record a movement" })
    );
    fireEvent.change(within(dialog).getByLabelText("What happened"), {
      target: { value: "to_camp" },
    });
    const camp = within(dialog).getByLabelText("Camp") as HTMLSelectElement;
    expect(camp.required).toBe(true);
    expect(
      within(dialog).queryByRole("option", { name: "Not named" })
    ).toBeNull();
  });

  it("shows the ledger with who recorded each movement", async () => {
    stubNgoApi(ROUTES);
    renderWithClient(<NgoSuppliesPage />);
    const dialog = await openFirst();
    expect(
      await within(dialog).findByText("Received: +200 tablet")
    ).toBeTruthy();
    expect(
      within(dialog).getByText(
        /Batch B-77 · Expires 30 Jun 2027 · By Nadia Rauf/
      )
    ).toBeTruthy();
  });

  it("records a receipt with batch and expiry", async () => {
    const { calls } = stubNgoApi({
      ...ROUTES,
      "POST /api/ngo/supplies/s1/movements/": {
        status: 201,
        body: { movement: MOVEMENT, item: { ...IFA, on_hand: 240 } },
      },
    });
    renderWithClient(<NgoSuppliesPage />);
    const dialog = await openFirst();
    fireEvent.click(
      await within(dialog).findByRole("button", { name: "Record a movement" })
    );
    fireEvent.change(within(dialog).getByLabelText("How many tablet"), {
      target: { value: "200" },
    });
    fireEvent.change(within(dialog).getByLabelText("Batch number (optional)"), {
      target: { value: " B-77 " },
    });
    fireEvent.change(within(dialog).getByLabelText("Expires on (optional)"), {
      target: { value: "2027-06-30" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Record" }));
    await waitFor(() =>
      expect(
        calls.some(
          (c) =>
            c.method === "POST" && c.path === "/api/ngo/supplies/s1/movements/"
        )
      ).toBe(true)
    );
    expect(calls.find((c) => c.method === "POST")!.body).toEqual({
      kind: "receive",
      quantity: 200,
      batch_number: "B-77",
      expiry_date: "2027-06-30",
      camp: null,
      member: null,
      note: "",
    });
  });

  it("names the camp when stock goes to a camp, and the woman when it is given to her", async () => {
    const { calls } = stubNgoApi({
      ...ROUTES,
      "POST /api/ngo/supplies/s1/movements/": {
        status: 201,
        body: { movement: MOVEMENT, item: IFA },
      },
    });
    renderWithClient(<NgoSuppliesPage />);
    const dialog = await openFirst();
    fireEvent.click(
      await within(dialog).findByRole("button", { name: "Record a movement" })
    );
    fireEvent.change(within(dialog).getByLabelText("What happened"), {
      target: { value: "to_camp" },
    });
    expect(within(dialog).queryByLabelText("Woman")).toBeNull();
    await within(dialog).findByRole("option", {
      name: "Antenatal camp, Attock",
    });
    fireEvent.change(within(dialog).getByLabelText("Camp"), {
      target: { value: "c1" },
    });
    fireEvent.change(within(dialog).getByLabelText("How many tablet"), {
      target: { value: "30" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Record" }));
    await waitFor(() =>
      expect(calls.filter((c) => c.method === "POST")).toHaveLength(1)
    );
    expect(calls.find((c) => c.method === "POST")!.body).toMatchObject({
      kind: "to_camp",
      quantity: 30,
      camp: "c1",
      member: null,
    });
  });

  it("gives stock to a named woman", async () => {
    const { calls } = stubNgoApi({
      ...ROUTES,
      "POST /api/ngo/supplies/s1/movements/": {
        status: 201,
        body: { movement: MOVEMENT, item: IFA },
      },
    });
    renderWithClient(<NgoSuppliesPage />);
    const dialog = await openFirst();
    fireEvent.click(
      await within(dialog).findByRole("button", { name: "Record a movement" })
    );
    fireEvent.change(within(dialog).getByLabelText("What happened"), {
      target: { value: "distribute" },
    });
    await within(dialog).findByRole("option", { name: "Rabia Noor" });
    fireEvent.change(within(dialog).getByLabelText("Woman"), {
      target: { value: "w1" },
    });
    fireEvent.change(within(dialog).getByLabelText("How many tablet"), {
      target: { value: "60" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Record" }));
    await waitFor(() =>
      expect(calls.filter((c) => c.method === "POST")).toHaveLength(1)
    );
    expect(calls.find((c) => c.method === "POST")!.body).toMatchObject({
      kind: "distribute",
      quantity: 60,
      member: "w1",
      camp: null,
    });
  });

  it("asks for a reason on an adjustment and sends a negative change as typed", async () => {
    const { calls } = stubNgoApi({
      ...ROUTES,
      "POST /api/ngo/supplies/s1/movements/": {
        status: 201,
        body: { movement: MOVEMENT, item: IFA },
      },
    });
    renderWithClient(<NgoSuppliesPage />);
    const dialog = await openFirst();
    fireEvent.click(
      await within(dialog).findByRole("button", { name: "Record a movement" })
    );
    fireEvent.change(within(dialog).getByLabelText("What happened"), {
      target: { value: "adjust" },
    });
    const why = within(dialog).getByLabelText(
      "Why (required)"
    ) as HTMLInputElement;
    expect(why.required).toBe(true);
    fireEvent.change(
      within(dialog).getByLabelText("Change (negative for fewer)"),
      {
        target: { value: "-5" },
      }
    );
    fireEvent.change(why, { target: { value: " Recount found 5 broken " } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Record" }));
    await waitFor(() =>
      expect(calls.filter((c) => c.method === "POST")).toHaveLength(1)
    );
    expect(calls.find((c) => c.method === "POST")!.body).toMatchObject({
      kind: "adjust",
      quantity: -5,
      note: "Recount found 5 broken",
    });
  });

  it("says plainly when the server refuses to take stock below zero", async () => {
    stubNgoApi({
      ...ROUTES,
      "POST /api/ngo/supplies/s1/movements/": {
        status: 409,
        body: {
          detail:
            "Only 40 tablet(s) of IFA tablets 60 mg on hand; record the receipt first.",
          code: "insufficient_stock",
          on_hand: 40,
        },
      },
    });
    renderWithClient(<NgoSuppliesPage />);
    const dialog = await openFirst();
    fireEvent.click(
      await within(dialog).findByRole("button", { name: "Record a movement" })
    );
    fireEvent.change(within(dialog).getByLabelText("What happened"), {
      target: { value: "expire" },
    });
    fireEvent.change(within(dialog).getByLabelText("How many tablet"), {
      target: { value: "500" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Record" }));
    expect(
      await within(dialog).findByText(
        "Only 40 tablet(s) of IFA tablets 60 mg on hand; record the receipt first."
      )
    ).toBeTruthy();
  });

  it("edits the item's details", async () => {
    const { calls } = stubNgoApi({
      ...ROUTES,
      "PATCH /api/ngo/supplies/s1/": {
        body: { ...IFA, reorder_level: 150 },
      },
    });
    renderWithClient(<NgoSuppliesPage />);
    const dialog = await openFirst();
    fireEvent.click(
      await within(dialog).findByRole("button", { name: "Edit item" })
    );
    fireEvent.change(
      within(dialog).getByLabelText("Reorder when at or below"),
      { target: { value: "150" } }
    );
    fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(calls.some((c) => c.method === "PATCH")).toBe(true)
    );
    expect(calls.find((c) => c.method === "PATCH")!.body).toMatchObject({
      name: "IFA tablets 60 mg",
      category: "ifa_tablets",
      unit: "tablet",
      reorder_level: 150,
    });
  });

  it("retires an item with a reason", async () => {
    const { calls } = stubNgoApi({
      ...ROUTES,
      "POST /api/ngo/supplies/s1/retire/": {
        body: { ...IFA, is_active: false, deactivation_reason: "Expired lot" },
      },
    });
    renderWithClient(<NgoSuppliesPage />);
    const dialog = await openFirst();
    fireEvent.click(
      await within(dialog).findByRole("button", { name: "Retire this item" })
    );
    fireEvent.change(
      within(dialog).getByLabelText("Why is it being retired? (optional)"),
      { target: { value: "  Expired lot " } }
    );
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Confirm retire" })
    );
    await waitFor(() =>
      expect(
        calls.some((c) => c.method === "POST" && c.path.endsWith("/retire/"))
      ).toBe(true)
    );
    expect(calls.find((c) => c.path.endsWith("/retire/"))!.body).toEqual({
      reason: "Expired lot",
    });
  });

  it("offers no editing, movements or retiring for a retired item", async () => {
    stubNgoApi({
      ...ROUTES,
      "GET /api/ngo/supplies/": { body: page([OLD]) },
      "GET /api/ngo/supplies/s3/movements/": { body: page([]) },
    });
    renderWithClient(<NgoSuppliesPage />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Open Old test strips" })
    );
    const dialog = await screen.findByRole("dialog");
    expect(
      await within(dialog).findByText("Retired: Out of date")
    ).toBeTruthy();
    expect(
      within(dialog).queryByRole("button", { name: "Edit item" })
    ).toBeNull();
    expect(
      within(dialog).queryByRole("button", { name: "Record a movement" })
    ).toBeNull();
    expect(
      within(dialog).queryByRole("button", { name: "Retire this item" })
    ).toBeNull();
  });
});
