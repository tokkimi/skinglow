export const address = (s: { street: string; zip: string; city: string }) => [s.street, `${s.zip} ${s.city}`].filter(Boolean).join(", ");
