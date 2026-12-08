import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import { resetNgoTestState } from "@/features/ngo/testing/render";
import { stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import {
  useCreateContact,
  useDeactivatePatient,
  useDeleteContact,
  useReactivatePatient,
  useRecordConsent,
  useUpdateContact,
} from "./hooks";

resetNgoTestState();

function setup() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const spy = vi.spyOn(client, "invalidateQueries");
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const keys = () => spy.mock.calls.map((c) => JSON.stringify(c[0]?.queryKey));
  return { wrapper, keys };
}

// Her consents and contacts, and the patient row (the primary contact is mirrored on it, and a
// deactivated patient leaves the lists), must all be re-read after any change.
const BOTH = [
  JSON.stringify(["patient-record", "p1"]),
  JSON.stringify(["patients"]),
];

describe("what a change refreshes", () => {
  it("recording an answer", async () => {
    stubNgoApi({
      "POST /api/patients/p1/consents/": {
        status: 201,
        body: { changed: true },
      },
    });
    const { wrapper, keys } = setup();
    const { result } = renderHook(() => useRecordConsent("p1"), { wrapper });
    await act(async () => {
      await result.current.mutateAsync({
        purpose: "family_alerts",
        status: "granted",
      });
    });
    for (const k of BOTH) expect(keys()).toContain(k);
  });

  it("adding a contact", async () => {
    stubNgoApi({
      "POST /api/patients/p1/emergency-contacts/": { status: 201, body: {} },
    });
    const { wrapper, keys } = setup();
    const { result } = renderHook(() => useCreateContact("p1"), { wrapper });
    await act(async () => {
      await result.current.mutateAsync({
        name: "A",
        relation: "B",
        phone: "1",
      });
    });
    for (const k of BOTH) expect(keys()).toContain(k);
  });

  it("changing a contact", async () => {
    stubNgoApi({
      "PATCH /api/patients/p1/emergency-contacts/c1/": { body: {} },
    });
    const { wrapper, keys } = setup();
    const { result } = renderHook(() => useUpdateContact("p1"), { wrapper });
    await act(async () => {
      await result.current.mutateAsync({ id: "c1", changes: { phone: "2" } });
    });
    for (const k of BOTH) expect(keys()).toContain(k);
  });

  it("removing a contact", async () => {
    stubNgoApi({
      "DELETE /api/patients/p1/emergency-contacts/c1/": { status: 204 },
    });
    const { wrapper, keys } = setup();
    const { result } = renderHook(() => useDeleteContact("p1"), { wrapper });
    await act(async () => {
      await result.current.mutateAsync("c1");
    });
    for (const k of BOTH) expect(keys()).toContain(k);
  });

  it("deactivating her", async () => {
    stubNgoApi({ "POST /api/patients/p1/deactivate/": { body: {} } });
    const { wrapper, keys } = setup();
    const { result } = renderHook(() => useDeactivatePatient("p1"), {
      wrapper,
    });
    await act(async () => {
      await result.current.mutateAsync({});
    });
    for (const k of BOTH) expect(keys()).toContain(k);
  });

  it("reactivating her", async () => {
    stubNgoApi({ "POST /api/patients/p1/reactivate/": { body: {} } });
    const { wrapper, keys } = setup();
    const { result } = renderHook(() => useReactivatePatient("p1"), {
      wrapper,
    });
    await act(async () => {
      await result.current.mutateAsync(undefined);
    });
    for (const k of BOTH) expect(keys()).toContain(k);
  });

  it("refreshes nothing when the server refuses", async () => {
    stubNgoApi({
      "POST /api/patients/p1/deactivate/": {
        status: 403,
        body: { detail: "No." },
      },
    });
    const { wrapper, keys } = setup();
    const { result } = renderHook(() => useDeactivatePatient("p1"), {
      wrapper,
    });
    await act(async () => {
      await result.current.mutateAsync({}).catch(() => undefined);
    });
    expect(keys()).toEqual([]);
  });
});
