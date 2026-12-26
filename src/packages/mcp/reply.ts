// ChatGPT shows the model `{}` for a reply with a `content` key of its own, so a file's text goes out as `text`.
export const asText = <T extends { content: string }>({ content, ...file }: T) => ({ ...file, text: content });

export const reply = (value: unknown) => ({ content: [{ type: "text" as const, text: JSON.stringify(value) }] });
