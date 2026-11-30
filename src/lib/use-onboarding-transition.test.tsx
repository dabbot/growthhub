import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useOnboardingTransition } from "./use-onboarding-transition";

describe("First company navigation", () => {
  it("opens the dashboard when an empty workspace gains its first real company", () => {
    const open = vi.fn();
    const hook = renderHook(({ id }) => useOnboardingTransition(id, "/start", open), { initialProps: { id: null as string | null } });
    expect(open).not.toHaveBeenCalled();
    hook.rerender({ id: "new-company" });
    expect(open).toHaveBeenCalledTimes(1);
    hook.rerender({ id: "new-company" });
    expect(open).toHaveBeenCalledTimes(1);
    hook.unmount();
  });
  it("allows an existing company to deliberately open the add-company form", () => {
    const open = vi.fn();
    const hook = renderHook(() => useOnboardingTransition("existing-company", "/start", open));
    expect(open).not.toHaveBeenCalled();
    hook.unmount();
  });
});