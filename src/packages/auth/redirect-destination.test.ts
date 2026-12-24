import { describe, expect, it } from "vite-plus/test";
import { destinationOf } from "./redirect-destination";

describe("redirect destination", () => {
    it("names loopback addresses, websites and app schemes", () => {
        expect(destinationOf("http://127.0.0.1:47681/callback")).toBe("this computer");
        expect(destinationOf("http://localhost/callback")).toBe("this computer");
        expect(destinationOf("https://claude.ai/api/mcp/auth_callback")).toBe("claude.ai");
        expect(destinationOf("cursor://anysphere.cursor-mcp/oauth/callback")).toBe("the cursor app");
        // A lookalike host is shown as it is.
        expect(destinationOf("https://localhost.example.com/cb")).toBe("localhost.example.com");
    });
});
