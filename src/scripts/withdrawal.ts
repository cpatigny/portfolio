import {
  endpoint,
  parseDetails,
  validField,
  parisTime,
  type Details,
} from "../lib/withdrawal";
interface Turnstile {
  render(node: HTMLElement, options: Record<string, unknown>): string;
  remove(id: string): void;
}
declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}
const unavailable =
  "Vérification indisponible. Réessayez ou envoyez votre déclaration par e-mail.";
async function widget() {
  const response = await fetch(endpoint, { signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error();
  const config = await response.json();
  if (typeof config?.siteKey !== "string") throw new Error();
  if (!window.turnstile)
    await new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      script.src =
        "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      const timer = setTimeout(() => reject(new Error()), 10000);
      script.onload = () => {
        clearTimeout(timer);
        resolve();
      };
      script.onerror = () => {
        clearTimeout(timer);
        reject(new Error());
      };
      document.head.append(script);
    });
  if (!window.turnstile) throw new Error();
  return { api: window.turnstile, sitekey: config.siteKey };
}
export function initWithdrawal() {
  const root = document.querySelector<HTMLElement>("#withdrawal")!;
  const form = root.querySelector("form")!;
  const review = root.querySelector("section")!;
  const title = review.querySelector("h2")!;
  const status = root.querySelector<HTMLElement>("[role=status]")!;
  const edit = root.querySelector<HTMLButtonElement>("#edit")!;
  const send = root.querySelector<HTMLButtonElement>("#confirm")!;
  const receipt = root.querySelector<HTMLElement>("#receipt")!;
  const retry = root.querySelector<HTMLElement>("#retry")!;
  let token = "",
    generation = 0,
    widgetId: string | undefined;
  let submission: (Details & { key: string }) | undefined;
  function clear() {
    generation++;
    send.disabled = true;
    token = "";
    retry.hidden = true;
    if (widgetId !== undefined) window.turnstile?.remove(widgetId);
    widgetId = undefined;
  }
  async function challenge() {
    clear();
    const version = generation;
    function fail() {
      if (version !== generation) return;
      send.disabled = true;
      token = "";
      retry.hidden = false;
      status.textContent = unavailable;
    }
    try {
      const { api, sitekey } = await widget();
      if (version !== generation) return;
      widgetId = api.render(root.querySelector<HTMLElement>("#challenge")!, {
        sitekey,
        action: "withdrawal",
        size: "compact",
        language: "fr",
        theme: "light",
        callback: (value: string) => {
          if (version === generation) {
            token = value;
            retry.hidden = true;
            send.disabled = false;
            if (status.textContent === unavailable) status.textContent = "";
          }
        },
        "error-callback": fail,
        "expired-callback": fail,
        "timeout-callback": fail,
      });
    } catch {
      fail();
    }
  }
  retry.querySelector("button")!.onclick = () => {
    status.textContent = "";
    void challenge();
  };
  const hints: Details = {
    firstName: "Indiquez un prénom comportant au moins une lettre.",
    lastName: "Indiquez un nom comportant au moins une lettre.",
    email: "Vérifiez votre adresse e-mail, par exemple nom@example.fr.",
    contract:
      "Indiquez une référence ou une description du contrat sur une ligne.",
  };
  form.addEventListener("input", (event) => {
    if (event.target instanceof HTMLInputElement)
      event.target.setCustomValidity("");
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    for (const key of Object.keys(hints) as (keyof Details)[]) {
      const input = form.elements.namedItem(key);
      if (input instanceof HTMLInputElement)
        input.setCustomValidity(validField(key, input.value) ? "" : hints[key]);
    }
    if (!form.reportValidity()) return;
    const details = parseDetails(Object.fromEntries(new FormData(form)));
    if (!details) {
      status.textContent =
        "Vérifiez les quatre champs. Utilisez du texte sur une seule ligne et une adresse e-mail valide.";
      return;
    }
    const previous = submission;
    if (
      !previous ||
      Object.entries(details).some(([k, v]) => Reflect.get(previous, k) !== v)
    )
      submission = { ...details, key: crypto.randomUUID() };
    root.querySelector("[data-name]")!.textContent =
      details.firstName + " " + details.lastName;
    root.querySelector("[data-contract]")!.textContent = details.contract;
    root.querySelector("[data-email]")!.textContent = details.email;
    status.textContent = "";
    form.hidden = true;
    review.hidden = false;
    title.focus();
    void challenge();
  });
  edit.onclick = () => {
    clear();
    status.textContent = "";
    review.hidden = true;
    form.hidden = false;
    form.querySelector("input")!.focus();
  };
  send.onclick = async () => {
    if (!submission || !token || send.disabled) return;
    const body = JSON.stringify({ ...submission, token });
    clear();
    edit.disabled = true;
    status.textContent = "Enregistrement en cours…";
    let error =
      "Impossible de confirmer la réception. Réessayez avec les mêmes informations ou écrivez-moi par e-mail.";
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        signal: AbortSignal.timeout(18000),
      });
      if (response.status === 429)
        error =
          "Trop de tentatives. Réessayez dans une minute ou envoyez votre déclaration par e-mail.";
      if (!response.ok) throw new Error();
      const result = await response.json();
      if (
        typeof result?.id !== "string" ||
        !Number.isSafeInteger(result.received) ||
        typeof result.accepted !== "boolean"
      )
        throw new Error();
      receipt.querySelector("[data-reference]")!.textContent =
        "Référence " + result.id;
      const timestamp = receipt.querySelector("time")!;
      timestamp.dateTime = new Date(result.received).toISOString();
      timestamp.textContent =
        "Déclaration envoyée le " + parisTime(result.received) + ".";
      receipt.querySelector("[data-delivery]")!.textContent = result.accepted
        ? "L’envoi de votre accusé par e-mail a été accepté par le service de messagerie."
        : "L’envoi de votre accusé est retardé. Conservez cette confirmation. Inutile de soumettre à nouveau la déclaration.";
      status.textContent = "";
      title.textContent = "Votre déclaration a bien été reçue.";
      root.querySelector<HTMLElement>("#actions")!.hidden = true;
      receipt.hidden = false;
      title.focus();
    } catch {
      edit.disabled = false;
      status.textContent = error;
      void challenge();
    }
  };
  root.querySelector<HTMLButtonElement>("#print")!.onclick = () =>
    window.print();
  form.hidden = false;
}
