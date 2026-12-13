import { describe, it, expect } from "vitest";
import React from "react";
// The component relies on the classic JSX transform and has no React import of its own.
(globalThis as { React?: typeof React }).React = React;
import { renderToStaticMarkup } from "react-dom/server";
import { TestimonialsSection } from "#root/components/template-system/shared/TestimonialsSection";

const render = (items: { imageUrl?: string }[]) =>
  renderToStaticMarkup(
    <TestimonialsSection
      variant='minimal'
      locale='en'
      testimonials={{
        enabled: true,
        items: items.map((i) => ({
          name: "Sara",
          rating: 5,
          review: "Lovely scent",
          ...i,
        })),
      }}
    />,
  );

describe("testimonial customer photo", () => {
  it("shows the photo big at the top, with review and name under it", () => {
    const html = render([{ imageUrl: "/uploads/sara.jpg" }]);
    expect(html).toContain('src="/uploads/sara.jpg"');
    expect(html).toContain("aspect-square");
    expect(html.indexOf("<img")).toBeLessThan(html.indexOf("Lovely scent"));
    expect(html.indexOf("Lovely scent")).toBeLessThan(html.indexOf("Sara</h3>"));
  });

  it("keeps the round placeholder when there is no photo", () => {
    const html = render([{}]);
    expect(html).not.toContain("<img");
    expect(html).toContain("rounded-full");
  });
});
