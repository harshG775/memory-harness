/**
 * Fetches OAuth client metadata (CIMD) on Cloudflare Workers.
 *
 * `@better-auth/cimd/node` can't run here: Workers doesn't implement the custom DNS `lookup` it relies on.
 * Unlike that transport, this one can't pin the resolved IP address (`fetch` doesn't expose it). It relies on
 * the Workers runtime having no route to private networks. Don't reuse it on a normal Node server.
 */
export async function fetchClientMetadataResource(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
    const request = new Request(input, init);
    const { protocol, hostname } = new URL(request.url);

    // Only public-looking DNS names: no IP addresses, single-label hosts or local suffixes.
    const isPublicName =
        hostname.includes(".") && !/^[\d.]+$/.test(hostname) && !/\.(localhost|local|internal)\.?$/i.test(hostname);
    if (protocol !== "https:" || !isPublicName) throw new TypeError("Client metadata URL must be a public HTTPS URL");

    // Redirects are returned to the caller, which rejects them.
    return fetch(request, { redirect: "manual" });
}
