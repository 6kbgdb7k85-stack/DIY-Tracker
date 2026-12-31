import { render, screen, waitFor } from "@testing-library/react";
import {
  MemoryRouter,
  Outlet,
  Route,
  Routes,
  useLocation,
  useOutletContext,
} from "react-router";
import { describe, expect, it, vi } from "vitest";
import ProtectedRoute from "../ProtectedRoute";

function ContextProvider({ context }) {
  return <Outlet context={context} />;
}

function ProtectedContent() {
  const context = useOutletContext();
  return <div>Protected content for {context.user || context.session.username}</div>;
}

function LoginDestination() {
  const location = useLocation();
  return (
    <div>
      <span data-testid="current-path">{location.pathname}</span>
      <span data-testid="redirect-from">{location.state?.from?.pathname}</span>
    </div>
  );
}

function renderProtectedRoute(context, initialEntry = "/private") {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route element={<ContextProvider context={context} />}>
          <Route element={<ProtectedRoute />}>
            <Route path="/private" element={<ProtectedContent />} />
          </Route>
          <Route path="/login" element={<LoginDestination />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe("ProtectedRoute", () => {
  it("shows a loading message while the session is loading", () => {
    const checkMe = vi.fn();
    renderProtectedRoute({
      user: null,
      session: null,
      sessionLoading: true,
      checkMe,
    });

    expect(screen.getByText("...Loading")).toBeTruthy();
    expect(screen.queryByText(/Protected content/)).toBeNull();
    expect(checkMe).toHaveBeenCalledOnce();
  });

  it("renders nested content when the app context has a user", () => {
    renderProtectedRoute({
      user: "Ada",
      session: null,
      sessionLoading: false,
      checkMe: vi.fn(),
    });

    expect(screen.getByText("Protected content for Ada")).toBeTruthy();
  });

  it("renders nested content when the session has a username", () => {
    renderProtectedRoute({
      user: null,
      session: { username: "Ada" },
      sessionLoading: false,
      checkMe: vi.fn(),
    });

    expect(screen.getByText("Protected content for Ada")).toBeTruthy();
  });

  it("redirects unauthenticated users to login with the original location", async () => {
    renderProtectedRoute(
      {
        user: null,
        session: null,
        sessionLoading: false,
        checkMe: vi.fn(),
      },
      "/private?tab=tools",
    );

    await waitFor(() => {
      expect(screen.getByTestId("current-path").textContent).toBe("/login");
      expect(screen.getByTestId("redirect-from").textContent).toBe("/private");
    });
  });
});
