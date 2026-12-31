import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useLocation } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import useFetch from "../useFetch";

function FetchHarness({ url = "projects", method = "GET", onLoad = false, body }) {
  const fetchState = useFetch(url, method, onLoad);
  const location = useLocation();

  return (
    <>
      <span data-testid="loading">{String(fetchState.loading)}</span>
      <span data-testid="response">{JSON.stringify(fetchState.response)}</span>
      <span data-testid="error">{JSON.stringify(fetchState.error)}</span>
      <span data-testid="pathname">{location.pathname}</span>
      <button onClick={() => fetchState.runFetch(body)}>Fetch</button>
    </>
  );
}

function renderFetch(path = "/", props = {}) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route
          path="*"
          element={<FetchHarness {...props} />}
        />
      </Routes>
    </MemoryRouter>,
  );
}

afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
});

describe("useFetch", () => {
  it("does not fetch on load without a token and finishes loading", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    renderFetch("/", { onLoad: true });

    await waitFor(() => {
      expect(screen.getByTestId("loading").textContent).toBe("false");
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("fetches on load with the bearer token and stores the response", async () => {
    localStorage.setItem("token", "session-token");
    const fetchMock = vi.fn().mockResolvedValue({
      status: 200,
      ok: true,
      json: async () => ({ id: 1, name: "Workbench" }),
    });
    vi.stubGlobal("fetch", fetchMock);

    renderFetch("/", { url: "projects", onLoad: true });

    await waitFor(() => {
      expect(screen.getByTestId("response").textContent).toBe(
        '{"id":1,"name":"Workbench"}',
      );
    });
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/projects$/),
      {
        method: "GET",
        headers: { Authorization: "Bearer session-token" },
      },
    );
    expect(screen.getByTestId("loading").textContent).toBe("false");
  });

  it("compiles URL parameters and a method-override JSON request", async () => {
    localStorage.setItem("token", "session-token");
    const fetchMock = vi.fn().mockResolvedValue({
      status: 200,
      ok: true,
      json: async () => ({ saved: true }),
    });
    vi.stubGlobal("fetch", fetchMock);

    renderFetch("/", {
      url: "projects/:id",
      body: {
        urlParams: [{ key: ":id", value: 42 }],
        searchParams: [{ key: "page", value: 2 }],
        method: "PATCH",
        name: "Workshop",
      },
    });
    fireEvent.click(screen.getByRole("button", { name: "Fetch" }));

    await waitFor(() => {
      expect(screen.getByTestId("response").textContent).toBe('{"saved":true}');
    });
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/projects\/42\?&page=2$/),
      {
        method: "PATCH",
        headers: {
          Authorization: "Bearer session-token",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name: "Workshop" }),
      },
    );
  });

  it("stores a success response for a 204 request", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ status: 204, ok: true });
    vi.stubGlobal("fetch", fetchMock);

    renderFetch("/", { method: "DELETE" });
    fireEvent.click(screen.getByRole("button", { name: "Fetch" }));

    await waitFor(() => {
      expect(screen.getByTestId("response").textContent).toBe(
        '"delete successful"',
      );
    });
  });

  it("redirects on an unauthorized private-route request and exposes the error", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      status: 401,
      ok: false,
      json: async () => ({ message: "Unauthorized" }),
    });
    vi.stubGlobal("fetch", fetchMock);

    renderFetch("/projects", { url: "me" });
    fireEvent.click(screen.getByRole("button", { name: "Fetch" }));

    await waitFor(() => {
      expect(screen.getByTestId("pathname").textContent).toBe("/");
      expect(screen.getByTestId("error").textContent).toBe(
        '{"message":"Unauthorized","url":"me"}',
      );
    });
    expect(screen.getByTestId("loading").textContent).toBe("false");
  });
});
