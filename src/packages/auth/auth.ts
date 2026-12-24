import { betterAuth } from "better-auth";
import { tanstackStartCookies } from "better-auth/tanstack-start";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "#/packages/db";
import { emailOTP, jwt } from "better-auth/plugins";
import { mcp } from "@better-auth/mcp";
import { cimd } from "@better-auth/cimd";
import { fetchClientMetadataResource } from "#/packages/auth/cimd-fetch";
import * as schema from "#/packages/db/schema/index";
import { env } from "#/env";

export const MCP_RESOURCE = `${env.SERVER_URL}/mcp`;

// Call once per request: Workers doesn't allow the database work this starts to run at module load.
export function createAuth() {
    return betterAuth({
        baseURL: env.SERVER_URL,
        database: drizzleAdapter(db, {
            provider: "sqlite",
            schema: schema,
        }),
        emailAndPassword: { enabled: true, requireEmailVerification: true },
        emailVerification: { autoSignInAfterVerification: true },
        rateLimit: { enabled: true },
        advanced: { ipAddress: { ipAddressHeaders: ["cf-connecting-ip"] } },
        disabledPaths: ["/token"],
        plugins: [
            jwt({ disableSettingJwtHeader: true }),
            emailOTP({
                overrideDefaultEmailVerification: true,
                // A code signs in an existing account only. Accounts are created on the sign-up page.
                disableSignUp: true,
                storeOTP: "hashed",
                // TODO: send by email. Until then the code is only printed in the server log.
                async sendVerificationOTP({ email, otp, type }) {
                    console.log(`[email-otp] ${type} code for ${email}: ${otp}`);
                },
            }),
            mcp({
                loginPage: "/sign-in",
                consentPage: "/consent",
                resource: MCP_RESOURCE,
                // Fallback for AI clients that don't support CIMD yet.
                allowDynamicClientRegistration: true,
                allowUnauthenticatedClientRegistration: true,
            }),
            cimd({
                fetchClientMetadataResource,
                metadataProfile: "mcp-2026-07-28",
            }),
            tanstackStartCookies(),
        ],
    });
}
