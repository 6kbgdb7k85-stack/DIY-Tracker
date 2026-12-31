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
  default: ({ cols, data, totals, onPage, onRowClick, onSave, onDelete }) => {
    const table = { 3: "tools", 4: "tasks", 5: "parts" }[cols.length];
    return (
      <section aria-label={`${table} table`}>
        <div data-testid={`${table}-rows`}>
          {data.map((row) => row.name).join(",")}
        </div>
        {totals?.map((total) => (
          <span key={total.header}>
            {total.header}: {total.value}
          </span>
        ))}
        {onPage && (
          <button onClick={() => onPage({ page: 2, perPage: 5 })}>
            {table} next page
          </button>
        )}
        {onRowClick && (
          <button onClick={() => onRowClick(77)}>{table} open task</button>
        )}
        {onSave && (
          <>
            <button onClick={() => onSave({ id: 25, name: "Updated task" })}>
              {table} update task
            </button>
            <button onClick={() => onSave({ name: "New task" })}>
              {table} create task
            </button>
          </>
        )}
        {onDelete && (
          <button onClick={() => onDelete({ id: 25, name: "Cut wood" })}>
            {table} delete task
          </button>
        )}
      </section>
    );
  },
}));

vi.mock("../../../common/components/ConfirmationDialog", () => ({
  default: ({ open, resource, confirmCallback }) =>
    open ? (
      <div role="dialog">
        <span>
          Confirm {resource.resourceType}: {resource.name}
        </span>
        <button onClick={() => confirmCallback(resource.id)}>Confirm delete</button>
      </div>
    ) : null,
}));

import ProjectView from "../ProjectView";

const FETCH_KEYS = [
  "projects/17|GET",
  "projects/17/parts|GET",
  "projects/17/tools|GET",
  "projects/17/tasks/:taskId|DELETE",
  "projects/17/tasks|POST",
];

const project = {
  id: 17,
  name: "Workbench build",
  description: "Build a sturdy workbench",
  tasks: [{ id: 25, name: "Cut wood" }],
};

function RouteContext({ setHeader }) {
  return <Outlet context={{ setHeader }} />;
}

function LocationDisplay() {
  const location = useLocation();
  return <span data-testid="pathname">{location.pathname}</span>;
}

function renderProjectView(path = "/projects/17") {
  const setHeader = vi.fn();
  const renderTree = () => (
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<RouteContext setHeader={setHeader} />}>
          <Route
            path="/projects/:projectId"
            element={
              <>
                <ProjectView />
                <LocationDisplay />
              </>
            }
          />
          <Route
            path="/projects/:projectId/tasks/:taskId"
            element={<LocationDisplay />}
          />
          <Route path="/projects" element={<LocationDisplay />} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
  const view = render(renderTree());

  return {
    ...view,
    rerenderProjectView: () => view.rerender(renderTree()),
    setHeader,
  };
}

function loadProjectData() {
  fetchState.responses["projects/17|GET"] = project;
  fetchState.responses["projects/17/parts|GET"] = {
    items: [
      { name: "Lumber", amount_required: 4, amount_owned: 1, cost: 3 },
    ],
    page: 1,
    per_page: 5,
    total: 1,
    total_pages: 1,
  };
  fetchState.responses["projects/17/tools|GET"] = {
    items: [{ name: "Saw", owned: false, cost: 20 }],
    page: 1,
    per_page: 5,
    total: 1,
    total_pages: 1,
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

describe("ProjectView", () => {
  it("shows a loading state while the project request is pending", () => {
    fetchState.loading["projects/17|GET"] = true;

    renderProjectView();

    expect(screen.getByRole("heading", { name: "Project Loading" })).toBeTruthy();
  });

  it("shows access denied when no project is available", () => {
    renderProjectView();

    expect(
      screen.getByRole("heading", {
        name: "You don't have access to this page",
      }),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Home" }));
    expect(screen.getByTestId("pathname").textContent).toBe("/projects");
  });

  it("renders project information and calculates remaining part and tool costs", async () => {
    loadProjectData();
    const { setHeader } = renderProjectView();

    await waitFor(() => {
      expect(screen.getByText("Build a sturdy workbench")).toBeTruthy();
      expect(screen.getByTestId("tasks-rows").textContent).toBe("Cut wood");
    });
    expect(setHeader).toHaveBeenCalledWith("Workbench build");

    fireEvent.click(screen.getByRole("button", { name: "Parts" }));
    fireEvent.click(screen.getByRole("button", { name: "Tools" }));

    expect(screen.getByText("Parts Cost: $9")).toBeTruthy();
    expect(screen.getByText("Tools Cost: $20")).toBeTruthy();
  });

  it("navigates to the selected task", async () => {
    loadProjectData();
    renderProjectView();

    fireEvent.click(screen.getByRole("button", { name: "tasks open task" }));

    await waitFor(() => {
      expect(screen.getByTestId("pathname").textContent).toBe(
        "/projects/17/tasks/77",
      );
    });
  });

  it("sends create and update requests for task rows", () => {
    loadProjectData();
    renderProjectView();

    fireEvent.click(screen.getByRole("button", { name: "tasks update task" }));
    fireEvent.click(screen.getByRole("button", { name: "tasks create task" }));

    expect(fetchState.calls["projects/17/tasks/:taskId|DELETE"]).toHaveBeenCalledWith({
      id: 25,
      name: "Updated task",
      urlParams: [{ key: ":taskId", value: 25 }],
      method: "PATCH",
    });
    expect(fetchState.calls["projects/17/tasks|POST"]).toHaveBeenCalledWith({
      name: "New task",
    });
  });

  it("confirms task deletion with the task id", async () => {
    loadProjectData();
    renderProjectView();

    fireEvent.click(screen.getByRole("button", { name: "tasks delete task" }));

    expect(await screen.findByRole("dialog")).toBeTruthy();
    expect(screen.getByText("Confirm Task: Cut wood")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Confirm delete" }));

    expect(
      fetchState.calls["projects/17/tasks/:taskId|DELETE"],
    ).toHaveBeenCalledWith({
      urlParams: [{ key: ":taskId", value: 25 }],
    });
  });

  it("requests the selected page for parts and tools", () => {
    loadProjectData();
    renderProjectView();

    fireEvent.click(screen.getByRole("button", { name: "Parts" }));
    fireEvent.click(screen.getByRole("button", { name: "Tools" }));
    fireEvent.click(screen.getByRole("button", { name: "parts next page" }));
    fireEvent.click(screen.getByRole("button", { name: "tools next page" }));

    expect(fetchState.calls["projects/17/parts|GET"]).toHaveBeenCalledWith({
      searchParams: [
        { key: "page", value: 2 },
        { key: "per_page", value: 5 },
      ],
    });
    expect(fetchState.calls["projects/17/tools|GET"]).toHaveBeenCalledWith({
      searchParams: [
        { key: "page", value: 2 },
        { key: "per_page", value: 5 },
      ],
    });
  });
});
