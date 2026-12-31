import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import {
  MemoryRouter,
  Outlet,
  Route,
  Routes,
  useLocation,
} from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const fetchState = vi.hoisted(() => ({
  response: null,
  error: null,
  runFetch: vi.fn(),
}));

vi.mock("../../../common/utils/useFetch", () => ({
  default: () => ({
    response: fetchState.response,
    isLoading: false,
    runFetch: fetchState.runFetch,
    error: fetchState.error,
  }),
}));

import Login from "../Login";

function LocationDisplay() {
  const location = useLocation();
  return <span data-testid="pathname">{location.pathname}</span>;
}

function renderLogin(initialEntry = "/login") {
  const setUser = vi.fn();
  const setAlerts = vi.fn();
  const appContext = { setUser, setAlerts };
  const renderTree = () => (
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route element={<Outlet context={appContext} />}>
          <Route
            path="/login"
            element={
              <>
                <Login />
                <LocationDisplay />
              </>
            }
          />
          <Route
            path="/signup"
            element={
              <>
                <div>Signup page</div>
                <LocationDisplay />
              </>
            }
          />
          <Route
            path="/projects"
            element={
              <>
                <div>Projects page</div>
                <LocationDisplay />
              </>
            }
          />
          <Route
            path="/previous"
            element={
              <>
                <div>Previous page</div>
                <LocationDisplay />
              </>
            }
          />
        </Route>
      </Routes>
    </MemoryRouter>
  );
  const view = render(renderTree());

  return {
    ...view,
    rerenderLogin: () => view.rerender(renderTree()),
    setUser,
    setAlerts,
  };
}

beforeEach(() => {
  fetchState.response = null;
  fetchState.error = null;
  fetchState.runFetch.mockReset();
  localStorage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Login", () => {
  it("renders username and password fields with a signup link", () => {
    renderLogin();

    expect(screen.getByRole("textbox", { name: "username" })).toBeTruthy();
    expect(screen.getByLabelText("password")).toBeTruthy();
    expect(screen.getByRole("link", { name: "here" })).toBeTruthy();
  });

  it("submits the entered username and password", () => {
    renderLogin();

    fireEvent.change(screen.getByRole("textbox", { name: "username" }), {
      target: { value: "ada" },
    });
    fireEvent.change(screen.getByLabelText("password"), {
      target: { value: "correct-horse" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Login" }));

    expect(fetchState.runFetch).toHaveBeenCalledWith({
      username: "ada",
      password: "correct-horse",
    });
  });

  it("stores the session and navigates to projects after login succeeds", async () => {
    const { rerenderLogin, setUser } = renderLogin();

    fetchState.response = { user: "ada", token: "token-123" };
    rerenderLogin();

    await waitFor(() => {
      expect(screen.getByTestId("pathname").textContent).toBe("/projects");
    });
    expect(setUser).toHaveBeenCalledWith("ada");
    expect(localStorage.getItem("token")).toBe("token-123");
  });

  it("returns to the originally requested page after login succeeds", async () => {
    const { rerenderLogin } = renderLogin({
      pathname: "/login",
      state: { from: { pathname: "/previous" } },
    });

    fetchState.response = { user: "ada", token: "token-123" };
    rerenderLogin();

    await waitFor(() => {
      expect(screen.getByTestId("pathname").textContent).toBe("/previous");
      expect(screen.getByText("Previous page")).toBeTruthy();
    });
  });

  it("adds login errors as timed alerts with a generated id", () => {
    vi.stubGlobal("crypto", { randomUUID: () => "generated-id" });
    const { rerenderLogin, setAlerts } = renderLogin();

    fetchState.error = { alert: { severity: "error", message: "Invalid login" } };
    rerenderLogin();

    expect(setAlerts).toHaveBeenCalledWith(expect.any(Function));
    const updateAlerts = setAlerts.mock.calls[0][0];
    expect(
      updateAlerts([{ id: "existing", message: "Previous alert" }]),
    ).toEqual([
      { id: "existing", message: "Previous alert" },
      {
        severity: "error",
        message: "Invalid login",
        id: "generated-id",
        timeRemaining: 5,
      },
    ]);
  });

  it("navigates to signup from the account link", async () => {
    renderLogin();

    fireEvent.click(screen.getByRole("link", { name: "here" }));

    await waitFor(() => {
      expect(screen.getByTestId("pathname").textContent).toBe("/signup");
      expect(screen.getByText("Signup page")).toBeTruthy();
    });
  });
});
