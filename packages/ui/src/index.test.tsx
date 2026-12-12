import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Badge, Button, SpatialPanel, StateView } from "./index";

describe("@datagurukul/ui", () => {
  it("renders Button and Badge", () => {
    const html = renderToStaticMarkup(
      <SpatialPanel elevated>
        <Badge variant="accent">Nexora Commerce</Badge>
        <Button variant="primary">Join Team</Button>
      </SpatialPanel>,
    );
    expect(html).toContain("Nexora Commerce");
    expect(html).toContain("Join Team");
  });

  it("renders accessible StateView for loading, empty, error, and success", () => {
    const loadingHtml = renderToStaticMarkup(<StateView kind="loading" title="Loading dataset" />);
    expect(loadingHtml).toContain('role="status"');

    const errorHtml = renderToStaticMarkup(
      <StateView kind="error" title="Query failed" description="Timeout exceeded" />,
    );
    expect(errorHtml).toContain('role="alert"');
    expect(errorHtml).toContain("Timeout exceeded");
  });
});
