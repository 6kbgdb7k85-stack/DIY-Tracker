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
  setters: {},
}));

vi.mock("../../../common/utils/useFetch", () => ({
  default: (url, method = "GET") => {
    const key = `${url}|${method}`;
    return {
      response: fetchState.responses[key] ?? null,
      loading: fetchState.loading[key] ?? false,
      runFetch: fetchState.calls[key],
      setResponse: fetchState.setters[key],
    };
  },
}));

vi.mock("../../../common/components/Table/TableWrapper", () => ({
  default: ({ cols, data, onRowClick, onSave, onDelete }) => {
    const table = cols.length === 5 ? "parts" : "tools";
    return (
      <section aria-label={`${table} table`}>
        <div data-testid={`${table}-rows`}>
          {data.map((row) => row.name).join(",")}
        </div>
        {onRowClick && (
          <button onClick={() => onRowClick(44)}>{table} open row</button>
        )}
        {onSave && (
          <>
            <button
              onClick={() =>
                onSave(
                  table === "parts"
                    ? { id: 31, name: "Updated board" }
                    : { id: 44, name: "Updated drill" },
                )
              }
            >
              {table} update row
            </button>
            <button
              onClick={() =>
                onSave({ name: table === "parts" ? "New board" : "New tool" })
              }
            >
              {table} create row
            </button>
          </>
        )}
        {onDelete && (
          <button
            onClick={() =>
              onDelete(
                table === "parts"
                  ? { id: 31, name: "Oak board" }
                  : { id: 44, name: "Drill" },
              )
            }
          >
            {table} delete row
          </button>
        )}
      </section>
    );
  },
}));

vi.mock("../../../common/components/ConfirmationDialog", () => ({
  default: ({ open, resource, confirmCallback, customMessage }) =>
    open ? (
      <div role="dialog">
        <span>
          Confirm {resource.resourceType}: {resource.name}
        </span>
        {customMessage && <span>{customMessage}</span>}
        <button onClick={() => confirmCallback(resource.id)}>Confirm delete</button>
      </div>
    ) : null,
}));

import TaskView from "../TaskView";

const FETCH_KEYS = [
  "projects/17/tasks/25|GET",
  "projects/17/tasks/25/parts|POST",
  "parts/:partId|PATCH",
  "tools|GET",
  "projects/17/tasks/25/tools|POST",
  "tools/:toolId|PATCH",
];

const task = {
  id: 25,
  name: "Install shelf",
  description: "Secure the shelf to the wall",
  completed: false,
  time: "2 hours",
  parts: [{ id: 31, name: "Oak board" }],
  tools: [{ id: 44, name: "Drill" }],
};

function RouteContext({ setHeader }) {
  return <Outlet context={{ setHeader }} />;
}

function LocationDisplay() {
  const location = useLocation();
  return (
    <div>
      <span data-testid="pathname">{location.pathname}</span>
      <span data-testid="previous-location">
        {location.state?.prevLocation}
      </span>
    </div>
  );
}

function renderTaskView(path = "/projects/17/tasks/25") {
  const setHeader = vi.fn();
  const renderTree = () => (
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<RouteContext setHeader={setHeader} />}>
          <Route
            path="/projects/:projectId/tasks/:taskId"
            element={
              <>
                <TaskView />
                <LocationDisplay />
              </>
            }
          />
          <Route path="/tools/:toolId" element={<LocationDisplay />} />
          <Route path="/projects" element={<LocationDisplay />} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
  const view = render(renderTree());

  return { ...view, setHeader };
}

function loadTask() {
  fetchState.responses["projects/17/tasks/25|GET"] = task;
  fetchState.responses["tools|GET"] = {
    items: [{ id: 44, name: "Drill" }],
  };
}

beforeEach(() => {
  fetchState.responses = {};
  fetchState.loading = {};
  fetchState.calls = Object.fromEntries(FETCH_KEYS.map((key) => [key, vi.fn()]));
  fetchState.setters = Object.fromEntries(
    FETCH_KEYS.map((key) => [key, vi.fn()]),
  );
});

describe("TaskView", () => {
  it("shows a loading state while the task request is pending", () => {
    fetchState.loading["projects/17/tasks/25|GET"] = true;

    renderTaskView();

    expect(screen.getByText("Loading...")).toBeTruthy();
  });

  it("shows access denied when the task is unavailable", () => {
    renderTaskView();

    expect(
      screen.getByRole("heading", {
        name: "You don't have access to this page",
      }),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Home" }));
    expect(screen.getByTestId("pathname").textContent).toBe("/projects");
  });

  it("renders task details and updates the page header", async () => {
    loadTask();
    const { setHeader } = renderTaskView();

    await waitFor(() => {
      expect(screen.getByText("Secure the shelf to the wall")).toBeTruthy();
      expect(screen.getByText("Pending - Estimated Time: 2 hours")).toBeTruthy();
      expect(screen.getByTestId("parts-rows").textContent).toBe("Oak board");
      expect(screen.getByTestId("tools-rows").textContent).toBe("Drill");
    });

    expect(setHeader).toHaveBeenCalledWith("Install shelf");
  });

  it("creates and updates parts and tools using their respective endpoints", () => {
    loadTask();
    renderTaskView();

    fireEvent.click(screen.getByRole("button", { name: "parts update row" }));
    fireEvent.click(screen.getByRole("button", { name: "parts create row" }));
    fireEvent.click(screen.getByRole("button", { name: "tools update row" }));
    fireEvent.click(screen.getByRole("button", { name: "tools create row" }));

    expect(fetchState.calls["parts/:partId|PATCH"]).toHaveBeenCalledWith({
      urlParams: [{ key: ":partId", value: 31 }],
      id: 31,
      name: "Updated board",
    });
    expect(fetchState.calls["projects/17/tasks/25/parts|POST"]).toHaveBeenCalledWith({
      name: "New board",
    });
    expect(fetchState.calls["tools/:toolId|PATCH"]).toHaveBeenCalledWith({
      id: 44,
      name: "Updated drill",
      add_task: "25",
      urlParams: [{ key: ":toolId", value: 44 }],
    });
    expect(
      fetchState.calls["projects/17/tasks/25/tools|POST"],
    ).toHaveBeenCalledWith({ name: "New tool" });
  });

  it("navigates to a tool with the task location recorded", async () => {
    loadTask();
    renderTaskView();

    fireEvent.click(screen.getByRole("button", { name: "tools open row" }));

    await waitFor(() => {
      expect(screen.getByTestId("pathname").textContent).toBe("/tools/44");
      expect(screen.getByTestId("previous-location").textContent).toBe(
        "/projects/17/tasks/25",
      );
    });
  });

  it("confirms removal of a tool from the task without deleting the tool", async () => {
    loadTask();
    renderTaskView();

    fireEvent.click(screen.getByRole("button", { name: "tools delete row" }));

    expect(await screen.findByRole("dialog")).toBeTruthy();
    expect(
      screen.getByText(/remove Tool "Drill" from this task/i),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Confirm delete" }));

    expect(fetchState.calls["tools/:toolId|PATCH"]).toHaveBeenCalledWith({
      urlParams: [{ key: ":toolId", value: 44 }],
      remove_task: "25",
    });
  });

  it("confirms deletion of a part", async () => {
    loadTask();
    renderTaskView();

    fireEvent.click(screen.getByRole("button", { name: "parts delete row" }));

    expect(await screen.findByRole("dialog")).toBeTruthy();
    expect(screen.getByText("Confirm Part: Oak board")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Confirm delete" }));

    expect(fetchState.calls["parts/:partId|PATCH"]).toHaveBeenCalledWith({
      urlParams: [{ key: ":partId", value: 31 }],
      method: "DELETE",
    });
  });
});
