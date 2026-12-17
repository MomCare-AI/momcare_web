import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CaseNotes } from "./CaseNotes";
import { useCaseNotes } from "../hooks";

vi.mock("../hooks", () => ({
  useCaseNotes: vi.fn(),
  useAddNote: () => ({ mutate: vi.fn(), isPending: false }),
}));

afterEach(cleanup);

describe("case notes (review batch 43)", () => {
  it("opens on the latest page, where the newest notes are", () => {
    vi.mocked(useCaseNotes).mockReturnValue({
      isPending: false,
      isError: false,
      data: {
        count: 30,
        page: 1,
        page_size: 25,
        total_pages: 2,
        next: null,
        previous: null,
        results: [],
      },
    } as unknown as ReturnType<typeof useCaseNotes>);
    render(<CaseNotes caseId="c1" hasResponder zone={null} />);
    expect(vi.mocked(useCaseNotes)).toHaveBeenLastCalledWith("c1", 2);
  });
});
