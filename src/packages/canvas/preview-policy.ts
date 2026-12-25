const CDNS = "https://cdn.jsdelivr.net https://cdnjs.cloudflare.com https://unpkg.com";

// What a previewed page may load. It can run its own scripts, but it can't send or fetch data.
const POLICY = [
    "default-src 'none'",
    `script-src 'unsafe-inline' ${CDNS}`,
    `style-src 'unsafe-inline' ${CDNS}`,
    `font-src data: ${CDNS}`,
    "img-src data: blob:",
    "media-src data: blob:",
    "form-action 'none'",
    "base-uri 'none'",
].join("; ");

// Puts the policy ahead of everything in the page. It goes after the doctype, which has to stay first.
export function withPolicy(html: string) {
    const doctype = /^\s*<!doctype[^>]*>/i.exec(html)?.[0] ?? "";
    return `${doctype}<meta http-equiv="Content-Security-Policy" content="${POLICY}">${html.slice(doctype.length)}`;
}
