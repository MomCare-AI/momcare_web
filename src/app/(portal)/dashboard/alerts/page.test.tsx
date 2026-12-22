/**
 * The alerts page: what did the system do, who was told, and when.
 *
 * An error here must never render as an empty list — "nothing is wrong"
 * and "we could not find out" are opposite claims to a clinician — and
 * acknowledging must stay gated to clinicians, since answering an alert is
 * a clinical act, not an administrative one.
 */

import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

let openParam: string | null = null;
vi.mock("next/navigation", () => ({
  useSearchParams: () => ({
    get: (k: string) => (k === "open" ? openParam : null),
  }),
}));

import AlertsPage from "./page";

import { usePortal } from "../portal";
import {
  useAcknowledgeAlert,
  useAlert,
  useAlerts,
  useResolveAlert,
} from "@/features/alerts/hooks/useAlerts";
import type { Alert, AlertDetail } from "@/features/alerts/types";
import type {
  CurrentUser,
  OrgSummary,
} from "@/features/portal/hooks/usePortalData";

/** The list itself: the card beside the chart names the longest-waiting patients too. */
const inList = () => within(screen.getByRole("region", { name: "Alerts" }));

vi.mock("../portal", () => ({ usePortal: vi.fn() }));
vi.mock("@/features/alerts/hooks/useAlerts", () => ({
  useAlerts: vi.fn(),
  useAlert: vi.fn(),
  useAcknowledgeAlert: vi.fn(),
  useResolveAlert: vi.fn(),
}));
vi.mock("@/features/hospital-emergencies/components/RequestAmbulance", () => ({
  RequestAmbulanceButton: ({
    patientId,
    name,
    alertId,
  }: {
    patientId: string;
    name: string;
    alertId?: string;
  }) => (
    <button type="button">
      Request an ambulance ({patientId}, {name}, {alertId ?? "no alert"})
    </button>
  ),
}));
vi.mock("motion/react", () => ({
  motion: new Proxy(
    {},
    {
      get:
        () =>
        ({ children, ...rest }: { children?: React.ReactNode }) => (
          <div {...rest}>{children}</div>
        ),
    }
  ),
  AnimatePresence: ({ children }: { children?: React.ReactNode }) => (
    <>{children}</>
  ),
}));

const mockedUsePortal = vi.mocked(usePortal);
const mockedUseAlerts = vi.mocked(useAlerts);
const mockedUseAlert = vi.mocked(useAlert);
const mockedUseAcknowledgeAlert = vi.mocked(useAcknowledgeAlert);
const mockedUseResolveAlert = vi.mocked(useResolveAlert);

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function portal(overrides: { role_code?: string } = {}) {
  const role_code = overrides.role_code ?? "hospital_admin";
  mockedUsePortal.mockReturnValue({
    org: {} as OrgSummary,
    user: { role_code } as CurrentUser,
    isHospitalAdmin: role_code === "hospital_admin",
    isClinician: ["provider", "nurse", "care_manager"].includes(role_code),
    refresh: vi.fn(),
  });
}

function alert(overrides: Partial<Alert> = {}): Alert {
  return {
    id: "a1",
    level: "high",
    status: "open",
    status_display: "Open",
    tier: 1,
    tier_label: "Assigned clinician",
    reasons: ["Elevated blood pressure"],
    raised_at: new Date().toISOString(),
    next_escalation_at: null,
    last_escalated_at: null,
    acknowledged_at: null,
    acknowledged_by_name: "",
    resolved_at: null,
    resolution: "",
    resolution_display: "",
    patient_id: "p1",
    pregnancy_id: "preg1",
    patient_name: "Ayesha Bibi",
    mrn: "MRN-1",
    gestational_age: "28w",
    provider_name: "Dr. Sana Iqbal",
    ...overrides,
  };
}

function stubMutations() {
  mockedUseAcknowledgeAlert.mockReturnValue({
    mutate: vi.fn(),
    isPending: false,
    error: null,
  } as unknown as ReturnType<typeof useAcknowledgeAlert>);
  mockedUseResolveAlert.mockReturnValue({
    mutate: vi.fn(),
    isPending: false,
    error: null,
  } as unknown as ReturnType<typeof useResolveAlert>);
  mockedUseAlert.mockReturnValue({
    data: { events: [] } as unknown as AlertDetail,
    isPending: false,
    isSuccess: true,
  } as unknown as ReturnType<typeof useAlert>);
}

describe("AlertsPage", () => {
  it("shows a loading state, not an empty list, while the request is in flight", () => {
    portal();
    mockedUseAlerts.mockReturnValue({
      data: undefined,
      isPending: true,
      isError: false,
      isSuccess: false,
    } as unknown as ReturnType<typeof useAlerts>);

    const { container } = render(<AlertsPage />);
    expect(container.querySelector(".mc-alertlist")).toBeTruthy();
    expect(screen.queryByText("No live alerts")).toBeNull();
  });

  it("distinguishes a failed load from nothing being wrong", () => {
    portal();
    mockedUseAlerts.mockReturnValue({
      data: undefined,
      isPending: false,
      isError: true,
      isSuccess: false,
    } as unknown as ReturnType<typeof useAlerts>);

    render(<AlertsPage />);
    screen.getByText("Alerts unavailable");
    expect(screen.queryByText("No live alerts")).toBeNull();
  });

  it("never says everything is answered when the alerts did not load", () => {
    portal();
    mockedUseAlerts.mockReturnValue({
      data: undefined,
      isPending: false,
      isError: true,
      isSuccess: false,
    } as unknown as ReturnType<typeof useAlerts>);

    render(<AlertsPage />);
    expect(
      screen.queryByText("Everything raised has been answered")
    ).toBeNull();
    screen.getByText(/not a statement that everything is answered/);
  });

  it("shows the genuine empty state only once the request actually succeeded", () => {
    portal();
    mockedUseAlerts.mockReturnValue({
      data: { results: [], unacknowledged: 0 },
      isPending: false,
      isError: false,
      isSuccess: true,
    } as unknown as ReturnType<typeof useAlerts>);

    render(<AlertsPage />);
    screen.getByText("No live alerts");
  });

  it("titles the page My Alerts and scopes the copy for a clinician, not for admin", () => {
    portal({ role_code: "nurse" });
    mockedUseAlerts.mockReturnValue({
      data: { results: [], unacknowledged: 0 },
      isPending: false,
      isError: false,
      isSuccess: true,
    } as unknown as ReturnType<typeof useAlerts>);

    render(<AlertsPage />);
    // The role-scoped title is no longer a visible heading (the page-title
    // bar was removed from every nav page) — it still sets the browser tab
    // title via usePageTitle, which is what this test actually checks.
    expect(document.title).toContain("My Alerts");
    screen.getByText(
      "None of your assigned patients currently have an open alert."
    );
  });

  it("states how many alerts are unanswered", () => {
    portal();
    mockedUseAlerts.mockReturnValue({
      data: { results: [alert()], unacknowledged: 3 },
      isPending: false,
      isError: false,
      isSuccess: true,
    } as unknown as ReturnType<typeof useAlerts>);

    render(<AlertsPage />);
    screen.getByText("3 not yet answered");
  });

  it("renders a row with its severity, tier, and assigned clinician", () => {
    portal();
    mockedUseAlerts.mockReturnValue({
      data: { results: [alert()], unacknowledged: 1 },
      isPending: false,
      isError: false,
      isSuccess: true,
    } as unknown as ReturnType<typeof useAlerts>);

    render(<AlertsPage />);
    inList().getByText("Ayesha Bibi");
    screen.getByText("Dr. Sana Iqbal");
    screen.getByText(/assigned clinician/);
  });

  it("opens the alert an email links to (local e2e, 17 Dec)", () => {
    portal({ role_code: "provider" });
    stubMutations();
    mockedUseAlerts.mockReturnValue({
      data: { results: [alert()], unacknowledged: 1 },
      isPending: false,
      isError: false,
      isSuccess: true,
    } as unknown as ReturnType<typeof useAlerts>);
    openParam = alert().id;
    render(<AlertsPage />);
    openParam = null;
    expect(
      screen.getByRole("button", { name: /Resolve — handled/ })
    ).toBeTruthy();
  });

  it("offers only the closings the API accepts from a clinician", () => {
    // ResolveSerializer refuses "pregnancy_ended" from a clinician; the page
    // offered it as a third button that could only fail (local e2e, 17 Dec).
    portal({ role_code: "provider" });
    stubMutations();
    mockedUseAlerts.mockReturnValue({
      data: { results: [alert()], unacknowledged: 1 },
      isPending: false,
      isError: false,
      isSuccess: true,
    } as unknown as ReturnType<typeof useAlerts>);
    render(<AlertsPage />);
    fireEvent.click(inList().getByText("Ayesha Bibi"));
    screen.getByRole("button", { name: /Resolve — handled/ });
    expect(
      screen.queryByRole("button", { name: /pregnancy ended/i })
    ).toBeNull();
  });

  it("names the clinician from the field the API sends (provider_name)", () => {
    // The API has sent the responsible clinician as `provider_name` since the
    // alerts serializer was rebuilt; the page read `assigned_staff_name`, which
    // never arrives, so every live alert said "No clinician" even with a
    // provider assigned (local end-to-end run, 17 Dec 2026). This payload is
    // shaped like the API's, without the old key.
    portal();
    const fromApi = alert({
      provider_name: "Dr. Sara Malik",
    }) as unknown as Record<string, unknown>;
    delete fromApi.assigned_staff_name;
    mockedUseAlerts.mockReturnValue({
      data: { results: [fromApi], unacknowledged: 1 },
      isPending: false,
      isError: false,
      isSuccess: true,
    } as unknown as ReturnType<typeof useAlerts>);

    render(<AlertsPage />);
    screen.getByText("Dr. Sara Malik");
    expect(screen.queryByText("No clinician")).toBeNull();
  });

  it("calls out a patient with no responsible clinician instead of leaving it blank", () => {
    portal();
    mockedUseAlerts.mockReturnValue({
      data: {
        results: [alert({ provider_name: "" })],
        unacknowledged: 1,
      },
      isPending: false,
      isError: false,
      isSuccess: true,
    } as unknown as ReturnType<typeof useAlerts>);

    render(<AlertsPage />);
    screen.getByText("No clinician");
  });

  it("hides the acknowledge control from a non-clinician, since answering is a clinical act", () => {
    portal({ role_code: "hospital_admin" });
    stubMutations();
    mockedUseAlerts.mockReturnValue({
      data: { results: [alert()], unacknowledged: 1 },
      isPending: false,
      isError: false,
      isSuccess: true,
    } as unknown as ReturnType<typeof useAlerts>);

    render(<AlertsPage />);
    fireEvent.click(inList().getByText("Ayesha Bibi"));
    expect(screen.queryByText("Acknowledge")).toBeNull();
  });

  it("lets a clinician acknowledge an open alert, and calls the mutation", () => {
    portal({ role_code: "provider" });
    const mutate = vi.fn();
    mockedUseAcknowledgeAlert.mockReturnValue({
      mutate,
      isPending: false,
      error: null,
    } as unknown as ReturnType<typeof useAcknowledgeAlert>);
    mockedUseResolveAlert.mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
      error: null,
    } as unknown as ReturnType<typeof useResolveAlert>);
    mockedUseAlert.mockReturnValue({
      data: { events: [] } as unknown as AlertDetail,
      isPending: false,
      isSuccess: true,
    } as unknown as ReturnType<typeof useAlert>);
    mockedUseAlerts.mockReturnValue({
      data: { results: [alert()], unacknowledged: 1 },
      isPending: false,
      isError: false,
      isSuccess: true,
    } as unknown as ReturnType<typeof useAlerts>);

    render(<AlertsPage />);
    fireEvent.click(inList().getByText("Ayesha Bibi"));
    fireEvent.click(screen.getByText("Acknowledge"));
    expect(mutate).toHaveBeenCalledWith("a1");
  });

  it("does not offer to acknowledge an alert that's already been acknowledged", () => {
    portal({ role_code: "provider" });
    stubMutations();
    mockedUseAlerts.mockReturnValue({
      data: {
        results: [
          alert({ status: "acknowledged", status_display: "Acknowledged" }),
        ],
        unacknowledged: 0,
      },
      isPending: false,
      isError: false,
      isSuccess: true,
    } as unknown as ReturnType<typeof useAlerts>);

    render(<AlertsPage />);
    fireEvent.click(inList().getByText("Ayesha Bibi"));
    expect(screen.queryByText("Acknowledge")).toBeNull();
    screen.getByText("Resolve — recovered");
  });

  describe("the ambulance suggestion", () => {
    const listing = (a: Alert) =>
      mockedUseAlerts.mockReturnValue({
        data: { results: [a], unacknowledged: 1 },
        isPending: false,
        isError: false,
        isSuccess: true,
      } as unknown as ReturnType<typeof useAlerts>);

    it("says on the row that an ambulance may be needed, when the server suggests one", () => {
      portal();
      stubMutations();
      listing(alert({ ambulance_suggested: true }));
      render(<AlertsPage />);
      screen.getByText("Ambulance may be needed");
    });

    it("says nothing when the server does not suggest one, or does not say", () => {
      portal();
      stubMutations();
      listing(alert({ ambulance_suggested: false }));
      const { unmount } = render(<AlertsPage />);
      fireEvent.click(inList().getByText("Ayesha Bibi"));
      expect(screen.queryByText("Ambulance may be needed")).toBeNull();
      expect(screen.queryByText(/Request an ambulance/)).toBeNull();
      expect(screen.queryByText(/An ambulance may be needed./)).toBeNull();
      expect(
        screen.queryByText(/Nothing is sent unless a person requests it/)
      ).toBeNull();
      unmount();
      listing(alert());
      render(<AlertsPage />);
      fireEvent.click(inList().getByText("Ayesha Bibi"));
      expect(screen.queryByText("Ambulance may be needed")).toBeNull();
      expect(screen.queryByText(/Request an ambulance/)).toBeNull();
      expect(screen.queryByText(/An ambulance may be needed./)).toBeNull();
    });

    it("offers the request beside the alert it came from, only once the row is opened, and sends nothing by itself", () => {
      portal();
      stubMutations();
      listing(alert({ ambulance_suggested: true }));
      render(<AlertsPage />);
      expect(screen.queryByText(/Request an ambulance/)).toBeNull();
      fireEvent.click(inList().getByText("Ayesha Bibi"));
      screen.getByText("Request an ambulance (p1, Ayesha Bibi, a1)");
      screen.getByText(/Nothing is sent unless a person requests it./);
    });

    it("offers it to a hospital administrator too: requesting transport is not a clinical answer", () => {
      portal({ role_code: "hospital_admin" });
      stubMutations();
      listing(alert({ ambulance_suggested: true }));
      render(<AlertsPage />);
      fireEvent.click(inList().getByText("Ayesha Bibi"));
      screen.getByText("Request an ambulance (p1, Ayesha Bibi, a1)");
    });
  });

  it("counts every alert, not the page, and pages past the first 25 (review batch 41)", async () => {
    portal();
    mockedUseAlerts.mockReturnValue({
      data: {
        results: [alert()],
        unacknowledged: 1,
        count: 30,
        total_pages: 2,
      },
      isPending: false,
      isError: false,
      isSuccess: true,
      isFetching: false,
    } as unknown as ReturnType<typeof useAlerts>);

    render(<AlertsPage />);
    expect(document.querySelector(".mc-tab-count")?.textContent).toBe("30");
    screen.getByText(/Page 1 of 2/);
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(mockedUseAlerts).toHaveBeenLastCalledWith("live", false, 2);
  });
});
