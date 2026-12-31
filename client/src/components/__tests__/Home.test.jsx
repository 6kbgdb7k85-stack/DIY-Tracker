import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import {
  MemoryRouter,
  Outlet,
  Route,
  Routes,
  useLocation,
} from "react-router";
import { describe, expect, it, vi } from "vitest";
import Home from "../Home";

function ContextProvider({ setHeader }) {
  return <Outlet context={{ setHeader }} />;
}

function LocationDisplay({ title }) {
  const location = useLocation();
  return (
    <>
      <span data-testid="pathname">{location.pathname}</span>
      {title && <span>{title}</span>}
    </>
  );
}

function renderHome() {
  const setHeader = vi.fn();

  render(
    <MemoryRouter initialEntries={["/"]}>
      <Routes>
        <Route element={<ContextProvider setHeader={setHeader} />}>
          <Route
            path="/"
            element={
              <>
                <Home />
                <LocationDisplay />
              </>
            }
          />
          <Route
            path="/login"
            element={<LocationDisplay title="Login page" />}
          />
          <Route
            path="/signup"
            element={<LocationDisplay title="Signup page" />}
          />
        </Route>
      </Routes>
    </MemoryRouter>,
  );

  return { setHeader };
}

describe("Home", () => {
  it("sets the welcome header", () => {
    const { setHeader } = renderHome();

    expect(setHeader).toHaveBeenCalledWith("Welcome to DIY Tracker");
  });

  it("navigates to login when Login is clicked", async () => {
    renderHome();

    fireEvent.click(screen.getByRole("button", { name: "Login" }));

    await waitFor(() => {
      expect(screen.getByTestId("pathname").textContent).toBe("/login");
      expect(screen.getByText("Login page")).toBeTruthy();
    });
  });

  it("navigates to signup when Create Account is clicked", async () => {
    renderHome();

    fireEvent.click(screen.getByRole("button", { name: "Create Account" }));

    await waitFor(() => {
      expect(screen.getByTestId("pathname").textContent).toBe("/signup");
      expect(screen.getByText("Signup page")).toBeTruthy();
    });
  });
});
