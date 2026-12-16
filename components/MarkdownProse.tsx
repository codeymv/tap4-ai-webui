import Markdown from 'react-markdown';

export default function MarkdownProse({ markdown, className }: { markdown: string; className?: string }) {
  return (
    <article className='prose prose-invert mx-auto max-w-pc prose-headings:tracking-tight prose-headings:text-white prose-h1:text-3xl prose-h2:text-2xl prose-p:text-white/65 prose-a:text-brand-light prose-strong:text-white prose-li:text-white/65'>
      <Markdown className={className}>{markdown}</Markdown>
    </article>
  );
}
