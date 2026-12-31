import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import {
  MemoryRouter,
  Outlet,
  Route,
  Routes,
  useLocation,
} from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";

const fetchState = vi.hoisted(() => ({
  responses: {},
  loading: {},
  calls: {},
}));

vi.mock("../../../common/utils/useFetch", () => ({
  default: (url, method = "GET") => {
    const key = `${url}|${method}`;
    return {
      response: fetchState.responses[key] ?? null,
      loading: fetchState.loading[key] ?? false,
      runFetch: fetchState.calls[key],
    };
  },
}));

vi.mock("../../../common/components/Table/TableWrapper", () => ({
  default: ({ data }) => (
    <div data-testid="task-rows">{data.map((task) => task.name).join(",")}</div>
  ),
}));

import ToolView from "../ToolView";

const FETCH_KEYS = ["tools/12|GET", "tools/15|GET", "tools|POST"];

const tool = {
  id: 12,
  name: "Hammer",
  owned: false,
  cost: 20,
  tasks: [{ id: 7, name: "Build shelf" }],
};

function RouteContext({ setHeader }) {
  return <Outlet context={{ setHeader }} />;
}

function LocationDisplay() {
  const location = useLocation();
  return <span data-testid="pathname">{location.pathname}</span>;
}

function renderToolView(path = "/tools/12") {
  const setHeader = vi.fn();
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<RouteContext setHeader={setHeader} />}>
          <Route
            path="/tools/:toolId"
            element={
              <>
                <ToolView />
                <LocationDisplay />
              </>
            }
          />
          <Route path="/projects" element={<LocationDisplay />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );

  return { setHeader };
}

beforeEach(() => {
  fetchState.responses = {};
  fetchState.loading = {};
  fetchState.calls = Object.fromEntries(FETCH_KEYS.map((key) => [key, vi.fn()]));
});

describe("ToolView", () => {
  it("shows a loading state while either tool request is pending", () => {
    fetchState.loading["tools/12|GET"] = true;

    renderToolView();

    expect(screen.getByText("Loading")).toBeTruthy();
  });

  it("shows access denied when the tool is unavailable", () => {
    renderToolView();

    expect(
      screen.getByRole("heading", {
        name: "You don't have access to this page",
      }),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Home" }));
    expect(screen.getByTestId("pathname").textContent).toBe("/projects");
  });

  it("renders tool details and sets the page header from the tool name", async () => {
    fetchState.responses["tools/12|GET"] = tool;
    const { setHeader } = renderToolView();

    await waitFor(() => {
      expect(screen.getByText("Cost: 20")).toBeTruthy();
      expect(screen.getByTestId("task-rows").textContent).toBe("Build shelf");
    });
    expect(setHeader).toHaveBeenCalledWith("Hammer");
  });

  it("saves edited tool fields using a PATCH request", async () => {
    fetchState.responses["tools/12|GET"] = tool;
    renderToolView();

    await screen.findByRole("button", { name: "Edit" });
    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    fireEvent.change(screen.getByRole("textbox", { name: "name" }), {
      target: { value: "Claw hammer" },
    });
    fireEvent.click(screen.getByRole("checkbox", { name: "controlled" }));
    fireEvent.change(screen.getByRole("spinbutton", { name: "Cost" }), {
      target: { value: "35" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(fetchState.calls["tools/12|GET"]).toHaveBeenCalledWith({
      id: 12,
      name: "Claw hammer",
      owned: true,
      cost: 35,
      tasks: tool.tasks,
      method: "PATCH",
    });
  });

  it("discards edited values when Cancel is clicked", async () => {
    fetchState.responses["tools/12|GET"] = tool;
    renderToolView();

    await screen.findByRole("button", { name: "Edit" });
    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    fireEvent.change(screen.getByRole("textbox", { name: "name" }), {
      target: { value: "Temporary name" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("textbox", { name: "name" })).toBeNull();
    expect(screen.getByText("Cost: 20")).toBeTruthy();
  });

  it("navigates to the new tool after a create response", async () => {
    fetchState.responses["tools/12|GET"] = tool;
    fetchState.responses["tools/15|GET"] = {
      id: 15,
      name: "New tool",
      owned: true,
      cost: 0,
      tasks: [],
    };
    fetchState.responses["tools|POST"] = { id: 15 };
    renderToolView();

    await waitFor(() => {
      expect(screen.getByTestId("pathname").textContent).toBe("/tools/15");
      expect(screen.getByText("Cost: 0")).toBeTruthy();
    });
  });
});
