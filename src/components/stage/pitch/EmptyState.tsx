import { GrokBuildMark } from "@/components/sites/verity/Logo";
import { CursorButton } from "@/components/sites/verity/CursorButton";
import { GridPattern } from "./effects/GridPattern";

/** Shown instead of the deck until finalists are picked. */
export function EmptyState({ finalTab }: { finalTab: string }) {
  return (
    <main className="fixed inset-0 flex items-center justify-center overflow-hidden bg-v-bg px-6">
      <GridPattern className="opacity-60" />
      <div className="pd-enter relative flex max-w-xl flex-col items-center gap-[4vh] text-center">
        <GrokBuildMark className="h-14 w-auto text-v-fg" />
        <div className="flex flex-col items-center gap-[1.5vh]">
          <p className="stage-eyebrow">The final</p>
          <h1 className="stage-title text-v-fg">No finalists yet</h1>
          <p className="stage-body max-w-[40ch] text-balance text-v-muted">
            Pick them in Judging control under Final, then reload this page. They show up here in pitch order.
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <CursorButton href={finalTab}>Pick finalists</CursorButton>
          <CursorButton href="/backstage" variant="secondary">
            Backstage
          </CursorButton>
        </div>
      </div>
    </main>
  );
}
