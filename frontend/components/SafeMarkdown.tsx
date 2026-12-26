import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";

/**
 * Renders untrusted Markdown. Raw HTML is never enabled (no rehype-raw), so tags in
 * the source are shown as text, and react-markdown's default URL transform strips
 * unsafe link schemes such as javascript:. remark-gfm adds tables and does not
 * enable raw HTML.
 */
export function SafeMarkdown({ source }: { source: string }) {
  return (
    <div className="prose-arcade">
      <Markdown
        remarkPlugins={[remarkGfm]}
        components={{
          // Wide code blocks scroll horizontally, so keyboard users must be able to focus them.
          pre: ({ children }) => (
            <pre tabIndex={0} role="region" aria-label="Code example">
              {children}
            </pre>
          ),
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
