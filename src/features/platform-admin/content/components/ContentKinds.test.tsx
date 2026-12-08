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
import type {
  ContentKeyDetail as Detail,
  ContentKeyRow,
  ContentKind,
  ContentVersion,
} from "@/features/platform-admin/content/types";
import {
  KIND_CONSENT,
  KIND_DANGER,
  KIND_HELPLINE,
  KIND_WEEKLY,
  KINDS,
  version,
} from "@/features/platform-admin/testing/content";

import { ContentKeyDetail } from "./ContentKeyDetail";

resetNgoTestState();

const ROOT = "/api/platform-admin/content/";

const counts = {
  draft: 0,
  submitted: 0,
  approved: 0,
  rejected: 0,
  published: 0,
  retired: 0,
};

/** One key of one kind, with the reads its screen makes. */
function stubKey(
  kind: ContentKind,
  key: string,
  detail: Partial<Detail>,
  versions: ContentVersion[],
  extra: Record<string, StubRoute> = {}
) {
  const row: ContentKeyRow = {
    key,
    label: key,
    has_default: Boolean(detail.default),
    published_version: null,
    drafts: 0,
    awaiting_approval: 0,
    approved: 0,
  };
  return stubNgoApi({
    [`GET ${ROOT}`]: (req) => ({
      body: req.search.get("type")
        ? { type: kind.type, label: kind.label, count: 1, results: [row] }
        : page(KINDS),
    }),
    [`GET ${ROOT}${kind.type}/${key}/`]: {
      body: {
        type: kind.type,
        key,
        default: null,
        effective: null,
        effective_source: "none",
        published_version: null,
        versions: counts,
        fields: kind.fields,
        locked_fields: kind.locked_fields,
        ...detail,
      },
    },
    [`GET ${ROOT}${kind.type}/${key}/versions/`]: { body: page(versions) },
    ...extra,
  });
}

const sent = (
  calls: { method: string; pathname: string; body: unknown }[],
  path: string
) => calls.filter((c) => c.method === "POST" && c.pathname === path);

describe("consent texts", () => {
  const TEXT = {
    version: "2026-12-04",
    title_en: "Share my data with my family",
    title_ur: "اپنا ڈیٹا شیئر کریں",
    text_en: "I agree that my family may see my appointments.",
    text_ur: "میں اتفاق کرتی ہوں",
  };
  const BASE = `${ROOT}consent_text/family_access`;

  it("starts a new wording with a blank version id and sends only what changed", async () => {
    const { calls } = stubKey(
      KIND_CONSENT,
      "family_access",
      { default: TEXT, effective: TEXT, effective_source: "default" },
      [],
      {
        [`POST ${BASE}/versions/`]: {
          status: 201,
          body: version({
            id: "c1",
            number: 1,
            status: "draft",
            type: "consent_text",
            key: "family_access",
            payload: { ...TEXT, version: "2026-12-10" },
          }),
        },
      }
    );
    renderWithClient(
      <ContentKeyDetail type="consent_text" keyName="family_access" />
    );
    fireEvent.click(
      await screen.findByRole("button", { name: "Write a new version" })
    );
    const dialog = await screen.findByRole("dialog");

    // The old id is never offered back: a new wording needs a new one.
    expect(
      (within(dialog).getByLabelText("Version id") as HTMLInputElement).value
    ).toBe("");
    expect(
      (within(dialog).getByLabelText("Title (English)") as HTMLInputElement)
        .value
    ).toBe(TEXT.title_en);

    fireEvent.change(within(dialog).getByLabelText("Version id"), {
      target: { value: "2026-12-10" },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Save as draft" })
    );

    await waitFor(() =>
      expect(sent(calls, `${BASE}/versions/`)).toHaveLength(1)
    );
    expect(sent(calls, `${BASE}/versions/`)[0].body).toEqual({
      payload: { version: "2026-12-10" },
    });
  });

  it("never offers to retire a published consent text", async () => {
    stubKey(
      KIND_CONSENT,
      "family_access",
      { default: TEXT, effective: TEXT, effective_source: "published" },
      [
        version({
          id: "c1",
          number: 1,
          status: "published",
          type: "consent_text",
          key: "family_access",
          payload: TEXT,
        }),
        version({
          id: "c2",
          number: 2,
          status: "published",
          type: "consent_text",
          key: "family_access",
          payload: { ...TEXT, version: "2026-12-10" },
        }),
      ]
    );
    renderWithClient(
      <ContentKeyDetail type="consent_text" keyName="family_access" />
    );
    expect(await screen.findByText("Version 1")).toBeTruthy();
    expect(screen.getByText("Version 2")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Retire" })).toBeNull();
  });
});

describe("weekly content recordings", () => {
  const WEEK = {
    title_en: "Week 12",
    title_ur: "ہفتہ 12",
    body_en: "Your baby is growing.",
    body_ur: "آپ کا بچہ بڑھ رہا ہے",
    source_name: "WHO",
    source_url: "https://who.int/x",
    audio_ur: "",
  };
  const BASE = `${ROOT}weekly_content/pregnancy-12`;
  const draftWithAudio = version({
    id: "w3",
    number: 3,
    status: "draft",
    type: "weekly_content",
    key: "pregnancy-12",
    payload: { ...WEEK, audio_ur: "asset-1" },
  });

  it("uploads a recording as a multipart file and says which draft it landed on", async () => {
    const { calls } = stubKey(
      KIND_WEEKLY,
      "pregnancy-12",
      { default: WEEK, effective: WEEK, effective_source: "default" },
      [],
      { [`POST ${BASE}/audio/`]: { status: 201, body: draftWithAudio } }
    );
    renderWithClient(
      <ContentKeyDetail type="weekly_content" keyName="pregnancy-12" />
    );
    await screen.findByRole("button", { name: "Upload Urdu recording" });

    const file = new File(["sound"], "week12.mp3", { type: "audio/mpeg" });
    fireEvent.change(screen.getByLabelText("Urdu recording file"), {
      target: { files: [file] },
    });

    expect(
      await screen.findByText(
        "Recording saved on draft 3. It goes through approval like any version."
      )
    ).toBeTruthy();
    const upload = sent(calls, `${BASE}/audio/`)[0];
    const form = upload.body as FormData;
    expect((form.get("file") as File).name).toBe("week12.mp3");
    expect(form.has("version")).toBe(false);
  });

  it("shows a refused recording's reason and keeps working", async () => {
    stubKey(
      KIND_WEEKLY,
      "pregnancy-12",
      { default: WEEK, effective: WEEK, effective_source: "default" },
      [],
      {
        [`POST ${BASE}/audio/`]: {
          status: 400,
          body: { detail: "This audio format is not accepted." },
        },
      }
    );
    renderWithClient(
      <ContentKeyDetail type="weekly_content" keyName="pregnancy-12" />
    );
    await screen.findByRole("button", { name: "Upload Urdu recording" });
    fireEvent.change(screen.getByLabelText("Urdu recording file"), {
      target: { files: [new File(["x"], "week12.wav", { type: "audio/wav" })] },
    });
    expect(
      await screen.findByText("This audio format is not accepted.")
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Upload Urdu recording" })
    ).toBeTruthy();
  });

  it("marks a version that carries a recording, and never lets her type the recording's id", async () => {
    stubKey(
      KIND_WEEKLY,
      "pregnancy-12",
      { default: WEEK, effective: WEEK, effective_source: "default" },
      [draftWithAudio]
    );
    renderWithClient(
      <ContentKeyDetail type="weekly_content" keyName="pregnancy-12" />
    );
    expect(await screen.findByText("Recording attached")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).queryByLabelText(/audio/i)).toBeNull();
    expect(within(dialog).queryByDisplayValue("asset-1")).toBeNull();
  });

  it("offers no upload for a kind with no recordings", async () => {
    stubKey(
      KIND_DANGER,
      "headache",
      {
        default: { label_en: "Headache" },
        effective: { label_en: "Headache" },
        effective_source: "default",
      },
      []
    );
    renderWithClient(
      <ContentKeyDetail type="danger_sign_text" keyName="headache" />
    );
    await screen.findByRole("button", { name: "Write a new version" });
    expect(screen.queryByLabelText("Urdu recording file")).toBeNull();
  });
});

describe("crisis helplines", () => {
  const LINE = {
    name: "Umang",
    number: "0311 7786264",
    hours: "24 hours",
    note: "",
  };
  const BASE = `${ROOT}crisis_helpline/PK`;

  it("has no built-in text, so it starts with one empty line", async () => {
    stubKey(KIND_HELPLINE, "PK", {}, []);
    renderWithClient(<ContentKeyDetail type="crisis_helpline" keyName="PK" />);
    expect(await screen.findByText("Nothing is shown yet")).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", { name: "Write a new version" })
    );
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByLabelText("Name (line 1)")).toBeTruthy();
    expect(
      within(dialog).queryByRole("button", { name: /Remove line/ })
    ).toBeNull();
  });

  it("sends the numbers she typed, drops an empty line and leaves out an empty note", async () => {
    const { calls } = stubKey(KIND_HELPLINE, "PK", {}, [], {
      [`POST ${BASE}/versions/`]: {
        status: 201,
        body: version({
          id: "h1",
          number: 1,
          status: "draft",
          type: "crisis_helpline",
          key: "PK",
          payload: {},
        }),
      },
    });
    renderWithClient(<ContentKeyDetail type="crisis_helpline" keyName="PK" />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Write a new version" })
    );
    const dialog = await screen.findByRole("dialog");

    fireEvent.change(within(dialog).getByLabelText("Name (line 1)"), {
      target: { value: " Umang " },
    });
    fireEvent.change(within(dialog).getByLabelText("Number (line 1)"), {
      target: { value: "0311 7786264" },
    });
    fireEvent.change(within(dialog).getByLabelText("Hours (line 1)"), {
      target: { value: "24 hours" },
    });
    // A second line left empty is dropped, not sent.
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Add a number" })
    );
    expect(within(dialog).getByLabelText("Name (line 2)")).toBeTruthy();
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Save as draft" })
    );

    await waitFor(() =>
      expect(sent(calls, `${BASE}/versions/`)).toHaveLength(1)
    );
    expect(sent(calls, `${BASE}/versions/`)[0].body).toEqual({
      payload: {
        text_en: "",
        text_ur: "",
        source_name: "",
        source_url: "",
        verified_on: "",
        lines: [{ name: "Umang", number: "0311 7786264", hours: "24 hours" }],
      },
    });
  });

  it("allows at most five numbers and shows the server's complaint under the line", async () => {
    stubKey(KIND_HELPLINE, "PK", { default: null }, [], {
      [`POST ${BASE}/versions/`]: {
        status: 400,
        body: { lines: [{ number: ["Enter a valid phone number."] }] },
      },
    });
    renderWithClient(<ContentKeyDetail type="crisis_helpline" keyName="PK" />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Write a new version" })
    );
    const dialog = await screen.findByRole("dialog");

    for (let i = 0; i < 4; i += 1) {
      fireEvent.click(
        within(dialog).getByRole("button", { name: "Add a number" })
      );
    }
    expect(within(dialog).getByLabelText("Name (line 5)")).toBeTruthy();
    expect(
      within(dialog).queryByRole("button", { name: "Add a number" })
    ).toBeNull();

    fireEvent.click(
      within(dialog).getByRole("button", { name: "Remove line 5" })
    );
    expect(within(dialog).queryByLabelText("Name (line 5)")).toBeNull();
    expect(
      within(dialog).getByRole("button", { name: "Add a number" })
    ).toBeTruthy();

    fireEvent.change(within(dialog).getByLabelText("Number (line 1)"), {
      target: { value: "abc" },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Save as draft" })
    );
    expect(
      await within(dialog).findByText("0.number: Enter a valid phone number.")
    ).toBeTruthy();
    expect(
      within(dialog).getByText("Some fields need another look.")
    ).toBeTruthy();
  });

  it("starts from the live numbers when some are being served", async () => {
    const live = {
      text_en: "Call",
      text_ur: "",
      lines: [LINE],
      source_name: "",
      source_url: "",
      verified_on: "",
    };
    stubKey(
      KIND_HELPLINE,
      "PK",
      { default: null, effective: live, effective_source: "published" },
      []
    );
    renderWithClient(<ContentKeyDetail type="crisis_helpline" keyName="PK" />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Write a new version" })
    );
    const dialog = await screen.findByRole("dialog");
    expect(
      (within(dialog).getByLabelText("Number (line 1)") as HTMLInputElement)
        .value
    ).toBe(LINE.number);
  });
});

describe("danger-sign wording", () => {
  const BASE = `${ROOT}danger_sign_text/headache`;

  it("offers only the fields this sign carries: a label here, not its advice", async () => {
    const label = { label_en: "Severe headache", label_ur: "شدید سر درد" };
    stubKey(
      KIND_DANGER,
      "headache",
      { default: label, effective: label, effective_source: "default" },
      []
    );
    renderWithClient(
      <ContentKeyDetail type="danger_sign_text" keyName="headache" />
    );
    fireEvent.click(
      await screen.findByRole("button", { name: "Write a new version" })
    );
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByLabelText("Label (English)")).toBeTruthy();
    expect(within(dialog).getByLabelText("Label (Urdu)")).toBeTruthy();
    expect(within(dialog).queryByLabelText("Text (English)")).toBeNull();
    // The code, severity, source and phases are locked: never a field.
    expect(within(dialog).queryByLabelText(/severity|code|phases/i)).toBeNull();
  });

  it("offers the advice text for a sign whose built-in text is advice", async () => {
    const advice = {
      text_en: "Go to hospital now.",
      text_ur: "ابھی ہسپتال جائیں",
    };
    const { calls } = stubKey(
      KIND_DANGER,
      "headache",
      { default: advice, effective: advice, effective_source: "default" },
      [],
      {
        [`POST ${BASE}/versions/`]: {
          status: 201,
          body: version({
            id: "d1",
            number: 1,
            status: "draft",
            type: "danger_sign_text",
            key: "headache",
            payload: advice,
          }),
        },
      }
    );
    renderWithClient(
      <ContentKeyDetail type="danger_sign_text" keyName="headache" />
    );
    fireEvent.click(
      await screen.findByRole("button", { name: "Write a new version" })
    );
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).queryByLabelText("Label (English)")).toBeNull();
    fireEvent.change(within(dialog).getByLabelText("Text (English)"), {
      target: { value: "Go to the hospital now." },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Save as draft" })
    );
    await waitFor(() =>
      expect(sent(calls, `${BASE}/versions/`)).toHaveLength(1)
    );
    expect(sent(calls, `${BASE}/versions/`)[0].body).toEqual({
      payload: { text_en: "Go to the hospital now." },
    });
  });
});
