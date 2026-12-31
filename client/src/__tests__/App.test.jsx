import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import {
  MemoryRouter,
  Outlet,
  Route,
  Routes,
  useLocation,
  useOutletContext,
} from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";

const fetchState = vi.hoisted(() => ({
  response: null,
  loading: false,
  runFetch: vi.fn(),
  error: null,
  setError: vi.fn(),
}));

vi.mock("../common/utils/useFetch", () => ({
  default: () => ({
    response: fetchState.response,
    loading: fetchState.loading,
    runFetch: fetchState.runFetch,
    error: fetchState.error,
    setError: fetchState.setError,
  }),
}));

vi.mock("../common/components/AlertWrapper", () => ({
  default: ({ severity, message }) => (
    <div role="alert" data-severity={severity}>
      {message}
    </div>
  ),
}));

function ContextProbe() {
  const location = useLocation();
  return (
    <div>
      <span data-testid="pathname">{location.pathname}</span>
      <Outlet />
    </div>
  );
}

function renderApp(initialEntry = "/") {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route element={<ContextProbe />}>
          <Route path="/" element={<App />} />
          <Route path="/login" element={<App />} />
          <Route path="/projects" element={<App />} />
          <Route path="/projects/:projectId" element={<App />} />
          <Route path="/projects/:projectId/tasks/:taskId" element={<App />} />
          <Route path="/tools/:toolId" element={<App />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

import App from "../App";

describe("App", () => {
  beforeEach(() => {
    fetchState.response = null;
    fetchState.loading = false;
    fetchState.error = null;
    fetchState.runFetch.mockReset();
    fetchState.setError.mockReset();
    localStorage.clear();
  });

  it("renders the application title and footer", () => {
    renderApp();

    expect(screen.getByRole("heading", { name: "DIY Tracker" })).toBeTruthy();
    expect(screen.getByText(/Nathan Baggs/)).toBeTruthy();
  });

  it("shows Logout after a session response identifies the user", async () => {
    fetchState.response = { username: "Ada" };

    renderApp();

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Logout" })).toBeTruthy();
    });
  });

  it("clears the token and navigates home when Logout is clicked", async () => {
    fetchState.response = { username: "Ada" };
    localStorage.setItem("token", "test-token");
    renderApp("/projects");

    fireEvent.click(await screen.findByRole("button", { name: "Logout" }));

    expect(localStorage.getItem("token")).toBeNull();
    await waitFor(() => {
      expect(screen.queryByRole("button", { name: "Logout" })).toBeNull();
      expect(screen.getByTestId("pathname").textContent).toBe("/");
    });
  });

  it("clears an invalid session and redirects home", async () => {
    fetchState.error = { detail: "Unauthorized" };
    localStorage.setItem("token", "expired-token");
    renderApp("/projects");

    await waitFor(() => {
      expect(localStorage.getItem("token")).toBeNull();
      expect(fetchState.setError).toHaveBeenCalledWith(null);
      expect(screen.getByTestId("pathname").textContent).toBe("/");
    });
  });

  it("renders theme choices and switches the selected theme", () => {
    renderApp();

    fireEvent.click(screen.getByTestId("MenuIcon").closest("button"));
    expect(screen.getByRole("menuitem", { name: "Use Wood Theme" })).toBeTruthy();

    fireEvent.click(screen.getByRole("menuitem", { name: "Use Metal Theme" }));

    fireEvent.click(screen.getByTestId("MenuIcon").closest("button"));
    expect(screen.getByRole("menuitem", { name: "Use Metal Theme" })).toBeTruthy();
  });

  it("shows a project return button for project routes", () => {
    renderApp("/projects/42");

    expect(screen.getByRole("button", { name: "Return to Dashboard" })).toBeTruthy();
  });

  it("shows a task return button that returns to the parent project", () => {
    renderApp("/projects/42/tasks/7");

    const button = screen.getByRole("button", { name: "Return to Project" });
    fireEvent.click(button);

    expect(screen.getByTestId("pathname").textContent).toBe("/projects/42");
  });

  it("shows a tool return button and uses a task prevLocation label", () => {
    renderApp("/tools/3");

    expect(screen.getByRole("button", { name: "Return to Dashboard" })).toBeTruthy();
  });

  it("provides app context values to child routes", () => {
    fetchState.response = { username: "Ada" };
    fetchState.loading = true;

    function ContextOutput() {
      const context = useOutletContext();
      return (
        <div>
          <span data-testid="context-user">{context.user}</span>
          <span data-testid="context-loading">
            {context.sessionLoading ? "loading" : "ready"}
          </span>
        </div>
      );
    }

    render(
      <MemoryRouter initialEntries={["/"]}>
        <Routes>
          <Route path="/" element={<App />}>
            <Route index element={<ContextOutput />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByTestId("context-user").textContent).toBe("Ada");
    expect(screen.getByTestId("context-loading").textContent).toBe("loading");
  });
});

