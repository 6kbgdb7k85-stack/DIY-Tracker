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

import Signup from "../Signup";

function LocationDisplay() {
  const location = useLocation();
  return <span data-testid="pathname">{location.pathname}</span>;
}

function renderSignup(initialEntry = "/signup") {
  const setUser = vi.fn();
  const appContext = { setUser };
  const renderTree = () => (
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route element={<Outlet context={appContext} />}>
          <Route
            path="/signup"
            element={
              <>
                <Signup />
                <LocationDisplay />
              </>
            }
          />
          <Route
            path="/login"
            element={
              <>
                <div>Login page</div>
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
        </Route>
      </Routes>
    </MemoryRouter>
  );
  const view = render(renderTree());

  return {
    ...view,
    rerenderSignup: () => view.rerender(renderTree()),
    setUser,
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

describe("Signup", () => {
  it("renders username and password fields with a login link", () => {
    renderSignup();

    expect(screen.getByRole("textbox", { name: "Username" })).toBeTruthy();
    expect(screen.getByLabelText("password")).toBeTruthy();
    expect(screen.getByRole("link", { name: "here" })).toBeTruthy();
  });

  it("submits the entered username and password", () => {
    renderSignup();

    fireEvent.change(screen.getByRole("textbox", { name: "Username" }), {
      target: { value: "ada" },
    });
    fireEvent.change(screen.getByLabelText("password"), {
      target: { value: "correct-horse" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create Account" }));

    expect(fetchState.runFetch).toHaveBeenCalledWith({
      username: "ada",
      password: "correct-horse",
    });
  });

  it("shows username validation messages from a signup error", () => {
    const { rerenderSignup } = renderSignup();

    fetchState.error = {
      fieldErrors: { username: ["Username is already taken", "Try another"] },
    };
    rerenderSignup();

    expect(
      screen.getByText("Username is already taken, Try another"),
    ).toBeTruthy();
  });

  it("stores the new session and navigates to projects after signup succeeds", async () => {
    const { rerenderSignup, setUser } = renderSignup();

    fetchState.response = { user: "ada", token: "signup-token" };
    rerenderSignup();

    await waitFor(() => {
      expect(screen.getByTestId("pathname").textContent).toBe("/projects");
    });
    expect(setUser).toHaveBeenCalledWith("ada");
    expect(localStorage.getItem("token")).toBe("signup-token");
  });

  it("navigates to login from the existing-account link", async () => {
    renderSignup();

    fireEvent.click(screen.getByRole("link", { name: "here" }));

    await waitFor(() => {
      expect(screen.getByTestId("pathname").textContent).toBe("/login");
      expect(screen.getByText("Login page")).toBeTruthy();
    });
  });
});
