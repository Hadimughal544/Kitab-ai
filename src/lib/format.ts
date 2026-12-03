// Fixed locale and zone so server and client render the same text (no hydration mismatch).
const date = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" });

export const formatDate = (iso: string) => date.format(new Date(iso));
