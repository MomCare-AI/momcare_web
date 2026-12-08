import { vi } from "vitest";
import { configure } from "@testing-library/react";

// Testing Library waits 1s by default for something to appear (findBy*,
// waitFor). The component tests with animated step changes and mocked network
// delays take well under that on a quiet machine, but not when the whole suite
// runs at once on a busy one, which made the pre-commit hook fail at random on
// different tests. A real failure still fails, just a few seconds later.
configure({ asyncUtilTimeout: 5000 });

// authFetch tells other browser tabs about a sign-out over a BroadcastChannel.
// Vitest's worker threads share one process, so a test file that signs out in
// its cleanup would clear the token of a different file running at the same
// moment, and that file's next request failed at random. Tests never need the
// cross-tab message, so the channel is left out of them.
vi.stubGlobal("BroadcastChannel", undefined);
