import { templateConfig } from "#root/components/template-system/templateConfig";

/**
 * The server renders synchronously, so every template must be in memory before
 * it starts. Costs nothing after the first request.
 */
export async function onBeforeRenderHtml() {
  await Promise.all(
    Object.values(templateConfig)
      .flat()
      .map((entry) => entry.component.preload()),
  );
}
