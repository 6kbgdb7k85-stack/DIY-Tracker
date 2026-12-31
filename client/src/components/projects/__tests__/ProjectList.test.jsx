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
  calls: {},
  setters: {},
}));

vi.mock("../../../common/utils/useFetch", () => ({
  default: (url, method = "GET") => {
    const key = `${url}|${method}`;
    return {
      response: fetchState.responses[key] ?? null,
      loading: false,
      runFetch: fetchState.calls[key],
      setResponse: fetchState.setters[key],
    };
  },
}));

vi.mock("../../../common/components/Table/TableWrapper", () => ({
  default: ({ cols, data, onPage, onRowClick, onChange, onSave, onDelete }) => {
    const table = cols[0].id === "completed" ? "projects" : "tools";
    return (
      <section aria-label={`${table} table`}>
        <div data-testid={`${table}-rows`}>
          {data.map((row) => row.name).join(",")}
        </div>
        <button onClick={() => onPage({ page: 2, perPage: 5 })}>
          {table} next page
        </button>
        <button onClick={() => onRowClick(42)}>{table} open row</button>
        <button onClick={() => onChange({ rowId: 42, id: "completed", value: true })}>
          {table} change row
        </button>
        <button onClick={() => onSave({ id: 42, name: "Updated" })}>
          {table} update row
        </button>
        <button onClick={() => onSave({ name: "New item" })}>
          {table} create row
        </button>
        <button onClick={() => onDelete({ id: 42, name: "To delete" })}>
          {table} delete row
        </button>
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

import ProjectList from "../ProjectList";

const FETCH_KEYS = [
  "projects|GET",
  "projects|POST",
  "projects/:projectId|PATCH",
  "tools|GET",
  "tools/:toolId|DELETE",
];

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

function renderProjectList(initialEntry = "/projects") {
  const setHeader = vi.fn();
  const renderTree = () => (
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route element={<RouteContext setHeader={setHeader} />}>
          <Route
            path="/projects"
            element={
              <>
                <ProjectList />
                <LocationDisplay />
              </>
            }
          />
          <Route path="/projects/:projectId" element={<LocationDisplay />} />
          <Route path="/tools/:toolId" element={<LocationDisplay />} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
  const view = render(renderTree());

  return {
    ...view,
    rerenderProjectList: () => view.rerender(renderTree()),
    setHeader,
  };
}

beforeEach(() => {
  fetchState.responses = {};
  fetchState.calls = Object.fromEntries(FETCH_KEYS.map((key) => [key, vi.fn()]));
  fetchState.setters = Object.fromEntries(FETCH_KEYS.map((key) => [key, vi.fn()]));
});

describe("ProjectList", () => {
  it("sets the dashboard header and displays project and tool responses", async () => {
    fetchState.responses["projects|GET"] = {
      items: [{ id: 42, name: "Workshop" }],
      page: 1,
      per_page: 5,
      total: 1,
      total_pages: 1,
    };
    fetchState.responses["tools|GET"] = {
      items: [{ id: 9, name: "Drill" }],
      page: 1,
      per_page: 5,
      total: 1,
      total_pages: 1,
    };
    const { setHeader } = renderProjectList();

    await waitFor(() => {
      expect(screen.getByTestId("projects-rows").textContent).toBe("Workshop");
      expect(screen.getByTestId("tools-rows").textContent).toBe("Drill");
    });
    expect(setHeader).toHaveBeenCalledWith("Dashboard");
  });

  it("navigates to a project while preserving the dashboard as the previous location", async () => {
    renderProjectList();

    fireEvent.click(screen.getByRole("button", { name: "projects open row" }));

    await waitFor(() => {
      expect(screen.getByTestId("pathname").textContent).toBe("/projects/42");
      expect(screen.getByTestId("previous-location").textContent).toBe(
        "/projects",
      );
    });
  });

  it("requests the selected page for projects and tools", () => {
    renderProjectList();

    fireEvent.click(screen.getByRole("button", { name: "projects next page" }));
    fireEvent.click(screen.getByRole("button", { name: "tools next page" }));

    expect(fetchState.calls["projects|GET"]).toHaveBeenCalledWith({
      searchParams: [
        { key: "page", value: 2 },
        { key: "per_page", value: 5 },
      ],
    });
    expect(fetchState.calls["tools|GET"]).toHaveBeenCalledWith({
      searchParams: [
        { key: "page", value: 2 },
        { key: "per_page", value: 5 },
      ],
    });
  });

  it("uses the appropriate create and update requests for project and tool rows", () => {
    renderProjectList();

    fireEvent.click(screen.getByRole("button", { name: "projects update row" }));
    fireEvent.click(screen.getByRole("button", { name: "projects create row" }));
    fireEvent.click(screen.getByRole("button", { name: "tools update row" }));
    fireEvent.click(screen.getByRole("button", { name: "tools create row" }));

    expect(fetchState.calls["projects/:projectId|PATCH"]).toHaveBeenCalledWith({
      id: 42,
      name: "Updated",
      urlParams: [{ key: ":projectId", value: 42 }],
    });
    expect(fetchState.calls["projects|POST"]).toHaveBeenCalledWith({
      name: "New item",
    });
    expect(fetchState.calls["tools/:toolId|DELETE"]).toHaveBeenCalledWith({
      id: 42,
      name: "Updated",
      urlParams: [{ key: ":toolId", value: 42 }],
      method: "PATCH",
    });
    expect(fetchState.calls["tools|GET"]).toHaveBeenCalledWith({
      name: "New item",
      method: "POST",
    });
  });

  it("confirms project deletion through the delete request", async () => {
    renderProjectList();

    fireEvent.click(screen.getByRole("button", { name: "projects delete row" }));

    expect(await screen.findByRole("dialog")).toBeTruthy();
    expect(screen.getByText("Confirm Project: To delete")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Confirm delete" }));

    expect(fetchState.calls["projects/:projectId|PATCH"]).toHaveBeenCalledWith({
      urlParams: [{ key: ":projectId", value: 42 }],
      method: "DELETE",
    });
  });
});
