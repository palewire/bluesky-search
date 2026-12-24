import { defineToolPlugin } from "openclaw/plugin-sdk/tool-plugin";
import { Type } from "typebox";
import { ExampleClient } from "./example-client.js";
import { resolveCredentials } from "./credentials.js";

const client = new ExampleClient();

export default defineToolPlugin({
    id: "example-plugin",
    name: "Example Plugin",
    description: "A template plugin with one read-only tool. Replace this text.",
    // contracts.tools lets OpenClaw load the plugin only when one of its tools is needed.
    activation: { onStartup: false },
    configSchema: Type.Object(
        {
            apiKey: Type.Optional(
                Type.String({
                    description: "API key. Prefer the EXAMPLE_API_KEY environment variable.",
                }),
            ),
        },
        { additionalProperties: false },
    ),
    tools: (tool) => [
        tool({
            name: "example_lookup",
            label: "Example lookup",
            description: "Look up one item by ID. Read-only.",
            parameters: Type.Object(
                { id: Type.String({ description: "The item ID." }) },
                { additionalProperties: false },
            ),
            execute: async (params, config, context) =>
                client.lookup(resolveCredentials(config), params.id, context.signal),
        }),
    ],
});
