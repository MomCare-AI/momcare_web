import { fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  ngoUser,
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";
import { ChecklistsTab } from "./ChecklistsTab";
import { SurveysTab } from "./SurveysTab";

resetNgoTestState();

const DRAFT = {
  id: "c1",
  name: "Antenatal home visit",
  description: "",
  phase: "antenatal",
  version: 1,
  status: "draft",
  items: [
    {
      code: "iron_tablets",
      label: "Is she taking iron tablets?",
      type: "yes_no",
      required: true,
    },
  ],
  published_at: null,
  retired_at: null,
  created_at: "2026-11-01T00:00:00Z",
  updated_at: "2026-11-01T00:00:00Z",
};
const PUBLISHED = { ...DRAFT, id: "c2", version: 2, status: "published" };

describe("Community: checklists", () => {
  it("creates a draft, making a code from each question", async () => {
    const { calls } = stubNgoApi({
      "GET /api/auth/me/": { body: ngoUser() },
      "GET /api/ngo/visit-checklists/": { body: page([]) },
      "POST /api/ngo/visit-checklists/": { status: 201, body: DRAFT },
    });
    renderWithClient(<ChecklistsTab />);
    fireEvent.click(
      await screen.findByRole("button", { name: "New checklist" })
    );
    fireEvent.change(screen.getByLabelText("Name"), {
      target: { value: "Antenatal home visit" },
    });
    fireEvent.change(screen.getByLabelText("Question 1"), {
      target: { value: "Is she taking iron tablets?" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add a question" }));
    fireEvent.change(screen.getByLabelText("Question 2"), {
      target: { value: "Blood pressure" },
    });
    fireEvent.change(screen.getByLabelText("Answer type 2"), {
      target: { value: "number" },
    });
    fireEvent.change(screen.getByLabelText("Lowest 2"), {
      target: { value: "60" },
    });
    fireEvent.change(screen.getByLabelText("Highest 2"), {
      target: { value: "250" },
    });
    fireEvent.change(screen.getByLabelText("Unit 2"), {
      target: { value: "mmHg" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save draft" }));
    await waitFor(() =>
      expect(calls.some((c) => c.method === "POST")).toBe(true)
    );
    expect(calls.find((c) => c.method === "POST")!.body).toEqual({
      name: "Antenatal home visit",
      description: "",
      phase: "any",
      items: [
        {
          code: "is_she_taking_iron_tablets",
          label: "Is she taking iron tablets?",
          type: "yes_no",
          required: false,
        },
        {
          code: "blood_pressure",
          label: "Blood pressure",
          type: "number",
          required: false,
          min: 60,
          max: 250,
          unit: "mmHg",
        },
      ],
    });
  });

  it("offers edit and publish on a draft, retire and a new version on a published one", async () => {
    stubNgoApi({
      "GET /api/auth/me/": { body: ngoUser() },
      "GET /api/ngo/visit-checklists/": { body: page([DRAFT, PUBLISHED]) },
    });
    renderWithClient(<ChecklistsTab />);
    await screen.findAllByText("Antenatal home visit");
    expect(screen.getByRole("button", { name: "Edit" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Publish" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "New version" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Retire" })).toBeTruthy();
    // Only a draft can be edited in place.
    expect(screen.getAllByRole("button", { name: "Edit" })).toHaveLength(1);
  });

  it("publishes a draft", async () => {
    const { calls } = stubNgoApi({
      "GET /api/auth/me/": { body: ngoUser() },
      "GET /api/ngo/visit-checklists/": { body: page([DRAFT]) },
      "POST /api/ngo/visit-checklists/c1/publish/": {
        body: { ...DRAFT, status: "published" },
      },
    });
    renderWithClient(<ChecklistsTab />);
    fireEvent.click(await screen.findByRole("button", { name: "Publish" }));
    await waitFor(() =>
      expect(calls.some((c) => c.pathname.endsWith("/publish/"))).toBe(true)
    );
  });

  it("keeps a published version's codes when a new version is made from it", async () => {
    const { calls } = stubNgoApi({
      "GET /api/auth/me/": { body: ngoUser() },
      "GET /api/ngo/visit-checklists/": { body: page([PUBLISHED]) },
      "POST /api/ngo/visit-checklists/": { status: 201, body: DRAFT },
    });
    renderWithClient(<ChecklistsTab />);
    fireEvent.click(await screen.findByRole("button", { name: "New version" }));
    fireEvent.change(screen.getByLabelText("Question 1"), {
      target: { value: "Is she taking her iron tablets daily?" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save draft" }));
    await waitFor(() =>
      expect(calls.some((c) => c.method === "POST")).toBe(true)
    );
    const body = calls.find((c) => c.method === "POST")!.body as {
      name: string;
      items: { code: string; label: string }[];
    };
    expect(body.name).toBe("Antenatal home visit");
    expect(body.items[0]).toMatchObject({
      code: "iron_tablets",
      label: "Is she taking her iron tablets daily?",
    });
  });

  it("opens the second checklist's own questions after the first's (review batch 46)", async () => {
    const OTHER = {
      ...PUBLISHED,
      id: "c3",
      name: "Postnatal home visit",
      items: [
        {
          code: "breastfeeding",
          label: "Is she breastfeeding?",
          type: "yes_no",
          required: true,
        },
      ],
    };
    stubNgoApi({
      "GET /api/auth/me/": { body: ngoUser() },
      "GET /api/ngo/visit-checklists/": { body: page([PUBLISHED, OTHER]) },
    });
    renderWithClient(<ChecklistsTab />);
    const buttons = await screen.findAllByRole("button", {
      name: "New version",
    });
    fireEvent.click(buttons[0]);
    expect(screen.getByDisplayValue("Antenatal home visit")).toBeTruthy();
    fireEvent.click(screen.getAllByRole("button", { name: "New version" })[1]);
    expect(
      await screen.findByDisplayValue("Postnatal home visit")
    ).toBeTruthy();
    expect(screen.queryByDisplayValue("Antenatal home visit")).toBeNull();
  });

  it("gives a coordinator the list and no way to change it", async () => {
    stubNgoApi({
      "GET /api/auth/me/": { body: ngoUser("ngo_coordinator") },
      "GET /api/ngo/visit-checklists/": { body: page([DRAFT, PUBLISHED]) },
    });
    renderWithClient(<ChecklistsTab />);
    await screen.findAllByText("Antenatal home visit");
    for (const name of [
      "New checklist",
      "Edit",
      "Publish",
      "Retire",
      "New version",
    ]) {
      expect(screen.queryByRole("button", { name })).toBeNull();
    }
  });

  it("shows the server's refusal in words", async () => {
    stubNgoApi({
      "GET /api/auth/me/": { body: ngoUser() },
      "GET /api/ngo/visit-checklists/": { body: page([DRAFT]) },
      "POST /api/ngo/visit-checklists/c1/publish/": {
        status: 409,
        body: { detail: "A checklist needs at least one item." },
      },
    });
    renderWithClient(<ChecklistsTab />);
    fireEvent.click(await screen.findByRole("button", { name: "Publish" }));
    expect(
      await screen.findByText("A checklist needs at least one item.")
    ).toBeTruthy();
  });
});

const SURVEY = {
  id: "s1",
  title: "How was the camp?",
  description: "",
  questions: [
    { code: "rating", text: "How was it?", type: "rating", required: true },
    { code: "comment", text: "Anything else?", type: "text", required: false },
  ],
  status: "open",
  audience: "all_members",
  programme: null,
  opened_at: "2026-12-01T00:00:00Z",
  closed_at: null,
  created_at: "2026-12-01T00:00:00Z",
  updated_at: "2026-12-01T00:00:00Z",
  responses: "<5",
};

const RESULTS = {
  survey: SURVEY,
  responses: "<5",
  questions: [
    {
      code: "rating",
      text: "How was it?",
      type: "rating",
      answered: "<5",
      counts: { "1": "<5", "5": 0 },
      mean: null,
    },
    {
      code: "comment",
      text: "Anything else?",
      type: "text",
      answered: "<5",
      texts: null,
    },
  ],
  suppression: "Counts of 1 to 4 people are shown as '<5'.",
  free_text: "Admin only.",
  anonymous: true,
};

describe("Community: surveys", () => {
  it("keeps '<5' as text and withholds written answers from a coordinator", async () => {
    stubNgoApi({
      "GET /api/auth/me/": { body: ngoUser("ngo_coordinator") },
      "GET /api/ngo/surveys/": { body: page([SURVEY]) },
      "GET /api/ngo/surveys/s1/results/": { body: RESULTS },
    });
    renderWithClient(<SurveysTab />);
    fireEvent.click(await screen.findByRole("button", { name: "Results" }));
    expect(
      await screen.findByText(
        "Written answers are shown to your administrator only."
      )
    ).toBeTruthy();
    expect(screen.getByText("Average: needs 5 or more answers")).toBeTruthy();
    expect(screen.getAllByText("<5").length).toBeGreaterThan(0);
    expect(screen.queryByRole("button", { name: "New survey" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
  });

  it("says why the average is hidden when enough people answered", async () => {
    stubNgoApi({
      "GET /api/auth/me/": { body: ngoUser("ngo_coordinator") },
      "GET /api/ngo/surveys/": { body: page([SURVEY]) },
      "GET /api/ngo/surveys/s1/results/": {
        body: {
          ...RESULTS,
          responses: 6,
          questions: [
            {
              code: "rating",
              text: "How was it?",
              type: "rating",
              answered: 6,
              counts: { "2": "<5", "5": "withheld" },
              mean: null,
            },
          ],
        },
      },
    });
    renderWithClient(<SurveysTab />);
    fireEvent.click(await screen.findByRole("button", { name: "Results" }));
    expect(
      await screen.findByText(
        "Average: hidden so that small groups can't be identified"
      )
    ).toBeTruthy();
    expect(screen.getByText("withheld")).toBeTruthy();
  });

  it("creates a survey with a choice question", async () => {
    const { calls } = stubNgoApi({
      "GET /api/auth/me/": { body: ngoUser() },
      "GET /api/ngo/surveys/": { body: page([]) },
      "GET /api/ngo/programmes/": { body: page([]) },
      "POST /api/ngo/surveys/": {
        status: 201,
        body: { ...SURVEY, status: "draft" },
      },
    });
    renderWithClient(<SurveysTab />);
    fireEvent.click(await screen.findByRole("button", { name: "New survey" }));
    fireEvent.change(screen.getByLabelText("Title"), {
      target: { value: "Camp feedback" },
    });
    fireEvent.change(screen.getByLabelText("Question 1"), {
      target: { value: "Which service helped most?" },
    });
    fireEvent.change(screen.getByLabelText("Answer type 1"), {
      target: { value: "choice" },
    });
    fireEvent.change(screen.getByLabelText("Choices 1"), {
      target: { value: "Blood pressure, Haemoglobin, Advice" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save draft" }));
    await waitFor(() =>
      expect(calls.some((c) => c.method === "POST")).toBe(true)
    );
    expect(calls.find((c) => c.method === "POST")!.body).toEqual({
      title: "Camp feedback",
      description: "",
      audience: "all_members",
      programme: null,
      questions: [
        {
          code: "which_service_helped_most",
          text: "Which service helped most?",
          type: "choice",
          required: false,
          choices: ["Blood pressure", "Haemoglobin", "Advice"],
        },
      ],
    });
  });

  it("opens a draft and closes an open survey", async () => {
    const { calls } = stubNgoApi({
      "GET /api/auth/me/": { body: ngoUser() },
      "GET /api/ngo/surveys/": {
        body: page([
          { ...SURVEY, id: "s2", status: "draft", title: "Draft one" },
          SURVEY,
        ]),
      },
      "POST /api/ngo/surveys/s2/open/": { body: SURVEY },
      "POST /api/ngo/surveys/s1/close/": {
        body: { ...SURVEY, status: "closed" },
      },
    });
    renderWithClient(<SurveysTab />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Open to answers" })
    );
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() =>
      expect(calls.filter((c) => c.method === "POST")).toHaveLength(2)
    );
    expect(calls.map((c) => c.pathname)).toEqual(
      expect.arrayContaining([
        "/api/ngo/surveys/s2/open/",
        "/api/ngo/surveys/s1/close/",
      ])
    );
  });
});
