import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ConfirmationDialog from "../ConfirmationDialog";

const resource = { id: 12, resourceType: "project", name: "Workshop" };

describe("ConfirmationDialog", () => {
  it("renders the default confirmation message when open", () => {
    render(
      <ConfirmationDialog
        resource={resource}
        open
        setOpen={vi.fn()}
      />,
    );

    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(screen.getByText(/delete project "Workshop"/)).toBeTruthy();
    expect(screen.getByText("This action cannot be undone.")).toBeTruthy();
  });

  it("renders a custom message instead of the default confirmation text", () => {
    render(
      <ConfirmationDialog
        resource={resource}
        open
        setOpen={vi.fn()}
        customMessage="Remove this workshop?"
      />,
    );

    expect(screen.getByText("Remove this workshop?")).toBeTruthy();
    expect(screen.queryByText("This action cannot be undone.")).toBeNull();
  });

  it("closes without confirming when Cancel is clicked", () => {
    const setOpen = vi.fn();
    const confirmCallback = vi.fn();
    render(
      <ConfirmationDialog
        resource={resource}
        confirmCallback={confirmCallback}
        open
        setOpen={setOpen}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(setOpen).toHaveBeenCalledWith(false);
    expect(confirmCallback).not.toHaveBeenCalled();
  });

  it("closes and confirms the resource id when OK is clicked", () => {
    const setOpen = vi.fn();
    const confirmCallback = vi.fn();
    render(
      <ConfirmationDialog
        resource={resource}
        confirmCallback={confirmCallback}
        open
        setOpen={setOpen}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "OK" }));

    expect(setOpen).toHaveBeenCalledWith(false);
    expect(confirmCallback).toHaveBeenCalledWith(resource.id);
  });

  it("does not render the dialog when closed", () => {
    render(
      <ConfirmationDialog
        resource={resource}
        open={false}
        setOpen={vi.fn()}
      />,
    );

    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
