// A site that may show an embed: an optional scheme, a host and an optional port. These go into a response
// header, so nothing else gets through.
const DOMAIN = /^(https?:\/\/)?((\*\.)?([a-z0-9-]+\.)+[a-z0-9-]+|localhost)(:\d{1,5})?$/;

export const MAX_DOMAINS = 20;

export const isDomain = (value: string) => value.length <= 255 && DOMAIN.test(value);

// What was typed in the field, as a list. A pasted page address keeps only the site.
export function parseDomains(text: string) {
    const entries = text
        .split(/[\s,]+/)
        .filter(Boolean)
        .map((entry) => entry.toLowerCase().replace(/^((https?:\/\/)?[^/?#]*).*$/, "$1"));
    const domains = [...new Set(entries)];
    return { domains, invalid: domains.find((domain) => !isDomain(domain)) };
}

// Who may put the page in a frame. The browser enforces it.
export function frameAncestors(domains: string[]) {
    return `frame-ancestors ${domains.filter(isDomain).join(" ") || "'none'"}`;
}

export const embedCode = (src: string, title: string) =>
    `<iframe src="${src}" title="${title}" width="100%" height="600" frameborder="0" allowfullscreen></iframe>`;
