import { ExampleError, type Credentials } from "./example-client.js";

export const API_KEY_ENV_VAR = "EXAMPLE_API_KEY"; // pragma: allowlist secret

export type PluginConfig = {
    apiKey?: string;
};

/**
 * Work out which key a call uses.
 *
 * The key comes from the plugin config, then from the environment. A missing
 * value is named in the error, never printed.
 *
 * @param config - The plugin config the host passes to a tool.
 * @param env - The environment to read. Defaults to the process environment.
 * @returns The credentials.
 * @throws ExampleError when no key is set.
 */
export function resolveCredentials(
    config: PluginConfig | undefined,
    env: Record<string, string | undefined> = process.env,
): Credentials {
    const apiKey = (config?.apiKey ?? env[API_KEY_ENV_VAR] ?? "").trim();
    if (!apiKey) {
        throw new ExampleError(
            `No API key. Set ${API_KEY_ENV_VAR} in the Gateway environment, or set apiKey in the plugin config.`,
        );
    }
    return { apiKey };
}
