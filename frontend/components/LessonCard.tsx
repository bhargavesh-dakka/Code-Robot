import type { Concept } from "@/lib/types";
import { SafeMarkdown } from "./SafeMarkdown";

type LessonCardProps = Pick<
  Concept,
  "title" | "difficulty" | "lesson_md" | "sources" | "last_verified"
>;

function safeHref(url: string): string | undefined {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.href : undefined;
  } catch {
    return undefined;
  }
}

export function LessonCard({ title, difficulty, lesson_md, sources, last_verified }: LessonCardProps) {
  return (
    <article className="panel space-y-5" aria-labelledby="lesson-title">
      <header className="space-y-2">
        <h1 id="lesson-title">{title}</h1>
        <p className="text-sm text-muted">
          Difficulty: <span className="capitalize">{difficulty}</span> · Last verified:{" "}
          <time dateTime={last_verified}>{last_verified}</time>
        </p>
      </header>

      <SafeMarkdown source={lesson_md} />

      <footer>
        <h2 className="mb-2">Sources</h2>
        <ul className="list-disc space-y-1 pl-6">
          {sources.map((source) => {
            const href = safeHref(source.url);
            return (
              <li key={source.url}>
                {href ? (
                  <a href={href} target="_blank" rel="noopener noreferrer">
                    {source.title}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                ) : (
                  source.title
                )}
              </li>
            );
          })}
        </ul>
      </footer>
    </article>
  );
}
