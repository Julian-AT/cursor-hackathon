import { Avatar, AvatarFallback, AvatarGroup, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/** GitHub language name → Devicon file in public/languages (MIT, see LICENSE-devicon.txt there). */
const LOGOS: Record<string, string> = {
  TypeScript: "typescript",
  JavaScript: "javascript",
  Python: "python",
  Go: "go",
  Rust: "rust",
  Java: "java",
  Kotlin: "kotlin",
  Swift: "swift",
  C: "c",
  "C++": "cplusplus",
  "C#": "csharp",
  Ruby: "ruby",
  PHP: "php",
  Dart: "dart",
  HTML: "html5",
  CSS: "css3",
  SCSS: "sass",
  Sass: "sass",
  Shell: "bash",
  "Jupyter Notebook": "jupyter",
  Vue: "vuejs",
  Svelte: "svelte",
  Lua: "lua",
  Elixir: "elixir",
  Haskell: "haskell",
  Scala: "scala",
  R: "r",
  Solidity: "solidity",
  Dockerfile: "docker",
  Zig: "zig",
  "Objective-C": "objectivec",
  Markdown: "markdown",
  MDX: "markdown",
  Nix: "nixos",
  HCL: "terraform",
  Julia: "julia",
};

/** Logos drawn in black, which would vanish on the dark avatar. */
const DARK_LOGOS = new Set(["rust", "markdown", "solidity"]);

function initials(language: string): string {
  return language.replace(/[^A-Za-z0-9+#]/g, "").slice(0, 2);
}

/** A repo's languages as overlapping logo avatars on the secondary colour; two letters when there's no logo. */
export function LanguageAvatars({ languages }: { languages: readonly string[] }) {
  if (!languages.length) return null;
  return (
    <AvatarGroup aria-label={languages.join(", ")} role="img" className="shrink-0 -space-x-1.5 *:data-[slot=avatar]:ring-0">
      {languages.map((language) => {
        const logo = LOGOS[language];
        return (
          <Avatar key={language} size="sm" title={language} className="bg-secondary">
            {logo ? (
              <AvatarImage src={`/languages/${logo}.svg`} alt="" className={cn("rounded-none object-contain p-1", DARK_LOGOS.has(logo) && "invert")} />
            ) : null}
            <AvatarFallback className="bg-secondary text-[9px] font-medium text-secondary-foreground">{initials(language)}</AvatarFallback>
          </Avatar>
        );
      })}
    </AvatarGroup>
  );
}

/** Stands in for the logos while the languages load. */
export function LanguageAvatarsSkeleton() {
  return <Skeleton aria-hidden="true" className="h-6 w-12 shrink-0 rounded-full bg-foreground/10" />;
}
