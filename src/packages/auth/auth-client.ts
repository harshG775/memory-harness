import { oauthProviderClient } from "@better-auth/oauth-provider/client";
import { emailOTPClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
    plugins: [emailOTPClient(), oauthProviderClient()],
    fetchOptions: {
        // A request that never reaches the server would throw and leave forms waiting. Return it as an `error` instead.
        customFetchImpl: async (input, init) => {
            try {
                return await fetch(input, init);
            } catch {
                const message = "Can't reach the server. Check your connection, then try again.";
                return Response.json({ message }, { status: 503 });
            }
        },
    },
});
