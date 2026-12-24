import { getRequestHeaders } from "@tanstack/react-start/server";

import { createAuth } from "./auth";

// For server function handlers only: the signed-in user's id, or an error.
export async function requireUserId() {
    const session = await createAuth().api.getSession({ headers: getRequestHeaders() });
    if (!session) throw new Error("Unauthorized");
    return session.user.id;
}
