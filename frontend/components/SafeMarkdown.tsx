import Markdown from "react-markdown";

/**
 * Renders untrusted Markdown. Raw HTML is never enabled (no rehype-raw), so tags in
 * the source are shown as text, and react-markdown's default URL transform strips
 * unsafe link schemes such as javascript:.
 */
export function SafeMarkdown({ source }: { source: string }) {
  return (
    <div className="prose-arcade">
      <Markdown
        components={{
          a: ({ href, children }) => (
            <a href={href} target="_blank" rel="noopener noreferrer">
              {children}
            </a>
          ),
        }}
      >
        {source}
      </Markdown>
    </div>
  );
}
