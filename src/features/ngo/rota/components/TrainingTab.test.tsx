import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  ngoUser,
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";
import { TrainingTab } from "./TrainingTab";

resetNgoTestState();

const BASE = {
  provider: "Red Crescent",
  certificate_number: "RC-1",
  completed_on: "2025-12-01",
  verified: false,
  verified_by: null,
  verified_at: null,
  note: "",
  is_active: true,
  withdrawn_reason: null,
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
};

const EXPIRING = {
  ...BASE,
  id: "t1",
  holder: { kind: "crew_member", id: "k1", name: "Imran Khan" },
  course: "Basic life support",
  expires_on: "2026-12-18",
  status: "expiring",
  days_to_expiry: 10,
};
// Held by the signed-in account itself (ngoUser id "u-1").
const OWN = {
  ...BASE,
  id: "t2",
  holder: { kind: "user", id: "u-1", name: "Nadia Rauf" },
  course: "Midwifery refresher",
  expires_on: null,
  status: "no_expiry",
  days_to_expiry: null,
};
const EXPIRED = {
  ...BASE,
  id: "t3",
  holder: { kind: "crew_member", id: "k2", name: "Sana Malik" },
  course: "Neonatal resuscitation",
  expires_on: "2026-12-05",
  status: "expired",
  days_to_expiry: -3,
  verified: true,
  verified_by: { id: "m2", name: "Bilal Ahmed" },
  verified_at: "2026-06-01T00:00:00Z",
};

const MEMBER = (id: string, first: string, active = true) => ({
  id,
  email: `${first.toLowerCase()}@ngo.org`,
  first_name: first,
  last_name: "Rauf",
  phone: null,
  role: "ngo_admin",
  role_name: "NGO administrator",
  is_active: active,
  invite_pending: false,
  last_login: null,
  created_at: "2026-01-01T00:00:00Z",
});

const ROUTES = {
  "GET /api/auth/me/": { body: ngoUser() },
  "GET /api/ngo/training-records/": { body: page([EXPIRING, OWN, EXPIRED]) },
  "GET /api/ngo/crew/": {
    body: page([
      {
        id: "k1",
        name: "Imran Khan",
        role: "driver",
        role_label: "Driver",
        phone: "+92300",
        ambulance_id: null,
        user: null,
        is_active: true,
      },
      {
        id: "k2",
        name: "Sana Malik",
        role: "midwife",
        role_label: "Midwife",
        phone: "+92301",
        ambulance_id: null,
        user: null,
        is_active: true,
      },
    ]),
  },
  "GET /api/ngo/members/": {
    body: page([MEMBER("u-1", "Nadia"), MEMBER("m9", "Gone", false)]),
  },
};

describe("Training tab", () => {
  it("lists each record with its status, expiry and who checked it", async () => {
    stubNgoApi(ROUTES);
    renderWithClient(<TrainingTab />);
    const row = (await screen.findByText("Basic life support")).closest("tr")!;
    expect(within(row).getByText("Imran Khan")).toBeTruthy();
    expect(within(row).getByText("Expiring soon")).toBeTruthy();
    expect(within(row).getByText("18 Dec 2026 (in 10 days)")).toBeTruthy();
    expect(within(row).getByText("Not checked yet")).toBeTruthy();

    const expired = screen.getByText("Neonatal resuscitation").closest("tr")!;
    expect(within(expired).getByText("Expired")).toBeTruthy();
    expect(within(expired).getByText("5 Dec 2026 (3 days ago)")).toBeTruthy();
    expect(within(expired).getByText("Checked by Bilal Ahmed")).toBeTruthy();

    const own = screen.getByText("Midwifery refresher").closest("tr")!;
    expect(within(own).getByText("Does not expire")).toBeTruthy();
  });

  it("asks for what is in use by default and sends the filters chosen", async () => {
    const { calls } = stubNgoApi(ROUTES);
    renderWithClient(<TrainingTab />);
    await screen.findByText("Basic life support");
    expect(
      calls.some(
        (c) =>
          c.pathname === "/api/ngo/training-records/" &&
          c.search.get("is_active") === "true" &&
          !c.search.has("status")
      )
    ).toBe(true);
    fireEvent.change(screen.getByLabelText("Filter by status"), {
      target: { value: "valid" },
    });
    fireEvent.change(screen.getByLabelText("Filter by state"), {
      target: { value: "false" },
    });
    await waitFor(() =>
      expect(
        calls.some(
          (c) =>
            c.pathname === "/api/ngo/training-records/" &&
            c.search.get("status") === "valid" &&
            c.search.get("is_active") === "false"
        )
      ).toBe(true)
    );
  });

  it("lists what needs renewing from the server's expiring list", async () => {
    const { calls } = stubNgoApi({
      ...ROUTES,
      "GET /api/ngo/training-records/expiring/": {
        body: page([EXPIRED, EXPIRING]),
      },
    });
    renderWithClient(<TrainingTab />);
    await screen.findByText("Basic life support");
    fireEvent.change(screen.getByLabelText("Filter by status"), {
      target: { value: "needs_renewal" },
    });
    await waitFor(() =>
      expect(
        calls.some((c) => c.pathname === "/api/ngo/training-records/expiring/")
      ).toBe(true)
    );
    // The expiring list has no withdrawn records to show.
    expect(
      (screen.getByLabelText("Filter by state") as HTMLSelectElement).disabled
    ).toBe(true);
    expect(await screen.findByText(/already expired are listed/)).toBeTruthy();
    await waitFor(() =>
      expect(screen.queryByText("Midwifery refresher")).toBeNull()
    );
  });

  it("adds a record for a crew member", async () => {
    const { calls } = stubNgoApi({
      ...ROUTES,
      "POST /api/ngo/training-records/": { status: 201, body: EXPIRING },
    });
    renderWithClient(<TrainingTab />);
    await screen.findByText("Basic life support");
    fireEvent.click(screen.getByRole("button", { name: "Add a record" }));
    const holder = screen.getByLabelText("Who holds it") as HTMLSelectElement;
    await waitFor(() =>
      expect(
        within(holder).getByRole("option", { name: "Sana Malik" })
      ).toBeTruthy()
    );
    // Someone whose account is switched off is not offered.
    expect(within(holder).queryByRole("option", { name: /Gone/ })).toBeNull();
    fireEvent.change(holder, { target: { value: "crew:k2" } });
    fireEvent.change(screen.getByLabelText("Course"), {
      target: { value: "  First aid " },
    });
    fireEvent.change(screen.getByLabelText("Completed on"), {
      target: { value: "2026-11-01" },
    });
    fireEvent.change(
      screen.getByLabelText("Expires on (leave empty if it does not expire)"),
      { target: { value: "2028-11-01" } }
    );
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(calls.some((c) => c.method === "POST")).toBe(true)
    );
    expect(calls.find((c) => c.method === "POST")!.body).toEqual({
      crew_member: "k2",
      user: null,
      course: "First aid",
      provider: "",
      certificate_number: "",
      completed_on: "2026-11-01",
      expires_on: "2028-11-01",
      note: "",
    });
  });

  it("names a team account as the holder when one is chosen, and no expiry when left empty", async () => {
    const { calls } = stubNgoApi({
      ...ROUTES,
      "POST /api/ngo/training-records/": { status: 201, body: OWN },
    });
    renderWithClient(<TrainingTab />);
    await screen.findByText("Basic life support");
    fireEvent.click(screen.getByRole("button", { name: "Add a record" }));
    await screen.findByRole("option", { name: "Nadia Rauf" });
    fireEvent.change(screen.getByLabelText("Who holds it"), {
      target: { value: "user:u-1" },
    });
    fireEvent.change(screen.getByLabelText("Course"), {
      target: { value: "Safeguarding" },
    });
    fireEvent.change(screen.getByLabelText("Completed on"), {
      target: { value: "2026-10-01" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(calls.some((c) => c.method === "POST")).toBe(true)
    );
    expect(calls.find((c) => c.method === "POST")!.body).toMatchObject({
      crew_member: null,
      user: "u-1",
      expires_on: null,
    });
  });

  it("shows the server's refusal of a date it will not accept", async () => {
    stubNgoApi({
      ...ROUTES,
      "POST /api/ngo/training-records/": {
        status: 400,
        body: {
          detail: "A certificate expires after it was earned.",
          code: "invalid_dates",
          expires_on: ["A certificate expires after it was earned."],
        },
      },
    });
    renderWithClient(<TrainingTab />);
    await screen.findByText("Basic life support");
    fireEvent.click(screen.getByRole("button", { name: "Add a record" }));
    await screen.findByRole("option", { name: "Sana Malik" });
    fireEvent.change(screen.getByLabelText("Who holds it"), {
      target: { value: "crew:k2" },
    });
    fireEvent.change(screen.getByLabelText("Course"), {
      target: { value: "First aid" },
    });
    fireEvent.change(screen.getByLabelText("Completed on"), {
      target: { value: "2026-11-01" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(
      await screen.findByText("A certificate expires after it was earned.")
    ).toBeTruthy();
  });

  it("lets a colleague check a certificate but never the holder's own", async () => {
    const { calls } = stubNgoApi({
      ...ROUTES,
      "POST /api/ngo/training-records/t1/verify/": {
        body: { ...EXPIRING, verified: true },
      },
    });
    renderWithClient(<TrainingTab />);
    await screen.findByText("Basic life support");
    // The holder's own certificate waits for a colleague.
    expect(
      await screen.findByText("A colleague checks your certificate")
    ).toBeTruthy();
    expect(
      screen.queryByRole("button", {
        name: "Mark Midwifery refresher of Nadia Rauf as checked",
      })
    ).toBeNull();
    // An already-checked one has nothing left to mark.
    expect(
      screen.queryByRole("button", {
        name: /Mark Neonatal resuscitation .* as checked/,
      })
    ).toBeNull();
    fireEvent.click(
      screen.getByRole("button", {
        name: "Mark Basic life support of Imran Khan as checked",
      })
    );
    await waitFor(() =>
      expect(calls.some((c) => c.path.endsWith("/t1/verify/"))).toBe(true)
    );
  });

  it("shows the server's answer when it refuses a check", async () => {
    stubNgoApi({
      ...ROUTES,
      "POST /api/ngo/training-records/t1/verify/": {
        status: 403,
        body: {
          detail: "Someone other than the holder verifies a certificate.",
          code: "own_record",
        },
      },
    });
    renderWithClient(<TrainingTab />);
    fireEvent.click(
      await screen.findByRole("button", {
        name: "Mark Basic life support of Imran Khan as checked",
      })
    );
    expect(
      await screen.findByText(
        "Someone other than the holder verifies a certificate."
      )
    ).toBeTruthy();
  });

  it("edits what was certified, without changing the holder", async () => {
    const { calls } = stubNgoApi({
      ...ROUTES,
      "PATCH /api/ngo/training-records/t1/": { body: EXPIRING },
    });
    renderWithClient(<TrainingTab />);
    fireEvent.click(
      await screen.findByRole("button", {
        name: "Edit Basic life support of Imran Khan",
      })
    );
    expect(
      (screen.getByLabelText("Who holds it") as HTMLSelectElement).disabled
    ).toBe(true);
    expect(screen.getByText(/clears the verification/)).toBeTruthy();
    fireEvent.change(
      screen.getByLabelText("Expires on (leave empty if it does not expire)"),
      { target: { value: "2028-12-18" } }
    );
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(calls.some((c) => c.method === "PATCH")).toBe(true)
    );
    const body = calls.find((c) => c.method === "PATCH")!.body as Record<
      string,
      unknown
    >;
    expect(body).toMatchObject({
      course: "Basic life support",
      completed_on: "2025-12-01",
      expires_on: "2028-12-18",
    });
    expect(body).not.toHaveProperty("crew_member");
    expect(body).not.toHaveProperty("user");
  });

  it("withdraws a record only with a reason", async () => {
    const { calls } = stubNgoApi({
      ...ROUTES,
      "POST /api/ngo/training-records/t1/withdraw/": {
        body: { ...EXPIRING, is_active: false },
      },
    });
    renderWithClient(<TrainingTab />);
    fireEvent.click(
      await screen.findByRole("button", {
        name: "Withdraw Basic life support of Imran Khan",
      })
    );
    const confirm = screen.getByRole("button", {
      name: "Confirm",
    }) as HTMLButtonElement;
    expect(confirm.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("Why is it withdrawn?"), {
      target: { value: "  Entered twice " },
    });
    fireEvent.click(confirm);
    await waitFor(() =>
      expect(calls.some((c) => c.path.endsWith("/withdraw/"))).toBe(true)
    );
    expect(calls.find((c) => c.path.endsWith("/withdraw/"))!.body).toEqual({
      reason: "Entered twice",
    });
  });

  it("shows a withdrawn record with its reason and no actions", async () => {
    stubNgoApi({
      ...ROUTES,
      "GET /api/ngo/training-records/": {
        body: page([
          { ...EXPIRING, is_active: false, withdrawn_reason: "Entered twice" },
        ]),
      },
    });
    renderWithClient(<TrainingTab />);
    expect(await screen.findByText("Withdrawn: Entered twice")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /^Edit / })).toBeNull();
  });
});
