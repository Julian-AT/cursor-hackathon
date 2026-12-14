import type { ReactNode } from "react";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface SectionProps {
  title: ReactNode;
  /** Muted, inline after the title: a count, a status. */
  meta?: ReactNode;
  /** One line under the title saying what the card shows. */
  description?: ReactNode;
  /** Right-aligned: one action or link. */
  action?: ReactNode;
  className?: string;
  contentClassName?: string;
  children: ReactNode;
}

/** A titled card around one block of content. */
export function Section({ title, meta, description, action, className, contentClassName, children }: SectionProps) {
  return (
    <Card className={cn("min-w-0 gap-4", className)}>
      <CardHeader>
        <CardTitle className="flex items-baseline gap-2">
          {title}
          {meta ? <span className="num text-sm font-normal text-muted-foreground">{meta}</span> : null}
        </CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
        {action ? <CardAction>{action}</CardAction> : null}
      </CardHeader>
      <CardContent className={cn("min-w-0", contentClassName)}>{children}</CardContent>
    </Card>
  );
}
