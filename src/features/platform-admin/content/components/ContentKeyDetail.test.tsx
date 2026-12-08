import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import {
  page,
  stubNgoApi,
  type StubRoute,
} from "@/features/ngo/testing/stubNgoApi";
import type { ContentVersion } from "@/features/platform-admin/content/types";
import {
  DETAIL_EMAIL,
  EMAIL_DEFAULT,
  EMAIL_KEY,
  EMAIL_KEY_LOCKED,
  KINDS,
  version,
} from "@/features/platform-admin/testing/content";

import { ContentKeyDetail } from "./ContentKeyDetail";

resetNgoTestState();

const ROOT = "/api/platform-admin/content/";
const BASE = `${ROOT}email_template/staff_invitation`;

const keysBody = (type: string) => ({
  type,
  label: "Email wording",
  count: 2,
  results: [EMAIL_KEY, EMAIL_KEY_LOCKED],
});

/** The reads every screen of this key makes, plus whatever a test adds. */
const stubs = (
  versions: ContentVersion[],
  extra: Record<string, StubRoute> = {}
): Record<string, StubRoute> => ({
  [`GET ${ROOT}`]: (req) => ({
    body: req.search.get("type")
      ? keysBody(req.search.get("type")!)
      : { count: KINDS.length, results: KINDS },
  }),
  [`GET ${BASE}/`]: { body: DETAIL_EMAIL },
  [`GET ${BASE}/versions/`]: { body: page(versions) },
  ...extra,
});

const renderKey = () =>
  renderWithClient(
    <ContentKeyDetail type="email_template" keyName="staff_invitation" />
  );

const rowOf = (n: number) =>
  screen.getByText(`Version ${n}`).closest(".mc-row") as HTMLElement;

const posts = (calls: { method: string }[]) =>
  calls.filter(
    (c) => c.method === "POST" || c.method === "PATCH"
  ) as unknown as {
    method: string;
    pathname: string;
    body: Record<string, unknown>;
  }[];

const DRAFT = version({
  id: "v1",
  number: 1,
  status: "draft",
  note: "Shorter.",
});
const SUBMITTED = version({
  id: "v2",
  number: 2,
  status: "submitted",
  submitted_at: "2026-12-04T10:00:00Z",
  submitted_by: { id: "pa1", email: "r@m.test", name: "Root Admin" },
});
const APPROVED = version({ id: "v3", number: 3, status: "approved" });
const PUBLISHED = version({ id: "v4", number: 4, status: "published" });
const RETIRED = version({ id: "v5", number: 5, status: "retired" });
const REJECTED = version({
  id: "v6",
  number: 6,
  status: "rejected",
  rejection_reason: "Needs the {link} slot.",
});

describe("content key page", () => {
  it("shows the built-in text, what is served, and only the steps a version can take", async () => {
    stubNgoApi(
      stubs([DRAFT, SUBMITTED, APPROVED, PUBLISHED, RETIRED, REJECTED])
    );
    renderKey();

    expect(
      await screen.findByRole("heading", { name: "Staff invitation" })
    ).toBeTruthy();
    expect(screen.getByText("The built-in text is shown")).toBeTruthy();
    // Both cards show the text (it is the built-in one that is served).
    expect(screen.getAllByText("Your MomCare account is ready")).toHaveLength(
      2
    );

    const buttons = (n: number) =>
      within(rowOf(n))
        .getAllByRole("button")
        .map((b) => b.textContent)
        .filter((t) => t !== "Show wording");
    expect(buttons(1)).toEqual(["Preview", "Edit", "Submit", "Reject"]);
    expect(buttons(2)).toEqual(["Preview", "Approve", "Reject"]);
    expect(buttons(3)).toEqual(["Preview", "Publish"]);
    expect(buttons(4)).toEqual(["Preview", "Retire"]);
    expect(buttons(5)).toEqual(["Preview", "Publish again"]);
    expect(buttons(6)).toEqual(["Preview"]);
    expect(
      within(rowOf(6)).getByText(/Rejected because: Needs the \{link\} slot\./)
    ).toBeTruthy();
    expect(within(rowOf(1)).getByText(/Note: Shorter\./)).toBeTruthy();
  });

  it("writes a new draft that sends only the field that changed", async () => {
    const { calls } = stubNgoApi(
      stubs([], {
        [`POST ${BASE}/versions/`]: {
          status: 201,
          body: version({ id: "v9", number: 9, status: "draft" }),
        },
      })
    );
    renderKey();
    fireEvent.click(
      await screen.findByRole("button", { name: "Write a new version" })
    );
    const dialog = await screen.findByRole("dialog");

    // The slots are explained, the required one marked, and the built-in text is the start.
    expect(within(dialog).getByText(/\{link\} \(required\)/)).toBeTruthy();
    expect(
      (within(dialog).getByLabelText("Subject") as HTMLInputElement).value
    ).toBe(EMAIL_DEFAULT.subject);

    fireEvent.click(
      within(dialog).getByRole("button", { name: "Save as draft" })
    );
    expect(
      await within(dialog).findByText("Change something first.")
    ).toBeTruthy();
    expect(posts(calls)).toHaveLength(0);

    fireEvent.change(within(dialog).getByLabelText("Subject"), {
      target: { value: " Activate your account " },
    });
    fireEvent.change(within(dialog).getByLabelText("Note"), {
      target: { value: "Plainer." },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Save as draft" })
    );

    expect(await screen.findByText(/Draft 9 saved/)).toBeTruthy();
    expect(posts(calls)[0].body).toEqual({
      payload: { subject: "Activate your account" },
      note: "Plainer.",
    });
  });

  it("shows the server's per-field problems beside the fields", async () => {
    stubNgoApi(
      stubs([], {
        [`POST ${BASE}/versions/`]: {
          status: 400,
          body: { body: ["The required {link} slot is missing."] },
        },
      })
    );
    renderKey();
    fireEvent.click(
      await screen.findByRole("button", { name: "Write a new version" })
    );
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText("Message"), {
      target: { value: "No link here" },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Save as draft" })
    );

    expect(
      await within(dialog).findByText("The required {link} slot is missing.")
    ).toBeTruthy();
    expect(within(dialog).getByRole("alert").textContent).toMatch(
      /another look/
    );
  });

  it("edits a draft with the changed fields", async () => {
    const { calls } = stubNgoApi(
      stubs([DRAFT], {
        [`PATCH ${BASE}/versions/v1/`]: { body: DRAFT },
      })
    );
    renderKey();
    fireEvent.click(await screen.findByRole("button", { name: "Edit" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText("Message"), {
      target: { value: "Hello {first_name}, open {link}" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Save draft" }));

    expect(await screen.findByText(/Draft 1 saved/)).toBeTruthy();
    expect(posts(calls)[0]).toMatchObject({
      method: "PATCH",
      body: {
        payload: { body: "Hello {first_name}, open {link}" },
        note: "Shorter.",
      },
    });
  });

  it("says what submitting does before it is sent", async () => {
    const { calls } = stubNgoApi(
      stubs([DRAFT], {
        [`POST ${BASE}/versions/v1/submit/`]: {
          body: { ...DRAFT, status: "submitted" },
        },
      })
    );
    renderKey();
    fireEvent.click(await screen.findByRole("button", { name: "Submit" }));
    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByText(/wording is fixed and cannot be edited/)
    ).toBeTruthy();
    expect(posts(calls)).toHaveLength(0);
    fireEvent.click(within(dialog).getByRole("button", { name: "Submit" }));

    expect(
      await screen.findByText("Version 1 submitted. It now waits for approval.")
    ).toBeTruthy();
    expect(posts(calls)[0].pathname).toBe(`${BASE}/versions/v1/submit/`);
  });

  it("approves straight away, and shows why the server refused it", async () => {
    stubNgoApi(
      stubs([SUBMITTED], {
        [`POST ${BASE}/versions/v2/approve/`]: {
          status: 403,
          body: {
            detail: "Another administrator has to approve this.",
            code: "second_approver_required",
          },
        },
      })
    );
    renderKey();
    fireEvent.click(await screen.findByRole("button", { name: "Approve" }));
    expect(
      await screen.findByText("Another administrator has to approve this.")
    ).toBeTruthy();
  });

  it("states the effect of publishing and of retiring before doing either", async () => {
    const { calls } = stubNgoApi(
      stubs([APPROVED, PUBLISHED], {
        [`POST ${BASE}/versions/v3/publish/`]: {
          body: { ...APPROVED, status: "published" },
        },
        [`POST ${BASE}/versions/v4/retire/`]: {
          body: { ...PUBLISHED, status: "retired" },
        },
      })
    );
    renderKey();

    await screen.findByText("Version 3");
    fireEvent.click(within(rowOf(3)).getByRole("button", { name: "Publish" }));
    let dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText(/replaces the live version/)).toBeTruthy();
    fireEvent.click(within(dialog).getByRole("button", { name: "Publish" }));
    expect(await screen.findByText("Version 3 is live.")).toBeTruthy();

    fireEvent.click(within(rowOf(4)).getByRole("button", { name: "Retire" }));
    dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByText(/built-in text is shown again/)
    ).toBeTruthy();
    fireEvent.click(within(dialog).getByRole("button", { name: "Retire" }));
    expect(await screen.findByText("Version 4 retired.")).toBeTruthy();
    expect(posts(calls).map((c) => c.pathname)).toEqual([
      `${BASE}/versions/v3/publish/`,
      `${BASE}/versions/v4/retire/`,
    ]);
  });

  it("rejects only with a reason", async () => {
    const { calls } = stubNgoApi(
      stubs([DRAFT], {
        [`POST ${BASE}/versions/v1/reject/`]: {
          body: { ...DRAFT, status: "rejected" },
        },
      })
    );
    renderKey();
    fireEvent.click(await screen.findByRole("button", { name: "Reject" }));
    const dialog = await screen.findByRole("dialog");
    const confirm = within(dialog).getByRole("button", {
      name: "Reject",
    }) as HTMLButtonElement;
    expect(confirm.disabled).toBe(true);
    fireEvent.change(within(dialog).getByLabelText(/reason/i), {
      target: { value: " Needs a named source. " },
    });
    fireEvent.click(confirm);

    expect(await screen.findByText("Version 1 rejected.")).toBeTruthy();
    expect(posts(calls)[0].body).toEqual({ reason: "Needs a named source." });
  });

  it("previews as the server renders it, with the sample values", async () => {
    const { calls } = stubNgoApi(
      stubs([DRAFT], {
        [`POST ${BASE}/versions/v1/preview/`]: {
          body: {
            id: "v1",
            type: "email_template",
            key: "staff_invitation",
            language: "en",
            rendered: {
              subject: "Your MomCare account for Noor Hospital is ready",
              body: "Hello Sara, open https://example.test/x",
              sample_context: {
                first_name: "Sara",
                hospital_name: "Noor Hospital",
              },
              placeholders: { first_name: "name" },
              required_placeholders: ["link"],
            },
          },
        },
      })
    );
    renderKey();
    fireEvent.click(await screen.findByRole("button", { name: "Preview" }));
    const dialog = await screen.findByRole("dialog");

    expect(
      await within(dialog).findByText(
        "Your MomCare account for Noor Hospital is ready"
      )
    ).toBeTruthy();
    expect(
      within(dialog).getByText(
        /first_name = Sara, hospital_name = Noor Hospital/
      )
    ).toBeTruthy();
    // Only the rendered text is shown, not the bookkeeping.
    expect(within(dialog).queryByText("Required placeholders")).toBeNull();
    expect(posts(calls)[0].body).toEqual({ language: "en" });
  });

  it("says when the content does not exist", async () => {
    stubNgoApi({
      [`GET ${ROOT}`]: (req) => ({
        body: req.search.get("type")
          ? keysBody("email_template")
          : { count: KINDS.length, results: KINDS },
      }),
      [`GET ${BASE}/`]: {
        status: 404,
        body: { detail: "Locked.", code: "locked" },
      },
      [`GET ${BASE}/versions/`]: { body: page([]) },
    });
    renderKey();
    expect(await screen.findByText("Nothing here yet")).toBeTruthy();
    await waitFor(() => expect(screen.queryByText("Preview")).toBeNull());
  });
});
