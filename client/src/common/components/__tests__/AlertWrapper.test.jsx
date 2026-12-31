import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import AlertWrapper from "../AlertWrapper";

describe("AlertWrapper", () => {
  it("renders its message as an alert", () => {
    render(<AlertWrapper severity="error" message="Unable to save changes" />);

    expect(screen.getByRole("alert").textContent).toContain(
      "Unable to save changes",
    );
  });

  it("applies the supplied severity", () => {
    render(<AlertWrapper severity="success" message="Changes saved" />);

    expect(screen.getByRole("alert").className).toContain(
      "MuiAlert-colorSuccess",
    );
  });
});
