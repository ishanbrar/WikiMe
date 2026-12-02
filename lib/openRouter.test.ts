import { afterEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_OPENROUTER_MODEL, openRouterChatCompletion, textModelFallbackChain } from "./openRouter";

afterEach(() => vi.unstubAllGlobals());

describe("OpenRouter model fallback", () => {
  it.each([404, 410])("advances immediately when a model returns %s", async (status) => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response("Model unavailable", { status }))
      .mockResolvedValueOnce(Response.json({ choices: [{ message: { content: "{}" } }] }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(openRouterChatCompletion("test", {}, {
      models: textModelFallbackChain("retired-model"),
    })).resolves.toBe("{}");
    const requested = fetchMock.mock.calls.map(([, request]) => JSON.parse(request.body).model);
    expect(requested).toEqual(["retired-model", DEFAULT_OPENROUTER_MODEL]);
  });

  it("stops on invalid credentials and keeps provider details out of the error", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response("Private provider response", { status: 401 }),
    );
    vi.stubGlobal("fetch", fetchMock);
    await expect(openRouterChatCompletion("test", {}, {
      models: textModelFallbackChain(DEFAULT_OPENROUTER_MODEL),
    })).rejects.toThrow("OpenRouter error (401).");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
