import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  current: null as { id: string } | null,
  submit: vi.fn(), invalidate: vi.fn(), select: vi.fn(), navigate: vi.fn(),
}));
vi.mock("@/lib/company", () => ({ useCompany: () => ({ current: state.current, selectCompany: state.select, requireApproval: false }) }));
vi.mock("@tanstack/react-query", () => ({ useQueryClient: () => ({ invalidateQueries: state.invalidate }) }));
vi.mock("@tanstack/react-start", async (original) => ({ ...await original<typeof import("@tanstack/react-start")>(), useServerFn: () => state.submit }));
vi.mock("@tanstack/react-router", async (original) => ({ ...await original<typeof import("@tanstack/react-router")>(), useNavigate: () => state.navigate, Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span> }));
import { StartPage } from "./start";

describe("Saved company transition", () => {
  it("waits for the saved company to reach context before navigating to its dashboard", async () => {
    state.current = null;
    state.submit.mockResolvedValue({ id: "saved-company", pending: false });
    state.invalidate.mockResolvedValue(undefined);
    const view = render(<StartPage />);
    fireEvent.change(screen.getByRole("textbox", { name: /^Company name$/ }), { target: { value: "Real company" } });
    fireEvent.change(screen.getByRole("textbox", { name: "Company website" }), { target: { value: "https://linear.app" } });
    fireEvent.submit(screen.getByRole("button", { name: "Build my dashboard" }).closest("form") ?? document.body);
    await waitFor(() => expect(state.select).toHaveBeenCalledWith("saved-company"));
    expect(state.navigate).not.toHaveBeenCalled();
    state.current = { id: "saved-company" };
    await act(async () => { view.rerender(<StartPage />); });
    await waitFor(() => expect(state.navigate).toHaveBeenCalledWith({ to: "/", replace: true }));
    view.unmount();
  });
});