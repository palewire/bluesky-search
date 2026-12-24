/** Read-only client for a made-up HTTP API. Replace the endpoint and types with your own. */

const API = "https://api.example.com/v1";
const TIMEOUT_MS = 20_000;

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

/** The key every request needs. */
export type Credentials = {
    apiKey: string;
};

/** What the example tool returns. */
export type Item = {
    id: string;
    name: string;
};

/** A failure the agent can read. Messages never contain the API key or the request address. */
export class ExampleError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "ExampleError";
    }
}

/**
 * Client with an injectable `fetch`, so tests never touch the network.
 *
 * Keep all HTTP in a class like this one, and keep `index.ts` as thin wiring.
 */
export class ExampleClient {
    private readonly fetchImpl: FetchLike;

    constructor(fetchImpl: FetchLike = (input, init) => fetch(input, init)) {
        this.fetchImpl = fetchImpl;
    }

    /**
     * Look up one item by ID.
     *
     * @param credentials - The API key to send.
     * @param id - The item ID.
     * @param signal - Optional abort signal from the host.
     * @returns The item.
     * @throws ExampleError when the request fails or the answer is not what we expect.
     */
    async lookup(credentials: Credentials, id: string, signal?: AbortSignal): Promise<Item> {
        const cleanId = id.trim();
        if (!/^[A-Za-z0-9_-]{1,64}$/.test(cleanId)) {
            throw new ExampleError(
                "The id must be 1 to 64 letters, digits, dashes or underscores.",
            );
        }
        const timeout = AbortSignal.timeout(TIMEOUT_MS);
        let response: Response;
        try {
            response = await this.fetchImpl(`${API}/items/${cleanId}`, {
                // Send the key in a header, never in the address.
                headers: { "X-API-Key": credentials.apiKey, Accept: "application/json" },
                signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
            });
        } catch {
            throw new ExampleError("The request failed before an answer came back.");
        }
        if (response.status === 401 || response.status === 403) {
            throw new ExampleError("The API refused the request. Check the API key.");
        }
        if (!response.ok) {
            throw new ExampleError(`The API answered HTTP ${response.status}.`);
        }
        const body: unknown = await response.json().catch(() => null);
        if (!body || typeof body !== "object") {
            throw new ExampleError("The API answer was not JSON.");
        }
        const { id: itemId, name } = body as Record<string, unknown>;
        if (typeof itemId !== "string" || typeof name !== "string") {
            throw new ExampleError("The API answer was missing the expected fields.");
        }
        return { id: itemId, name };
    }
}
