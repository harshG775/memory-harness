export function formText(form: HTMLFormElement, name: string) {
    const value = new FormData(form).get(name);
    return typeof value === "string" ? value : "";
}

export const readRedirectSearch = (search: Record<string, unknown>): { redirect?: string } => ({
    redirect: typeof search.redirect === "string" ? search.redirect : undefined,
});

/** Where to go once a session exists. */
export function continueAfterAuth(data: unknown, redirect: string | undefined) {
    // An AI client's OAuth request lands on the sign-in pages with a signed query. The server then returns where to
    // go next, and the auth client follows it.
    if (data && typeof data === "object" && "url" in data && data.url) return;

    // Only follow paths on this site.
    const isLocalPath = redirect?.startsWith("/") && !redirect.startsWith("//") && !redirect.includes("\\");
    window.location.assign(isLocalPath ? redirect! : "/");
}

/** Moves between sign-in and sign-up without losing a pending OAuth request. */
export const switchPage = (path: "/sign-in" | "/sign-up") => window.location.assign(path + window.location.search);
