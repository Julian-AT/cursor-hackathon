import { ArrowUpRightIcon, InfoIcon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button-variants";
import { CRYPTO_HUB } from "@/lib/challenges";
import { EYEBROW } from "./styles";

const NEW_TAB = { target: "_blank", rel: "noopener noreferrer" } as const;

/** Under the track question and on the review before submitting, once the team has picked the Crypto challenge. */
export function CryptoHubNote() {
  return (
    <Alert role="status" className="px-3.5 py-3">
      <InfoIcon />
      <AlertTitle>Crypto entries also go on the {CRYPTO_HUB.name}</AlertTitle>
      <AlertDescription>
        {CRYPTO_HUB.requirements} Also submit your project on the{" "}
        <a href={CRYPTO_HUB.url} {...NEW_TAB}>
          {CRYPTO_HUB.name}
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
        , where the rules and judging criteria are.
      </AlertDescription>
    </Alert>
  );
}

/** After a Crypto challenge project is submitted: the step left to do on the sponsor's hub. */
export function CryptoHubCallToAction() {
  return (
    <section aria-labelledby="crypto-hub-heading" className="flex w-full flex-col items-start gap-4 rounded-xl border bg-card/40 p-5">
      <div className="flex flex-col gap-1.5">
        <p className={EYEBROW}>Crypto challenge · one more step</p>
        <h3 id="crypto-hub-heading" className="text-lg leading-snug text-foreground">
          Submit on the {CRYPTO_HUB.name} too
        </h3>
        <p className="max-w-[60ch] text-sm text-muted-foreground">
          The Crypto Award is judged from the{" "}
          <a href={CRYPTO_HUB.sponsorUrl} {...NEW_TAB} className="underline underline-offset-3 hover:text-foreground">
            {CRYPTO_HUB.sponsor}
            <span className="sr-only"> (opens in a new tab)</span>
          </a>{" "}
          Ecosystem Hub too, so submit your project there as well, in the {CRYPTO_HUB.trackName} track. {CRYPTO_HUB.requirements} The rules and judging
          criteria are on the hub page.
        </p>
      </div>
      <a href={CRYPTO_HUB.url} {...NEW_TAB} className={buttonVariants({ size: "lg" })}>
        Submit on the {CRYPTO_HUB.name}
        <ArrowUpRightIcon data-icon="inline-end" />
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    </section>
  );
}
