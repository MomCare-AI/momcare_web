import { fireEvent, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import type { CurrentValues, PrefillPatch } from "../apply";
import {
  EMPTY_READY,
  FAILED,
  ID_READY,
  READING,
  RECORD_READY,
} from "../testing/prefill";
import type { PrefillPurpose } from "../types";
import { PrefillPanel } from "./PrefillPanel";

resetNgoTestState();

const POST = "POST /api/document-extractions/";
const png = (name = "id.png", type = "image/png") =>
  new File(["x"], name, { type });

/** The page's side of the bargain: it holds the stored file and what the form says now. */
function Host({
  purpose = "id_document",
  current = {},
  onApply = () => {},
  onDocument = () => {},
  onKeep = () => {},
}: {
  purpose?: PrefillPurpose;
  current?: CurrentValues;
  onApply?: (p: PrefillPatch) => void;
  onDocument?: (id: string) => void;
  onKeep?: (keep: boolean) => void;
}) {
  const [keep, setKeep] = useState(false);
  return (
    <PrefillPanel
      purpose={purpose}
      current={current}
      onApply={onApply}
      keep={keep}
      onKeep={(k) => {
        setKeep(k);
        onKeep(k);
      }}
      onDocument={onDocument}
    />
  );
}

const pick = (file: File) =>
  fireEvent.change(screen.getByLabelText(/Choose a photo or scan/), {
    target: { files: [file] },
  });
const read = () =>
  fireEvent.click(screen.getByRole("button", { name: "Read the document" }));
const use = (label: string) =>
  screen.getByRole("checkbox", { name: `Use ${label}` }) as HTMLInputElement;

function routes(ready = ID_READY) {
  let polls = 0;
  return {
    [POST]: { status: 202, body: { extraction: { ...READING, id: ready.id } } },
    [`GET /api/document-extractions/${ready.id}/`]: () =>
      ++polls < 2 ? { body: { ...READING, id: ready.id } } : { body: ready },
  };
}

describe("reading a document", () => {
  it("sends the file and the purpose, shows that it is reading, then offers what it found", async () => {
    const { calls } = stubNgoApi(routes());
    renderWithClient(<Host />);
    pick(png());
    read();
    expect(await screen.findByText("Reading the document…")).toBeTruthy();
    expect(await screen.findByText("Ayesha")).toBeTruthy();
    const post = calls.find((c) => c.method === "POST")!.body as FormData;
    expect((post.get("file") as File).name).toBe("id.png");
    expect(post.get("purpose")).toBe("id_document");
  });

  it("asks for a record with the pregnancy purpose", async () => {
    const { calls } = stubNgoApi(routes(RECORD_READY));
    renderWithClient(<Host purpose="pregnancy_record" />);
    pick(png("record.png"));
    read();
    await screen.findByText("Expected delivery date:");
    expect(
      (calls.find((c) => c.method === "POST")!.body as FormData).get("purpose")
    ).toBe("pregnancy_record");
  });

  it("checks the file before sending and sends nothing when it is wrong", () => {
    const { calls } = stubNgoApi({});
    renderWithClient(<Host />);
    read();
    expect(screen.getByText("Choose the document first.")).toBeTruthy();
    pick(png("notes.txt", "text/plain"));
    read();
    expect(screen.getByText("Use a JPEG, PNG, WebP or PDF file.")).toBeTruthy();
    expect(calls.filter((c) => c.method === "POST")).toHaveLength(0);
  });

  it("refuses an empty file and sends nothing", async () => {
    const { calls } = stubNgoApi({});
    renderWithClient(<Host />);
    pick(new File([], "empty.png", { type: "image/png" }));
    read();
    expect(screen.getByText("That file is empty.")).toBeTruthy();
    // An upload would start a moment after the press, so give it that moment.
    await new Promise((r) => setTimeout(r, 50));
    expect(calls.filter((c) => c.method === "POST")).toHaveLength(0);
  });

  it("asks the server about nothing until a document has been sent", async () => {
    const { calls } = stubNgoApi({});
    renderWithClient(<Host />);
    await new Promise((r) => setTimeout(r, 50));
    expect(calls).toHaveLength(0);
  });

  it("holds the button while the document is on its way up", async () => {
    stubNgoApi({});
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => undefined))
    );
    renderWithClient(<Host />);
    pick(png());
    read();
    const sending = (await screen.findByRole("button", {
      name: "Uploading…",
    })) as HTMLButtonElement;
    expect(sending.disabled).toBe(true);
  });

  it("holds the button while the document is being read", async () => {
    stubNgoApi({
      [POST]: { status: 202, body: { extraction: READING } },
      "GET /api/document-extractions/x1/": { body: READING },
    });
    renderWithClient(<Host />);
    pick(png());
    read();
    await screen.findByText("Reading the document…");
    expect(
      (
        screen.getByRole("button", {
          name: "Read the document",
        }) as HTMLButtonElement
      ).disabled
    ).toBe(true);
  });

  it("clears the file box once the document is sent, so the same file can be chosen again", async () => {
    stubNgoApi(routes());
    renderWithClient(<Host />);
    const box = screen.getByLabelText(
      /Choose a photo or scan/
    ) as HTMLInputElement;
    // A browser fills this in when a file is chosen; jsdom cannot, so stand in for it.
    let shown = "";
    Object.defineProperty(box, "value", {
      configurable: true,
      get: () => shown,
      set: (v: string) => (shown = v),
    });
    pick(png());
    shown = "C:\fakepath\id.png";
    read();
    await screen.findByText("Ayesha");
    expect(shown).toBe("");
  });

  it("says why the document could not be checked on", async () => {
    stubNgoApi({
      [POST]: { status: 202, body: { extraction: { ...READING, id: "x5" } } },
      "GET /api/document-extractions/x5/": {
        status: 500,
        body: { detail: "The reader is down." },
      },
    });
    renderWithClient(<Host />);
    pick(png());
    read();
    expect(await screen.findByText("The reader is down.")).toBeTruthy();
  });

  it("shows the server's words when it refuses the file", async () => {
    stubNgoApi({
      [POST]: {
        status: 400,
        body: { file: ["That is not a real image."], code: "bad_image" },
      },
    });
    renderWithClient(<Host />);
    pick(png());
    read();
    expect(await screen.findByText("That is not a real image.")).toBeTruthy();
  });

  it("says when nothing could be read, and offers nothing to tick", async () => {
    stubNgoApi({
      [POST]: { status: 202, body: { extraction: { ...READING, id: "x4" } } },
      "GET /api/document-extractions/x4/": { body: EMPTY_READY },
    });
    renderWithClient(<Host />);
    pick(png());
    read();
    expect(
      await screen.findByText(/Nothing could be read from this document/)
    ).toBeTruthy();
    expect(
      screen.queryByRole("button", {
        name: /Use the ticked values|Nothing ticked/,
      })
    ).toBeNull();
  });

  it("shows the reader's own words when it failed, and asks for the details by hand", async () => {
    stubNgoApi({
      [POST]: { status: 202, body: { extraction: { ...READING, id: "x3" } } },
      "GET /api/document-extractions/x3/": { body: FAILED },
    });
    renderWithClient(<Host />);
    pick(png());
    read();
    expect(
      await screen.findByText("The reader could not open this file.")
    ).toBeTruthy();
  });

  it("uses its own words when the reader gave none", async () => {
    stubNgoApi({
      [POST]: { status: 202, body: { extraction: { ...READING, id: "x3" } } },
      "GET /api/document-extractions/x3/": { body: { ...FAILED, error: "" } },
    });
    renderWithClient(<Host />);
    pick(png());
    read();
    expect(
      await screen.findByText(/could not be read\. Type the details in by hand/)
    ).toBeTruthy();
  });

  it("stops reading again once the job is finished", async () => {
    const { calls } = stubNgoApi(routes());
    renderWithClient(<Host />);
    pick(png());
    read();
    await screen.findByText("Ayesha");
    const reads = () => calls.filter((c) => c.method === "GET").length;
    const before = reads();
    // Longer than any interval the reader asks for while it works.
    await new Promise((r) => setTimeout(r, 1200));
    expect(reads()).toBe(before);
  });
});

describe("choosing what to use", () => {
  async function ready(
    props: Parameters<typeof Host>[0] = {},
    which = ID_READY
  ) {
    stubNgoApi(routes(which));
    renderWithClient(<Host {...props} />);
    pick(png());
    read();
    await screen.findByRole("button", {
      name: /Use the ticked values|Nothing ticked/,
    });
  }

  it("ticks what is clear and leaves what needs a close look unticked", async () => {
    await ready();
    expect(use("First name").checked).toBe(true);
    expect(use("Date of birth").checked).toBe(true);
    expect(use("Phone").checked).toBe(true);
    expect(use("National ID").checked).toBe(false);
    expect(use("Address").checked).toBe(false);
    expect(screen.getAllByText("Check carefully")).toHaveLength(2);
    expect(
      screen.getByRole("button", { name: "Use the ticked values (4)" })
    ).toBeTruthy();
  });

  it("colours a value that needs a close look as a warning and a clear one as settled", async () => {
    await ready();
    expect(screen.getAllByText("Check carefully")[0].className).toContain(
      "mc-badge-medium"
    );
    expect(screen.getAllByText("Clear")[0].className).toContain(
      "mc-badge-stable"
    );
  });

  it("goes back to what is ticked by default after the values were used", async () => {
    await ready();
    fireEvent.click(use("Phone"));
    fireEvent.click(
      screen.getByRole("button", { name: "Use the ticked values (3)" })
    );
    expect(
      await screen.findByRole("button", { name: "Use the ticked values (4)" })
    ).toBeTruthy();
    expect(use("Phone").checked).toBe(true);
  });

  it("does not count a value the form came to hold after it was ticked", async () => {
    function Changing() {
      const [current, setCurrent] = useState<CurrentValues>({});
      return (
        <>
          <button
            type="button"
            onClick={() => setCurrent({ national_id: "35202-1234567-1" })}
          >
            the form changes
          </button>
          <Host current={current} />
        </>
      );
    }
    stubNgoApi(routes());
    renderWithClient(<Changing />);
    pick(png());
    read();
    await screen.findByRole("button", { name: "Use the ticked values (4)" });
    fireEvent.click(use("National ID"));
    expect(
      screen.getByRole("button", { name: "Use the ticked values (5)" })
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "the form changes" }));
    expect(
      screen.getByRole("button", { name: "Use the ticked values (4)" })
    ).toBeTruthy();
  });

  it("starts from the defaults again for a new document", async () => {
    await ready();
    fireEvent.click(use("Phone"));
    expect(use("Phone").checked).toBe(false);
    pick(png("again.png"));
    read();
    await waitFor(() => expect(use("Phone").checked).toBe(true));
  });

  it("shows what each value was read from", async () => {
    await ready();
    expect(
      screen.getByText("Read from: Date of Birth 12.04.1994")
    ).toBeTruthy();
    expect(screen.getByText("12 Apr 1994")).toBeTruthy();
  });

  it("hands over only what is ticked, once, and says how many", async () => {
    const onApply = vi.fn();
    await ready({ onApply });
    fireEvent.click(use("Phone"));
    fireEvent.click(use("National ID"));
    fireEvent.click(
      screen.getByRole("button", { name: "Use the ticked values (4)" })
    );
    expect(onApply).toHaveBeenCalledTimes(1);
    const patch = onApply.mock.calls[0][0] as PrefillPatch;
    expect(Object.keys(patch.form).sort()).toEqual([
      "date_of_birth",
      "first_name",
      "last_name",
      "national_id",
    ]);
    expect(patch.form.national_id).toBe("35202-1234567-1");
    expect(
      screen.getByText(
        "4 values were filled in. Check each against the document."
      )
    ).toBeTruthy();
  });

  it("will not apply with nothing ticked", async () => {
    const onApply = vi.fn();
    await ready({ onApply });
    for (const l of ["First name", "Last name", "Date of birth", "Phone"])
      fireEvent.click(use(l));
    const button = screen.getByRole("button", {
      name: "Nothing ticked",
    }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    fireEvent.click(button);
    expect(onApply).not.toHaveBeenCalled();
  });

  it("does not tick what would replace a typed value, and says what it would replace", async () => {
    await ready({ current: { first_name: "Ayesha B" } });
    expect(use("First name").checked).toBe(false);
    expect(
      screen.getByText(/Replaces what is on the form now: Ayesha B\./)
    ).toBeTruthy();
  });

  it("shows a value the form already holds as already there, and cannot be ticked", async () => {
    await ready({ current: { last_name: "Khan" } });
    const box = use("Last name");
    expect(box.checked).toBe(false);
    expect(box.disabled).toBe(true);
    expect(screen.getByText("Already on the form.")).toBeTruthy();
  });

  it("keeps the ticks when the form changes under it, and offers the same value as already filled after applying", async () => {
    function Live() {
      const [current, setCurrent] = useState<CurrentValues>({});
      return (
        <Host
          current={current}
          onApply={(p) =>
            setCurrent(Object.fromEntries(Object.entries(p.form)))
          }
        />
      );
    }
    stubNgoApi(routes());
    renderWithClient(<Live />);
    pick(png());
    read();
    await screen.findByRole("button", { name: "Use the ticked values (4)" });
    fireEvent.click(
      screen.getByRole("button", { name: "Use the ticked values (4)" })
    );
    await waitFor(() =>
      expect(screen.getAllByText("Already on the form.").length).toBe(4)
    );
    expect(screen.getByRole("button", { name: "Nothing ticked" })).toBeTruthy();
  });

  it("shows record values: dates in words, yes and no, units, and the converted note", async () => {
    await ready({ purpose: "pregnancy_record" }, RECORD_READY);
    expect(screen.getByText("10.8 g/dL")).toBeTruthy();
    expect(screen.getByText(/converted from mmol\/L\./)).toBeTruthy();
    expect(use("Previous C-section").checked).toBe(true);
    // The glucose was converted, so it needs a look.
    expect(use("Blood glucose").checked).toBe(false);
  });
});

describe("the stored file", () => {
  it("is reported when the document is read, and never kept unless she agreed", async () => {
    const onDocument = vi.fn();
    stubNgoApi(routes());
    renderWithClient(<Host onDocument={onDocument} />);
    pick(png());
    read();
    await screen.findByText("Ayesha");
    expect(onDocument).toHaveBeenCalledWith("doc-1");
    const keep = screen.getByRole("checkbox", {
      name: /She agrees to a copy of this document/,
    }) as HTMLInputElement;
    expect(keep.checked).toBe(false);
    expect(screen.getByText(/the file is deleted when you save/)).toBeTruthy();
  });

  it("records her agreement when ticked, and takes it back when unticked", async () => {
    const onKeep = vi.fn();
    stubNgoApi(routes());
    renderWithClient(<Host onKeep={onKeep} />);
    pick(png());
    read();
    await screen.findByText("Ayesha");
    const box = screen.getByRole("checkbox", {
      name: /She agrees to a copy of this document/,
    });
    fireEvent.click(box);
    expect(onKeep).toHaveBeenLastCalledWith(true);
    fireEvent.click(box);
    expect(onKeep).toHaveBeenLastCalledWith(false);
  });

  it("is not offered before any document was read", () => {
    stubNgoApi({});
    renderWithClient(<Host />);
    expect(screen.queryByRole("checkbox", { name: /She agrees/ })).toBeNull();
  });

  it("is not offered when the upload was refused", async () => {
    stubNgoApi({
      [POST]: { status: 400, body: { file: ["That is not a real image."] } },
    });
    renderWithClient(<Host />);
    pick(png());
    read();
    await screen.findByText("That is not a real image.");
    expect(screen.queryByRole("checkbox", { name: /She agrees/ })).toBeNull();
  });

  it("reports the new file when another document replaces the first", async () => {
    const onDocument = vi.fn();
    let n = 0;
    stubNgoApi({
      [POST]: () => ({
        status: 202,
        body: {
          extraction: { ...READING, id: "x1", document_id: `doc-${++n}` },
        },
      }),
      "GET /api/document-extractions/x1/": { body: ID_READY },
    });
    renderWithClient(<Host onDocument={onDocument} />);
    pick(png());
    read();
    await screen.findByText("Ayesha");
    pick(png("again.png"));
    read();
    await waitFor(() => expect(onDocument).toHaveBeenLastCalledWith("doc-2"));
    expect(onDocument).toHaveBeenCalledTimes(2);
  });
});
