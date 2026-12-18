import { PencilIcon } from "lucide-react";
import { Fragment } from "react";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemSeparator, ItemTitle } from "@/components/ui/item";
import { Spinner } from "@/components/ui/spinner";
import { SUBMISSION_DEADLINE } from "@/lib/site";
import { answerKey, type Answers, formatAnswer, type SectionField } from "@/lib/submission/fields";
import { clockVienna } from "@/lib/vienna-time";
import { CryptoHubCallToAction, CryptoHubNote } from "./CryptoHub";
import { EnterHint } from "./EnterHint";
import { HEADING } from "./styles";

interface ReviewScreenProps {
  repoFullName: string;
  fields: readonly SectionField[];
  answers: Answers;
  /** Null when the deadline has passed: answers are shown read-only. */
  onEdit: ((index: number) => void) | null;
  onEditRepo: (() => void) | null;
  onSubmit: (() => void) | null;
  submitting: boolean;
  submitted: boolean;
  error: string | null;
  /** The effective deadline (ISO). */
  deadline?: string;
  /** The project is in the Crypto challenge, so it must also be submitted on the sponsor's hub. */
  cryptoHub?: boolean;
}

interface Row {
  key: string;
  prompt: string;
  answer: string;
  edit: (() => void) | null;
}

/** Every answer, grouped like the form, each with its own Edit; then Submit. */
export function ReviewScreen({ repoFullName, fields, answers, onEdit, onEditRepo, onSubmit, submitting, submitted, error, deadline = SUBMISSION_DEADLINE, cryptoHub = false }: ReviewScreenProps) {
  const row = ({ section, field }: SectionField, index: number): Row => ({
    key: answerKey(section, field.id),
    prompt: field.prompt,
    answer: formatAnswer(field, answers[answerKey(section, field.id)]),
    edit: onEdit ? () => onEdit(index) : null,
  });
  const groups = [
    {
      title: "Your project",
      rows: [
        { key: "repo", prompt: "Repo", answer: repoFullName, edit: onEditRepo },
        ...fields.flatMap((entry, index) => (entry.section === "fixed" ? [row(entry, index)] : [])),
      ],
    },
    { title: "About your build", rows: fields.flatMap((entry, index) => (entry.section === "ai" ? [row(entry, index)] : [])) },
  ].filter((group) => group.rows.length > 0);

  return (
    <section aria-labelledby="review-heading" className="flex min-h-0 flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <h2 id="review-heading" className={HEADING}>
          {onSubmit ? "Everything look right?" : "Your submission"}
        </h2>
        <p className="text-muted-foreground">
          {onSubmit ? `Check your answers before you send them. You can still change them until ${clockVienna(new Date(deadline))}.` : "Submissions are closed."}
        </p>
      </div>
      <div className="-mx-1 flex min-h-0 flex-col gap-6 overflow-y-auto overscroll-contain px-1 pb-4 [mask-image:linear-gradient(to_bottom,black_calc(100%-24px),transparent)]">
        {cryptoHub && submitted ? <CryptoHubCallToAction /> : null}
        {cryptoHub && !submitted ? <CryptoHubNote /> : null}
        {groups.map((group) => (
          <section key={group.title} aria-label={group.title} className="flex flex-col gap-2">
            <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{group.title}</h3>
            <ItemGroup className="gap-0 rounded-xl border bg-card/40">
              {group.rows.map((item, index) => (
                <Fragment key={item.key}>
                  {index > 0 ? <ItemSeparator className="my-0" /> : null}
                  <Item className="items-start gap-4 rounded-none px-4 py-3.5">
                    <ItemContent className="min-w-0 gap-1">
                      <ItemDescription className="text-xs">{item.prompt}</ItemDescription>
                      <ItemTitle className="line-clamp-none text-sm font-normal break-words whitespace-pre-wrap">
                        {item.answer || <span className="text-muted-foreground">No answer</span>}
                      </ItemTitle>
                    </ItemContent>
                    {item.edit ? (
                      <ItemActions>
                        <Button variant="outline" size="sm" onClick={item.edit} aria-label={`Edit: ${item.prompt}`}>
                          <PencilIcon data-icon="inline-start" />
                          Edit
                        </Button>
                      </ItemActions>
                    ) : null}
                  </Item>
                </Fragment>
              ))}
            </ItemGroup>
          </section>
        ))}
      </div>
      {onSubmit ? (
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <Button size="lg" onClick={onSubmit} disabled={submitting}>
              {submitting ? <Spinner data-icon="inline-start" /> : null}
              {submitting ? "Submitting…" : submitted ? "Save changes" : "Submit project"}
            </Button>
            <EnterHint />
          </div>
          <FieldError>{error}</FieldError>
        </div>
      ) : null}
    </section>
  );
}
