import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { FieldTypes } from "../../../constants/FieldTypes";
import TableCellWrapper from "../TableCellWrapper";

function renderCell(props) {
  const onChange = props.onChange || vi.fn();
  const result = render(
    <table>
      <tbody>
        <tr>
          <TableCellWrapper
            col={{ id: "title", name: "Title", type: FieldTypes.TEXT }}
            rowId={4}
            value="Build a shelf"
            isEdit={false}
            lookups={{}}
            onChange={onChange}
            {...props}
          />
        </tr>
      </tbody>
    </table>,
  );

  return { ...result, onChange };
}

describe("TableCellWrapper", () => {
  it("renders a text value when not editing", () => {
    renderCell({});

    expect(screen.getByRole("cell").textContent).toBe("Build a shelf");
  });

  it("renders a link for a linked non-editable value", () => {
    renderCell({ link: true });

    expect(
      screen.getByLabelText("To learn more about Build a shelf click here")
        .textContent,
    ).toBe("Build a shelf");
  });

  it("reports edited text with its row and column metadata", () => {
    const { onChange } = renderCell({ isEdit: true });
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "Build a table" },
    });

    expect(onChange).toHaveBeenCalledWith({
      rowId: 4,
      id: "title",
      value: "Build a table",
      type: FieldTypes.TEXT,
    });
  });

  it("converts edited number values to numbers", () => {
    const { onChange } = renderCell({
      col: { id: "quantity", name: "Quantity", type: FieldTypes.NUMBER },
      value: 2,
      isEdit: true,
    });
    fireEvent.change(screen.getByRole("spinbutton"), {
      target: { value: "7" },
    });

    expect(onChange).toHaveBeenCalledWith({
      rowId: 4,
      id: "quantity",
      value: 7,
      type: FieldTypes.NUMBER,
    });
  });

  it("reports the checked state of an editable checkbox", () => {
    const { onChange } = renderCell({
      col: { id: "completed", type: FieldTypes.CHECKBOX },
      value: false,
      isEdit: true,
    });
    fireEvent.click(screen.getByRole("checkbox", { name: "completed" }));

    expect(onChange).toHaveBeenCalledWith({
      rowId: 4,
      id: "completed",
      value: true,
      type: FieldTypes.CHECKBOX,
    });
  });

  it("renders the calculated value using the column calculation", () => {
    renderCell({
      col: {
        id: "total",
        type: FieldTypes.CALCULATED,
        calculation: (value) => `Total: ${value}`,
      },
      value: 15,
    });

    expect(screen.getByRole("cell").textContent).toBe("Total: 15");
  });
});
