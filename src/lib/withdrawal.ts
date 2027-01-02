export const declaration =
  "Je vous informe de ma décision de me rétracter du contrat identifié ci-dessous, conclu avec Clément Patigny EI.";
export const endpoint = "/api/retractation";
export const limits = {
  firstName: 80,
  lastName: 80,
  contract: 500,
  email: 254,
};
export type Details = Record<keyof typeof limits, string>;
export function parseDetails(value: unknown): Details | null {
  if (!value || typeof value !== "object") return null;
  function field(key: keyof Details) {
    const v = Reflect.get(Object(value), key);
    if (
      typeof v !== "string" ||
      v.length > limits[key] ||
      /\p{Cc}|\p{Bidi_Control}|\p{Zl}|\p{Zp}/u.test(v)
    )
      return "";
    return v.trim();
  }
  const firstName = field("firstName"),
    lastName = field("lastName"),
    contract = field("contract"),
    email = field("email");
  if (
    !firstName ||
    !lastName ||
    !contract ||
    !/^[^\s<>(),;:"\\@]+@[^\s<>(),;:"\\@]+\.[^\s<>(),;:"\\@]+$/u.test(email)
  )
    return null;
  return { firstName, lastName, contract, email };
}
export function parisTime(time: number) {
  return (
    new Intl.DateTimeFormat("fr-FR", {
      dateStyle: "long",
      timeStyle: "long",
      timeZone: "Europe/Paris",
    }).format(time) + " (heure de Paris)"
  );
}
