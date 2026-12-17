import { fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  ngoUser,
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";
import NgoTasksPage from "./page";

resetNgoTestState();

const TASK = {
  id: "t1",
  type: "low_battery",
  type_label: "Low battery",
  title: "Band MCB-0002 is low on battery",
  detail: "14% at last sync.",
  status: "open",
  due_at: "2026-12-01T00:00:00Z",
  is_overdue: true,
  band_id: "b2",
  band_serial: "MCB-0002",
  community_member: null,
  supply_item: null,
  training_record: null,
  assigned_to: null,
  completed_at: null,
  resolution_note: "",
  created_at: "2026-11-30T00:00:00Z",
};

/** Row actions sit in a menu: open the row's menu, then pick one. */
async function chooseAction(name: string) {
  fireEvent.click(await screen.findByRole("button", { name: /^Actions for/ }));
  fireEvent.click(await screen.findByRole("menuitem", { name }));
}

describe("NGO tasks page", () => {
  it("lists tasks with their subject, status and owner", async () => {
    stubNgoApi({
      "GET /api/auth/me/": { body: ngoUser() },
      "GET /api/ngo/tasks/": { body: page([TASK]) },
    });
    renderWithClient(<NgoTasksPage />);
    expect(await screen.findByText(TASK.title)).toBeTruthy();
    expect(screen.getByText("Band MCB-0002")).toBeTruthy();
    // "Overdue" and "Unassigned" are also filter buttons; the row shows them as text.
    const row = screen.getByText(TASK.title).closest("tr")!;
    expect(row.textContent).toContain("Overdue");
    expect(row.textContent).toContain("Unassigned");
  });

  it("asks the server for the chosen filter", async () => {
    const { calls } = stubNgoApi({
      "GET /api/auth/me/": { body: ngoUser() },
      "GET /api/ngo/tasks/": { body: page([]) },
    });
    renderWithClient(<NgoTasksPage />);
    await screen.findByText("No tasks here.");
    fireEvent.click(screen.getByRole("button", { name: "Unassigned" }));
    await waitFor(() =>
      expect(
        calls.some((c) => c.search.get("assigned_to") === "unassigned")
      ).toBe(true)
    );
  });

  it("takes an unassigned task for the signed-in member", async () => {
    const { calls } = stubNgoApi({
      "GET /api/auth/me/": { body: ngoUser() },
      "GET /api/ngo/tasks/": { body: page([TASK]) },
      "PATCH /api/ngo/tasks/t1/": {
        body: { ...TASK, assigned_to: { id: "u-1", name: "Nadia Rauf" } },
      },
    });
    renderWithClient(<NgoTasksPage />);
    await screen.findByText(TASK.title);
    await chooseAction("Take it");
    await waitFor(() =>
      expect(calls.find((c) => c.method === "PATCH")?.body).toEqual({
        assigned_to: "u-1",
      })
    );
  });

  it("completes a task with the note that was typed", async () => {
    const { calls } = stubNgoApi({
      "GET /api/auth/me/": { body: ngoUser() },
      "GET /api/ngo/tasks/": { body: page([TASK]) },
      "POST /api/ngo/tasks/t1/complete/": { body: { ...TASK, status: "done" } },
    });
    renderWithClient(<NgoTasksPage />);
    await screen.findByText(TASK.title);
    await chooseAction("Complete");
    fireEvent.change(screen.getByLabelText(/What was done/), {
      target: { value: "  Charged and returned " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Mark done" }));
    await waitFor(() =>
      expect(calls.find((c) => c.method === "POST")?.body).toEqual({
        note: "Charged and returned",
      })
    );
  });

  it("shows the server's refusal when a task belongs to someone else", async () => {
    stubNgoApi({
      "GET /api/auth/me/": { body: ngoUser("ngo_coordinator") },
      "GET /api/ngo/tasks/": { body: page([TASK]) },
      "PATCH /api/ngo/tasks/t1/": {
        status: 403,
        body: {
          detail: "This task is assigned to someone else.",
          code: "not_your_task",
        },
      },
    });
    renderWithClient(<NgoTasksPage />);
    await screen.findByText(TASK.title);
    await chooseAction("Start");
    expect(
      await screen.findByText("This task is assigned to someone else.")
    ).toBeTruthy();
  });

  it("offers a coordinator no Start or Complete on someone else's task; an admin keeps them (review batch 43)", async () => {
    const theirs = { ...TASK, assigned_to: { id: "u-9", name: "Sana Malik" } };
    stubNgoApi({
      "GET /api/auth/me/": { body: ngoUser("ngo_coordinator") },
      "GET /api/ngo/tasks/": { body: page([theirs]) },
    });
    const { unmount } = renderWithClient(<NgoTasksPage />);
    await screen.findByText(TASK.title);
    fireEvent.click(
      await screen.findByRole("button", { name: /^Actions for/ })
    );
    expect(screen.queryByRole("menuitem", { name: "Start" })).toBeNull();
    expect(screen.queryByRole("menuitem", { name: "Complete" })).toBeNull();
    unmount();
    resetNgoTestState();

    stubNgoApi({
      "GET /api/auth/me/": { body: ngoUser("ngo_admin") },
      "GET /api/ngo/tasks/": { body: page([theirs]) },
    });
    renderWithClient(<NgoTasksPage />);
    await chooseAction("Start");
  });
});
