import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { describe, expect, it } from "vitest";
import AccessDenied from "../AccessDenied";

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location">{location.pathname}</div>;
}

function renderAccessDenied(initialEntry = "/denied") {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route
          path="/denied"
          element={
            <>
              <AccessDenied />
              <LocationProbe />
            </>
          }
        />
        <Route
          path="/projects"
          element={
            <>
              <LocationProbe />
              <div>Projects page</div>
            </>
          }
        />
      </Routes>
    </MemoryRouter>,
  );
}

describe("AccessDenied", () => {
  it("renders the access denied heading", () => {
    renderAccessDenied();

    expect(
      screen.getByRole("heading", {
        name: "You don't have access to this page",
      }),
    ).toBeTruthy();
  });

  it("renders a Home button", () => {
    renderAccessDenied();

    expect(screen.getByRole("button", { name: "Home" })).toBeTruthy();
  });

  it("navigates to projects when Home is clicked", () => {
    renderAccessDenied();

    fireEvent.click(screen.getByRole("button", { name: "Home" }));

    expect(screen.getByTestId("location").textContent).toBe("/projects");
    expect(screen.getByText("Projects page")).toBeTruthy();
  });
});
