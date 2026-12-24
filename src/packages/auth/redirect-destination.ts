const LOOPBACK = ["localhost", "127.0.0.1", "[::1]"];

// Where an app receives its sign-in, in words. An app picks its own name, but not where access is sent.
export function destinationOf(redirectUri: string) {
    if (!URL.canParse(redirectUri)) return redirectUri;
    const { protocol, hostname } = new URL(redirectUri);
    // For a custom scheme such as "cursor:", the host part doesn't name the app.
    if (protocol !== "http:" && protocol !== "https:") return `the ${protocol.slice(0, -1)} app`;
    return LOOPBACK.includes(hostname) ? "this computer" : hostname;
}
