import { beforeAll, describe, expect, it, vi } from "vitest";
import { waitFor } from "@testing-library/react";
import { createElement } from "react";

function mockPage(testId, text) {
  return () => createElement("div", { "data-testid": testId }, text);
}

vi.mock("../App.jsx", async () => {
  const React = await import("react");
  const { Outlet } = await import("react-router");
  return {
    default: () =>
      React.createElement(
        "div",
        { "data-testid": "app" },
        React.createElement(Outlet),
      ),
  };
});

vi.mock("../common/components/ProtectedRoute.jsx", async () => {
  const React = await import("react");
  const { Outlet } = await import("react-router");
  return {
    default: () => React.createElement(Outlet),
  };
});

vi.mock("../components/projects/ProjectLayout.jsx", async () => {
  const React = await import("react");
  const { Outlet } = await import("react-router");
  return {
    default: () => React.createElement(Outlet),
  };
});

vi.mock("../components/Home.jsx", () => ({
  default: mockPage("home", "Home page"),
}));

vi.mock("../components/auth/Login.jsx", () => ({
  default: mockPage("login", "Login page"),
}));

vi.mock("../components/auth/Signup.jsx", () => ({
  default: mockPage("signup", "Signup page"),
}));

vi.mock("../components/projects/ProjectList.jsx", () => ({
  default: mockPage("project-list", "Project list"),
}));

vi.mock("../components/projects/ProjectView.jsx", () => ({
  default: mockPage("project-view", "Project view"),
}));

vi.mock("../components/tasks/TaskView.jsx", () => ({
  default: mockPage("task-view", "Task view"),
}));

vi.mock("../components/tools/ToolView.jsx", () => ({
  default: mockPage("tool-view", "Tool view"),
}));

function navigate(path) {
  window.history.pushState({}, "", path);
  window.dispatchEvent(new PopStateEvent("popstate"));
}

describe("main application entry point", () => {
  beforeAll(async () => {
    window.history.pushState({}, "", "/");
    document.body.innerHTML = '<div id="root"></div>';
    await import("../main.jsx");
  });

  it("renders the application shell and home route at root", async () => {
    await waitFor(() => {
      expect(document.querySelector('[data-testid="app"]')).not.toBeNull();
      expect(document.querySelector('[data-testid="home"]')).not.toBeNull();
    });
  });

  it("renders public login and signup routes", async () => {
    navigate("/login");
    await waitFor(() => {
      expect(document.querySelector('[data-testid="login"]')).not.toBeNull();
    });

    navigate("/signup");
    await waitFor(() => {
      expect(document.querySelector('[data-testid="signup"]')).not.toBeNull();
    });
  });

  it("renders project and tool routes through protected layouts", async () => {
    navigate("/projects");
    await waitFor(() => {
      expect(document.querySelector('[data-testid="project-list"]')).not.toBeNull();
    });

    navigate("/projects/42");
    await waitFor(() => {
      expect(document.querySelector('[data-testid="project-view"]')).not.toBeNull();
    });

    navigate("/projects/42/tasks/7");
    await waitFor(() => {
      expect(document.querySelector('[data-testid="task-view"]')).not.toBeNull();
    });

    navigate("/tools/3");
    await waitFor(() => {
      expect(document.querySelector('[data-testid="tool-view"]')).not.toBeNull();
    });
  });
});
