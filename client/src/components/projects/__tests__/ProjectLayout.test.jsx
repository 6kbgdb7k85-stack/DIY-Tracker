import { fireEvent, render, screen } from "@testing-library/react";
import {
  MemoryRouter,
  Outlet,
  Route,
  Routes,
  useOutletContext,
} from "react-router";
import { describe, expect, it, vi } from "vitest";
import ProjectLayout from "../ProjectLayout";

function ContextProvider({ context }) {
  return <Outlet context={context} />;
}

function NestedPage() {
  const context = useOutletContext();

  return (
    <>
      <div>Nested project page for {context.user}</div>
      <button onClick={() => context.setHeader("Project tasks")}>
        Set page header
      </button>
    </>
  );
}

describe("ProjectLayout", () => {
  it("renders its nested route and forwards the outlet context", () => {
    const setHeader = vi.fn();
    const context = { user: "Ada", setHeader };

    render(
      <MemoryRouter initialEntries={["/projects"]}>
        <Routes>
          <Route element={<ContextProvider context={context} />}>
            <Route element={<ProjectLayout />}>
              <Route path="/projects" element={<NestedPage />} />
            </Route>
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText("Nested project page for Ada")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Set page header" }));

    expect(setHeader).toHaveBeenCalledWith("Project tasks");
  });
});
