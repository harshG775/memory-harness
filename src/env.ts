import { createEnv } from "@t3-oss/env-core";
import { z } from "zod";

export const env = createEnv({
    server: {
        SERVER_URL: z.url(),
    },

    clientPrefix: "VITE_",

    client: {
        VITE_APP_TITLE: z.string().min(1).optional(),
    },

    runtimeEnv: { ...process.env, ...import.meta.env },

    emptyStringAsUndefined: true,
});
