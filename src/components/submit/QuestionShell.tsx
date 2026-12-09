import { ArrowRightIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FieldDescription, FieldError, FieldLegend, FieldSet } from "@/components/ui/field";
import { cn } from "@/lib/utils";
import { EnterHint } from "./EnterHint";
import { HEADING } from "./styles";

interface QuestionShellProps {
  id: string;
  prompt: ReactNode;
  optional?: boolean;
  help?: ReactNode;
  error?: string | null;
  onOk?: () => void;
  okLabel?: string;
  children: ReactNode;
}

/** One question on its own page: a fieldset whose legend is the prompt, then the input, the error and "OK ✓ press Enter". */
export function QuestionShell({ id, prompt, optional, help, error, onOk, okLabel = "OK", children }: QuestionShellProps) {
  return (
    <div className="flex flex-col">
      <FieldSet className="min-w-0 gap-4">
        <FieldLegend id={id} className="mb-1">
          <span className={cn(HEADING, "block")}>
            {prompt}
            {optional ? (
              <Badge variant="outline" className="ml-2.5 align-middle tracking-normal">
                Optional
              </Badge>
            ) : null}
          </span>
        </FieldLegend>
        {help ? <FieldDescription className="text-base [[data-variant=legend]+&]:mt-1">{help}</FieldDescription> : null}
        <div className="mt-4 flex flex-col gap-4">
          {children}
          <FieldError>{error}</FieldError>
          {onOk ? (
            <div className="flex items-center gap-3">
              <Button onClick={onOk} className="px-3">
                {okLabel}
                <ArrowRightIcon data-icon="inline-end" />
              </Button>
              <EnterHint />
            </div>
          ) : null}
        </div>
      </FieldSet>
    </div>
  );
}
