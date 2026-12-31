import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ThemeProvider } from "@emotion/react";
import { describe, expect, it, vi } from "vitest";
import { woodTheme } from "../../../../assets/themes";
import { FieldTypes } from "../../../constants/FieldTypes";
import TableWrapper from "../TableWrapper";

const columns = [
  { id: "name", label: "Name", type: FieldTypes.TEXT },
  { id: "quantity", label: "Quantity", type: FieldTypes.NUMBER },
];

const rows = [{ id: 8, name: "Drill", quantity: 3 }];

function renderTable(props = {}) {
  return render(
    <ThemeProvider theme={woodTheme}>
      <TableWrapper
        cols={columns}
        data={rows}
        {...props}
      />
    </ThemeProvider>,
  );
}

describe("TableWrapper", () => {
  it("renders column headings and row values", () => {
    renderTable();

    expect(screen.getByRole("columnheader", { name: "Name" })).toBeTruthy();
    expect(screen.getByRole("columnheader", { name: "Quantity" })).toBeTruthy();
    expect(screen.getByText("Drill")).toBeTruthy();
    expect(screen.getByText("3")).toBeTruthy();
  });

  it("reports the row id when a data cell is clicked", () => {
    const onRowClick = vi.fn();
    renderTable({ onRowClick });

    fireEvent.click(screen.getByRole("cell", { name: "Drill" }));

    expect(onRowClick).toHaveBeenCalledWith(8);
  });

  it("updates an edited row and saves the updated data", () => {
    const onSave = vi.fn();
    renderTable({ canEdit: true, onSave });

    fireEvent.click(screen.getByTestId("EditIcon").closest("button"));
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "Cordless drill" },
    });
    fireEvent.click(screen.getByTestId("SaveIcon").closest("button"));

    expect(onSave).toHaveBeenCalledWith({
      id: 8,
      name: "Cordless drill",
      quantity: 3,
    });
  });

  it("passes the deleted row to the delete handler", () => {
    const onDelete = vi.fn();
    renderTable({ onDelete });

    fireEvent.click(screen.getByRole("button", { name: "delete" }));

    expect(onDelete).toHaveBeenCalledWith(rows[0]);
  });

  it("expands a row to show its nested table", async () => {
    renderTable({
      data: [{ ...rows[0], parts: [{ name: "Screw" }] }],
      expandedTable: {
        title: "Parts",
        cols: [{ id: "name", label: "Part", type: FieldTypes.TEXT }],
        dataCol: "parts",
      },
    });

    expect(screen.queryByRole("table", { name: "Parts" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "expand row" }));

    expect(await screen.findByRole("table", { name: "Parts" })).toBeTruthy();
    await waitFor(() => {
      expect(screen.getByText("Screw")).toBeTruthy();
    });
  });

  it("reports the next page through the pagination callback", () => {
    const onPage = vi.fn();
    renderTable({
      pagination: { page: 1, perPage: 5, total: 12, totalPages: 3 },
      onPage,
    });

    fireEvent.click(screen.getByRole("button", { name: "Go to next page" }));

    expect(onPage).toHaveBeenCalledWith({ perPage: 5, page: 2 });
  });
});
