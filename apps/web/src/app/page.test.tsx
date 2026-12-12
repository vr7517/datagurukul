import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import HomePage from "./page";

describe("HomePage", () => {
  it("renders Nexora Commerce workplace overview", () => {
    const html = renderToStaticMarkup(<HomePage />);
    expect(html).toContain("Nexora Commerce");
  });
});
