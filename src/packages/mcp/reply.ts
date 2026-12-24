export const reply = (value: unknown) => ({ content: [{ type: "text" as const, text: JSON.stringify(value) }] });
