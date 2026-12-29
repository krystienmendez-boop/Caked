import { createFileRoute, Link } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { PageIntro, btn } from "@/components/atelier";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  PARTNER_PLANS,
  planById,
  validatePartnerApplication,
  type PartnerTierId,
} from "@/lib/partners";

export const Route = createFileRoute("/partners")({
  validateSearch: (search: Record<string, unknown>): { apply?: PartnerTierId } => {
    const apply = search["apply"];
    return typeof apply === "string" && PARTNER_PLANS.some((plan) => plan.id === apply)
      ? { apply: apply as PartnerTierId }
      : {};
  },
  head: () => ({
    meta: [
      { title: "For Bakeries — Caked" },
      {
        name: "description",
        content:
          "Monthly Caked partner plans for home bakers, custom bakeries and featured partners. Cancel anytime.",
      },
      { property: "og:title", content: "For Bakeries — Caked" },
      {
        property: "og:description",
        content: "Join Caked as a bakery partner and receive customer cake briefs.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Partners,
});

const field =
  "mt-2 h-12 w-full border border-input bg-card px-4 text-base text-foreground placeholder:text-muted-foreground/70 focus-visible:outline-2 focus-visible:outline-ring";

function Partners() {
  const { apply } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [open, setOpen] = useState(Boolean(apply));
  const [tier, setTier] = useState<PartnerTierId>(apply ?? "custom");
  const [bakeryName, setBakeryName] = useState("");
  const [presence, setPresence] = useState("");
  const [cityState, setCityState] = useState("");
  const [email, setEmail] = useState("");
  const [companyFax, setCompanyFax] = useState("");
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const openApply = (next: PartnerTierId) => {
    setTier(next);
    setSent(false);
    setError("");
    setOpen(true);
    void navigate({ to: ".", search: { apply: next }, replace: true });
  };

  const closeApply = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) void navigate({ to: ".", search: {}, replace: true });
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const checked = validatePartnerApplication({ bakeryName, presence, cityState, email, tier });
    if (!checked.ok) {
      setError(checked.error);
      toast.error(checked.error);
      return;
    }
    setSending(true);
    setError("");
    try {
      const response = await fetch("/api/partner-applications", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...checked.value, companyFax }),
      });
      const payload = (await response.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
      } | null;
      if (!response.ok || payload?.ok !== true) {
        const message = payload?.error || "The application could not be sent. Please try again.";
        setError(message);
        toast.error(message);
        return;
      }
      setSent(true);
      toast.success("Your bakery partner application was sent to Caked.");
    } catch {
      const message = "The application could not be sent. Please try again.";
      setError(message);
      toast.error(message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="pb-16">
      <PageIntro eyebrow="For Bakeries" title="Partner with Caked">
        Monthly plans for cake artists and bakeries. Every price ends in 5, and you can cancel
        anytime. Billing is not connected yet. Applications are sent to Caked for review.
      </PageIntro>

      <section className="mx-auto grid max-w-6xl gap-6 px-6 lg:grid-cols-3">
        {PARTNER_PLANS.map((plan) => (
          <article
            key={plan.id}
            className={`flex flex-col border bg-card p-6 ${
              plan.popular ? "border-gold shadow-atelier" : "border-border"
            }`}
          >
            {plan.popular ? (
              <p className="eyebrow text-gold-deep">Most Popular</p>
            ) : (
              <p className="eyebrow text-muted-foreground">Partner plan</p>
            )}
            <h2 className="mt-3 text-3xl text-primary">{plan.name}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{plan.audience}</p>
            <p className="mt-6 font-display text-5xl text-primary">
              ${plan.price}
              <span className="ml-1 text-lg text-muted-foreground">/mo</span>
            </p>
            <ul className="mt-6 space-y-3">
              {plan.perks.map((perk) => (
                <li key={perk} className="flex gap-3 text-sm leading-relaxed text-foreground">
                  <Check
                    aria-hidden
                    strokeWidth={1.5}
                    className="mt-0.5 size-4 shrink-0 text-gold-deep"
                  />
                  {perk}
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => openApply(plan.id)}
              className={btn({
                variant: plan.popular ? "gold" : "solid",
                className: "mt-8 w-full",
              })}
            >
              Apply for {plan.name}
            </button>
          </article>
        ))}
      </section>

      <section className="mx-auto mt-14 max-w-2xl px-6 text-center">
        <p className="eyebrow text-gold-deep">Onboarding</p>
        <h2 className="mt-3 text-3xl text-primary">Join as a bakery partner</h2>
        <p className="mt-3 leading-relaxed text-muted-foreground">
          Tell us about the bakery and choose a monthly plan. The application is sent to Caked for
          review. No card is charged today.
        </p>
        <button
          type="button"
          onClick={() => openApply("custom")}
          className={btn({ variant: "outline", className: "mt-7" })}
        >
          Apply / Join as a Bakery Partner
        </button>
        <p className="mt-6 text-sm text-muted-foreground">
          Looking for a baker instead?{" "}
          <Link to="/bakery" className="text-primary underline underline-offset-4">
            Find a Bakery
          </Link>
        </p>
      </section>

      <Dialog open={open} onOpenChange={closeApply}>
        <DialogContent className="max-h-[90svh] max-w-md overflow-y-auto">
          {sent ? (
            <>
              <DialogHeader>
                <DialogTitle className="font-display text-3xl font-medium text-primary">
                  Application received
                </DialogTitle>
                <DialogDescription>
                  Thank you. {bakeryName.trim() || "Your bakery"} was sent to Caked as a{" "}
                  {planById(tier).name} application for review. No payment was taken.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <button
                  type="button"
                  onClick={() => closeApply(false)}
                  className={btn({ variant: "solid", className: "w-full" })}
                >
                  Close
                </button>
              </DialogFooter>
            </>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle className="font-display text-3xl font-medium text-primary">
                  Apply / Join as a Bakery Partner
                </DialogTitle>
                <DialogDescription>
                  Share the bakery details and choose a monthly plan. The application is sent to
                  Caked for review. No payment is taken.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={submit} className="mt-2">
                <p className="mb-4 text-sm leading-relaxed text-muted-foreground">
                  This application is sent to Caked for review. It is not stored only on this
                  device.
                </p>
                <label className="sr-only" aria-hidden="true">
                  Company fax
                  <input
                    tabIndex={-1}
                    autoComplete="off"
                    value={companyFax}
                    onChange={(e) => setCompanyFax(e.target.value)}
                  />
                </label>
                <label className="block">
                  <span className="eyebrow text-muted-foreground">Bakery name</span>
                  <input
                    value={bakeryName}
                    maxLength={80}
                    onChange={(e) => setBakeryName(e.target.value)}
                    className={field}
                    autoComplete="organization"
                  />
                </label>
                <label className="mt-4 block">
                  <span className="eyebrow text-muted-foreground">Instagram or website</span>
                  <input
                    value={presence}
                    maxLength={120}
                    onChange={(e) => setPresence(e.target.value)}
                    placeholder="@bakery or https://"
                    className={field}
                  />
                </label>
                <label className="mt-4 block">
                  <span className="eyebrow text-muted-foreground">City and state</span>
                  <input
                    value={cityState}
                    maxLength={80}
                    onChange={(e) => setCityState(e.target.value)}
                    className={field}
                    autoComplete="address-level2"
                  />
                </label>
                <label className="mt-4 block">
                  <span className="eyebrow text-muted-foreground">Email</span>
                  <input
                    type="email"
                    value={email}
                    maxLength={120}
                    onChange={(e) => setEmail(e.target.value)}
                    className={field}
                    autoComplete="email"
                  />
                </label>
                <fieldset className="mt-5">
                  <legend className="eyebrow text-muted-foreground">Selected tier</legend>
                  <div className="mt-3 grid gap-2">
                    {PARTNER_PLANS.map((plan) => (
                      <label
                        key={plan.id}
                        className={`flex cursor-pointer items-center justify-between border px-4 py-3 ${
                          tier === plan.id ? "border-primary bg-primary/5" : "border-border"
                        }`}
                      >
                        <span className="flex items-center gap-3">
                          <input
                            type="radio"
                            name="tier"
                            value={plan.id}
                            checked={tier === plan.id}
                            onChange={() => setTier(plan.id)}
                          />
                          <span className="text-sm text-primary">{plan.name}</span>
                        </span>
                        <span className="font-display text-xl text-primary">${plan.price}/mo</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                {error ? (
                  <p role="alert" className="mt-4 text-sm text-primary">
                    {error}
                  </p>
                ) : null}
                <DialogFooter className="mt-6">
                  <button
                    type="submit"
                    disabled={sending}
                    className={btn({ variant: "gold", className: "w-full" })}
                  >
                    {sending ? "Sending…" : "Send application"}
                  </button>
                </DialogFooter>
              </form>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
