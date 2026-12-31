import { describe, expect, it, vi } from "vitest";
import {
  handleAddPagination,
  handleDeletePagination,
} from "../handlePagination";

describe("handleDeletePagination", () => {
  it("keeps the current page when rows remain there after deletion", () => {
    const getCall = vi.fn();

    handleDeletePagination(
      { page: 2, perPage: 5, total: 8 },
      getCall,
    );

    expect(getCall).toHaveBeenCalledWith({
      searchParams: [
        { key: "page", value: 2 },
        { key: "per_page", value: 5 },
      ],
    });
  });

  it("moves to the previous page when deleting the last row on a page", () => {
    const getCall = vi.fn();

    handleDeletePagination(
      { page: 2, perPage: 5, total: 6 },
      getCall,
    );

    expect(getCall).toHaveBeenCalledWith({
      searchParams: [
        { key: "page", value: 1 },
        { key: "per_page", value: 5 },
      ],
    });
  });

  it("stays on page one when deleting its only remaining row", () => {
    const getCall = vi.fn();

    handleDeletePagination(
      { page: 1, perPage: 5, total: 1 },
      getCall,
    );

    expect(getCall).toHaveBeenCalledWith({
      searchParams: [
        { key: "page", value: 1 },
        { key: "per_page", value: 5 },
      ],
    });
  });
});

describe("handleAddPagination", () => {
  it("advances the page when adding a row fills the current page", () => {
    const getCall = vi.fn();

    handleAddPagination({ page: 1, perPage: 5, total: 5 }, getCall);

    expect(getCall).toHaveBeenCalledWith({
      searchParams: [
        { key: "page", value: 2 },
        { key: "perPage", value: 5 },
      ],
    });
  });

  it("keeps the current page when it still has room after adding", () => {
    const getCall = vi.fn();

    handleAddPagination({ page: 1, perPage: 5, total: 3 }, getCall);

    expect(getCall).toHaveBeenCalledWith({
      searchParams: [
        { key: "page", value: 1 },
        { key: "perPage", value: 5 },
      ],
    });
  });
});
