import { and, eq } from "drizzle-orm";

import { db } from "#/packages/db";
import { oauthAccessToken, oauthConsent, oauthRefreshToken } from "#/packages/db/schema";

import { destinationOf } from "./redirect-destination";

// An app is connected while its consent exists. The MCP route checks this on every request, because
// access tokens are JWTs: they can't be revoked and would keep working for an hour.
export async function isConnected(userId: string, clientId: string) {
    const consent = await db.query.oauthConsent.findFirst({ columns: { id: true }, where: { userId, clientId } });
    return Boolean(consent);
}

export async function listConnectedApps(userId: string) {
    const consents = await db.query.oauthConsent.findMany({
        columns: { clientId: true, createdAt: true },
        where: { userId },
        orderBy: { createdAt: "desc" },
        with: { client: { columns: { name: true, redirectUris: true } } },
    });

    return consents.map(({ clientId, createdAt, client }) => ({
        clientId,
        name: client.name || clientId,
        connectedAt: createdAt,
        // better-auth stores the list as JSON text.
        destinations: [...new Set((JSON.parse(client.redirectUris) as string[]).map(destinationOf))],
    }));
}

// Deleting the consent alone would leave the app's refresh token working, so the tokens go too.
export async function removeConnectedApp(userId: string, clientId: string) {
    await db.batch([
        db
            .delete(oauthAccessToken)
            .where(and(eq(oauthAccessToken.userId, userId), eq(oauthAccessToken.clientId, clientId))),
        db
            .delete(oauthRefreshToken)
            .where(and(eq(oauthRefreshToken.userId, userId), eq(oauthRefreshToken.clientId, clientId))),
        db.delete(oauthConsent).where(and(eq(oauthConsent.userId, userId), eq(oauthConsent.clientId, clientId))),
    ]);
}
