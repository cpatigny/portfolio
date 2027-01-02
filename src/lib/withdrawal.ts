export const declaration =
  "Je vous informe de ma décision de me rétracter du contrat identifié ci-dessous, conclu avec Clément Patigny EI.";
export const receiptNotice =
  "Cet accusé atteste la réception de la déclaration. Il ne préjuge pas des conditions d’exercice du droit de rétractation.";
export const endpoint = "/api/retractation";
export const limits = {
  firstName: 80,
  lastName: 80,
  contract: 500,
  email: 254,
};
export type Details = Record<keyof typeof limits, string>;
export function validField(key: keyof Details, value: string) {
  if (
    !value.trim() ||
    value.length > limits[key] ||
    /\p{Cc}|\p{Bidi_Control}|\p{Zl}|\p{Zp}/u.test(value)
  )
    return false;
  if (key === "email") {
    const [local, domain, extra] = value.trim().split("@");
    return (
      extra === undefined &&
      !!local &&
      !!domain &&
      local.length <= 64 &&
      /^[a-z0-9.!#$%&'*+/=?^_{|}~-]+$/i.test(local) &&
      !local.startsWith(".") &&
      !local.endsWith(".") &&
      !local.includes("..") &&
      domain.includes(".") &&
      domain
        .split(".")
        .every((label) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label))
    );
  }
  return key === "contract" || /\p{L}/u.test(value);
}
export function parseDetails(value: unknown): Details | null {
  if (!value || typeof value !== "object") return null;
  const field = (key: keyof Details) => {
    const v = Reflect.get(value, key);
    return typeof v === "string" && validField(key, v) ? v.trim() : "";
  };
  const firstName = field("firstName"),
    lastName = field("lastName"),
    contract = field("contract"),
    email = field("email");
  if (!firstName || !lastName || !contract || !email) return null;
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
