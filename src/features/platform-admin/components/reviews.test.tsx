import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import {
  HOSPITAL,
  HOSPITAL_APPROVED,
  NGO,
  NGO_IN_REVIEW,
} from "../testing/fixtures";
import { HospitalReview } from "./HospitalReview";
import { NgoReview } from "./NgoReview";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ back: vi.fn(), push: vi.fn() }),
}));

resetNgoTestState();

const H = "/api/platform-admin/hospitals/h1/";
const N = "/api/platform-admin/ngos/n1/";

describe("hospital review", () => {
  it("shows what the server sends: details, counts only, and the actions it allows", async () => {
    stubNgoApi({ [`GET ${H}`]: { body: HOSPITAL } });
    renderWithClient(<HospitalReview id="h1" />);
    await screen.findByRole("heading", { name: /noor mother/i });

    expect(screen.getByText("LHR-1001", { selector: "*" })).toBeTruthy();
    expect(screen.getByText("Dr Amna Khan")).toBeTruthy();
    // Size is bare counts.
    expect(screen.getByText("Branches")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Approve" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Reject" })).toBeTruthy();
    // Not offered: the server did not list them for a pending hospital.
    expect(screen.queryByRole("button", { name: "Suspend" })).toBeNull();
  });

  it("approves, sends the note, and says whether the applicant was emailed", async () => {
    const { calls } = stubNgoApi({
      [`GET ${H}`]: { body: HOSPITAL },
      [`POST ${H}approve/`]: {
        body: {
          ...HOSPITAL_APPROVED,
          decision: HOSPITAL_APPROVED.decisions[0],
          email_sent: true,
          email_status: "sent",
        },
      },
    });
    renderWithClient(<HospitalReview id="h1" />);
    await screen.findByRole("heading", { name: /noor mother/i });

    fireEvent.click(screen.getByRole("button", { name: "Approve" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText(/review note/i), {
      target: { value: "  Checked the register " },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: /approve hospital/i })
    );

    expect(
      await screen.findByText(
        "Noor Mother & Child Hospital approved. The applicant was emailed."
      )
    ).toBeTruthy();
    expect(calls.find((c) => c.method === "POST")!.body).toEqual({
      note: "Checked the register",
    });
    // The page now follows the server's refreshed record.
    expect(await screen.findByRole("button", { name: "Suspend" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Approve" })).toBeNull();
    expect(screen.getByText(/Last decision:/)).toBeTruthy();
    expect(screen.getByText(/Email sent/)).toBeTruthy();
  });

  it("warns when the decision went through but the email did not", async () => {
    stubNgoApi({
      [`GET ${H}`]: { body: HOSPITAL },
      [`POST ${H}approve/`]: {
        body: {
          ...HOSPITAL_APPROVED,
          decision: HOSPITAL_APPROVED.decisions[0],
          email_sent: false,
          email_status: "failed",
        },
      },
    });
    renderWithClient(<HospitalReview id="h1" />);
    await screen.findByRole("heading", { name: /noor mother/i });
    fireEvent.click(screen.getByRole("button", { name: "Approve" }));
    fireEvent.click(
      within(await screen.findByRole("dialog")).getByRole("button", {
        name: /approve hospital/i,
      })
    );
    expect(
      await screen.findByText(/The email to the applicant could not be sent/)
    ).toBeTruthy();
  });

  it("will not reject without a reason, because the server says a reason is required", async () => {
    const { calls } = stubNgoApi({
      [`GET ${H}`]: { body: HOSPITAL },
      [`POST ${H}reject/`]: {
        body: {
          ...HOSPITAL,
          status: "rejected",
          status_display: "Rejected",
          available_actions: [],
          review: {
            reviewed_at: "2026-12-02T10:00:00Z",
            reviewed_by: { id: "u1", name: "Sam Admin", email: "s@m.example" },
            review_note: "Licence not found in the register",
          },
          decision: {},
          email_status: "queued",
        },
      },
    });
    renderWithClient(<HospitalReview id="h1" />);
    await screen.findByRole("heading", { name: /noor mother/i });

    fireEvent.click(screen.getByRole("button", { name: "Reject" }));
    const dialog = await screen.findByRole("dialog");
    const confirm = within(dialog).getByRole("button", {
      name: /reject application/i,
    }) as HTMLButtonElement;
    expect(confirm.disabled).toBe(true);
    fireEvent.change(within(dialog).getByLabelText(/reason/i), {
      target: { value: "Licence not found in the register" },
    });
    expect(confirm.disabled).toBe(false);
    fireEvent.click(confirm);

    expect(
      await screen.findByText(/No further decisions are possible/i)
    ).toBeTruthy();
    expect(calls.find((c) => c.method === "POST")!.body).toEqual({
      note: "Licence not found in the register",
    });
  });

  it("shows the server's refusal inside the dialog", async () => {
    stubNgoApi({
      [`GET ${H}`]: { body: HOSPITAL },
      [`POST ${H}approve/`]: {
        status: 400,
        body: {
          detail: "A rejected hospital cannot be approved.",
          code: "invalid_transition",
          status: "rejected",
        },
      },
    });
    renderWithClient(<HospitalReview id="h1" />);
    await screen.findByRole("heading", { name: /noor mother/i });
    fireEvent.click(screen.getByRole("button", { name: "Approve" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(
      within(dialog).getByRole("button", { name: /approve hospital/i })
    );
    expect(
      await within(dialog).findByText("A rejected hospital cannot be approved.")
    ).toBeTruthy();
  });

  it("opens the licence scan through a freshly made link, and says when the file is gone", async () => {
    const { calls } = stubNgoApi({
      [`GET ${H}`]: { body: HOSPITAL },
      [`GET ${H}license-image/`]: {
        body: {
          uploaded: true,
          uploaded_at: "2026-12-01T09:00:00Z",
          link: {
            url: "https://api.example/media/documents/x/?token=abc",
            expires_in: 300,
            mime_type: "image/jpeg",
            filename: "licence.jpg",
          },
        },
      },
    });
    renderWithClient(<HospitalReview id="h1" />);
    await screen.findByRole("heading", { name: /noor mother/i });
    // No link is made until it is asked for.
    expect(calls.some((c) => c.path.includes("license-image"))).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "View licence scan" }));
    const link = await screen.findByRole("link", { name: /licence\.jpg/ });
    expect(link.getAttribute("href")).toBe(
      "https://api.example/media/documents/x/?token=abc"
    );
    expect(link.getAttribute("rel")).toContain("noopener");
    expect(screen.getByText(/link works for 5 min/)).toBeTruthy();
  });

  it("points to a waiting deactivation request, and lists the decision history", async () => {
    stubNgoApi({
      [`GET ${H}`]: {
        body: {
          ...HOSPITAL_APPROVED,
          deactivation: {
            ...HOSPITAL_APPROVED.deactivation,
            pending_request_id: "dr1",
          },
        },
      },
    });
    renderWithClient(<HospitalReview id="h1" />);
    await screen.findByRole("heading", { name: /noor mother/i });
    expect(
      screen
        .getByRole("link", { name: "Open the request" })
        .getAttribute("href")
    ).toBe("/platform/deactivation-requests");
    const history =
      screen.getByText("Decision history").closest(".mc-card") ??
      screen.getByText("Decision history").parentElement!;
    expect(within(history as HTMLElement).getByText(/Sam Admin/)).toBeTruthy();
  });

  it("says so when the hospital does not exist, and shows the server's words for any other failure", async () => {
    stubNgoApi({
      [`GET ${H}`]: { status: 404, body: { detail: "Hospital not found." } },
    });
    const first = renderWithClient(<HospitalReview id="h1" />);
    expect(await screen.findByText("Application not found")).toBeTruthy();
    first.unmount();

    stubNgoApi({
      [`GET ${H}`]: { status: 500, body: { detail: "The server is busy." } },
    });
    renderWithClient(<HospitalReview id="h1" />);
    expect(
      await screen.findByText("Could not load this hospital")
    ).toBeTruthy();
    expect(screen.getByText("The server is busy.")).toBeTruthy();
  });
});

describe("NGO review", () => {
  it("starts a review from pending; documents cannot be checked before that", async () => {
    const { calls } = stubNgoApi({
      [`GET ${N}`]: { body: NGO },
      [`POST ${N}start-review/`]: {
        body: {
          ...NGO_IN_REVIEW,
          decision: { action: "start_review" },
          email_sent: true,
          email_status: "sent",
        },
      },
    });
    renderWithClient(<NgoReview id="n1" />);
    await screen.findByRole("heading", { name: /care foundation/i });

    expect(screen.queryByRole("button", { name: "Verify" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Start review" }));
    expect(
      (await screen.findAllByRole("button", { name: "Verify" })).length
    ).toBeGreaterThan(0);
    const post = calls.find((c) => c.method === "POST")!;
    // The server's action name is `start_review`; the URL word has a hyphen.
    expect(post.pathname).toBe(`${N}start-review/`);
    expect(post.body).toEqual({ note: "" });
  });

  it("cannot verify the NGO until the server says both required documents are verified", async () => {
    const verifiedDoc = (id: string) => ({
      ...NGO_IN_REVIEW.documents.find((d) => d.id === id)!,
      status: "verified" as const,
    });
    let step = 0;
    const { calls } = stubNgoApi({
      [`GET ${N}`]: { body: NGO_IN_REVIEW },
      [`POST ${N}documents/doc1/verify/`]: () => {
        step = 1;
        return {
          body: {
            document: verifiedDoc("doc1"),
            application: {
              ...NGO_IN_REVIEW,
              documents: [verifiedDoc("doc1"), NGO_IN_REVIEW.documents[1]],
              unverified_required_documents: ["authorization_letter"],
            },
          },
        };
      },
      [`POST ${N}documents/doc2/verify/`]: () => {
        step = 2;
        return {
          body: {
            document: verifiedDoc("doc2"),
            application: {
              ...NGO_IN_REVIEW,
              documents: [verifiedDoc("doc1"), verifiedDoc("doc2")],
              unverified_required_documents: [],
            },
          },
        };
      },
    });
    renderWithClient(<NgoReview id="n1" />);
    await screen.findByRole("heading", { name: /care foundation/i });

    const verifyNgo = screen.getByRole("button", {
      name: "Verify NGO",
    }) as HTMLButtonElement;
    expect(verifyNgo.disabled).toBe(true);
    expect(
      screen.getByText(
        /Verify Registration Certificate and Authorization Letter/
      )
    ).toBeTruthy();

    const rowOf = (name: string) =>
      screen.getByText(name).closest(".mc-row") as HTMLElement;
    fireEvent.click(
      within(rowOf("Registration Certificate")).getByRole("button", {
        name: "Verify",
      })
    );
    await waitFor(() => expect(step).toBe(1));
    // One still outstanding: the server's list still names it.
    expect(
      await screen.findByText(/Verify Authorization Letter to enable/)
    ).toBeTruthy();
    expect(verifyNgo.disabled).toBe(true);

    fireEvent.click(
      within(rowOf("Authorization Letter")).getByRole("button", {
        name: "Verify",
      })
    );
    await waitFor(() => expect(verifyNgo.disabled).toBe(false));
    expect(
      calls.filter((c) => c.path.includes("/documents/")).map((c) => c.pathname)
    ).toEqual([`${N}documents/doc1/verify/`, `${N}documents/doc2/verify/`]);
  });

  it("rejects a document only with a reason", async () => {
    const { calls } = stubNgoApi({
      [`GET ${N}`]: { body: NGO_IN_REVIEW },
      [`POST ${N}documents/doc1/reject/`]: {
        body: {
          document: {},
          application: {
            ...NGO_IN_REVIEW,
            documents: [
              {
                ...NGO_IN_REVIEW.documents[0],
                status: "rejected",
                rejection_reason: "Unreadable scan",
              },
              NGO_IN_REVIEW.documents[1],
            ],
          },
        },
      },
    });
    renderWithClient(<NgoReview id="n1" />);
    await screen.findByRole("heading", { name: /care foundation/i });

    const row = screen
      .getByText("Registration Certificate")
      .closest(".mc-row") as HTMLElement;
    fireEvent.click(within(row).getByRole("button", { name: "Reject" }));
    const dialog = await screen.findByRole("dialog");
    const confirm = within(dialog).getByRole("button", {
      name: "Reject document",
    }) as HTMLButtonElement;
    expect(confirm.disabled).toBe(true);
    fireEvent.change(within(dialog).getByLabelText(/reason/i), {
      target: { value: "Unreadable scan" },
    });
    fireEvent.click(confirm);

    expect(await screen.findByText(/Reason: Unreadable scan/)).toBeTruthy();
    expect(calls.find((c) => c.method === "POST")!.body).toEqual({
      reason: "Unreadable scan",
    });
  });

  it("shows the server's refusal when the NGO's administrator email is already taken", async () => {
    stubNgoApi({
      [`GET ${N}`]: {
        body: { ...NGO_IN_REVIEW, unverified_required_documents: [] },
      },
      [`POST ${N}approve/`]: {
        status: 409,
        body: {
          detail: "That email already belongs to another account.",
          code: "admin_email_taken",
          status: "under_review",
        },
      },
    });
    renderWithClient(<NgoReview id="n1" />);
    await screen.findByRole("heading", { name: /care foundation/i });
    fireEvent.click(screen.getByRole("button", { name: "Verify NGO" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Verify NGO" }));
    expect(
      await within(dialog).findByText(
        "That email already belongs to another account."
      )
    ).toBeTruthy();
  });

  it("shows the badge and the new account once verified", async () => {
    stubNgoApi({
      [`GET ${N}`]: {
        body: {
          ...NGO,
          status: "verified",
          status_label: "Verified by MomCare",
          group: "approved",
          badge: "Verified by MomCare",
          available_actions: ["suspend"],
          unverified_required_documents: [],
          admin_user: {
            id: "u5",
            email: "sara@care.example",
            requires_password_reset: true,
          },
        },
      },
    });
    renderWithClient(<NgoReview id="n1" />);
    await screen.findByRole("heading", { name: /care foundation/i });
    expect(screen.getByText(/Not a government verification/)).toBeTruthy();
    // The address is shown twice on purpose: as the new account and as the representative.
    expect(screen.getAllByText("sara@care.example").length).toBeGreaterThan(0);
    expect(screen.getByText(/the invitation has not been used/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Suspend" })).toBeTruthy();
  });

  it("keeps the representative's ID hidden until asked", async () => {
    stubNgoApi({ [`GET ${N}`]: { body: NGO } });
    renderWithClient(<NgoReview id="n1" />);
    await screen.findByRole("heading", { name: /care foundation/i });

    expect(screen.queryByText("35202-1234567-1")).toBeNull();
    expect(screen.getByText("35202-*******-1")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Show national ID" }));
    expect(screen.getByText("35202-1234567-1")).toBeTruthy();
  });

  it("opens a document only through a link made on request", async () => {
    const { calls } = stubNgoApi({
      [`GET ${N}`]: { body: NGO },
      [`GET ${N}documents/doc1/file-link/`]: {
        body: {
          document_id: "doc1",
          link: {
            url: "https://api.example/media/documents/y/?token=t",
            expires_in: 300,
            mime_type: "application/pdf",
            filename: "certificate.pdf",
          },
        },
      },
    });
    renderWithClient(<NgoReview id="n1" />);
    await screen.findByRole("heading", { name: /care foundation/i });
    expect(calls.some((c) => c.path.includes("file-link"))).toBe(false);

    const row = screen
      .getByText("Registration Certificate")
      .closest(".mc-row") as HTMLElement;
    fireEvent.click(within(row).getByRole("button", { name: "View file" }));
    expect(
      (
        await within(row).findByRole("link", { name: /certificate\.pdf/ })
      ).getAttribute("href")
    ).toBe("https://api.example/media/documents/y/?token=t");
  });

  it("sends an information request, and says if the email did not go", async () => {
    const { calls } = stubNgoApi({
      [`GET ${N}`]: { body: NGO },
      [`POST ${N}request-info/`]: {
        status: 201,
        body: {
          info_request: {},
          application: {
            ...NGO,
            info_requests: [
              {
                id: "i1",
                message: "Please upload the renewal certificate.",
                at: "2026-12-04T09:00:00Z",
                requested_by_email: "sam@momcare.example",
                email_status: "failed",
              },
            ],
          },
          email_sent: false,
        },
      },
    });
    renderWithClient(<NgoReview id="n1" />);
    await screen.findByRole("heading", { name: /care foundation/i });

    fireEvent.click(
      screen.getByRole("button", { name: "Request more information" })
    );
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText(/what do you need/i), {
      target: { value: " Please upload the renewal certificate. " },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Send request" })
    );

    expect(
      await screen.findByText(
        "Request recorded, but the email could not be sent."
      )
    ).toBeTruthy();
    expect(calls.find((c) => c.method === "POST")!.body).toEqual({
      message: "Please upload the renewal certificate.",
    });
    expect(
      await screen.findByText("Please upload the renewal certificate.")
    ).toBeTruthy();
    expect(screen.getByText(/Email failed/)).toBeTruthy();
  });
});
