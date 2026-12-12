import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';

/**
 * Componente para renderizar Markdown de forma segura
 * Usa react-markdown (sem dangerouslySetInnerHTML) + syntax highlighting
 */
const components = {
  // Blocos de código com syntax highlighting
  code({ node, inline, className, children, ...props }) {
    const match = /language-(\w+)/.exec(className || '');
    return !inline && match ? (
      <SyntaxHighlighter
        language={match[1]}
        style={oneDark}
        customStyle={{
          padding: '0.75em',
          borderRadius: '6px',
          fontSize: '0.85em',
          lineHeight: 1.5,
          overflowX: 'auto',
        }}
      >
        {String(children).replace(/\n$/, '')}
      </SyntaxHighlighter>
    ) : (
      <code className={className} {...props}>{children}</code>
    );
  },

  // Títulos
  h1: (props) => <h1 style={{ fontSize: '1.15em', margin: '0.6em 0 0.3em', fontWeight: 600, color: 'var(--text-primary)' }} {...props} />,
  h2: (props) => <h2 style={{ fontSize: '1.05em', margin: '0.5em 0 0.25em', fontWeight: 600, color: 'var(--text-primary)' }} {...props} />,
  h3: (props) => <h3 style={{ fontSize: '1em', margin: '0.4em 0 0.2em', fontWeight: 500, color: 'var(--text-primary)' }} {...props} />,

  // Parágrafos
  p: (props) => <p style={{ margin: '0.4em 0', lineHeight: 1.6, color: 'inherit' }} {...props} />,

  // Listas
  ul: (props) => <ul style={{ margin: '0.4em 0', paddingLeft: '1.5em' }} {...props} />,
  ol: (props) => <ol style={{ margin: '0.4em 0', paddingLeft: '1.5em' }} {...props} />,
  li: (props) => <li style={{ margin: '0.2em 0', lineHeight: 1.5 }} {...props} />,

  // Blockquote
  blockquote: (props) => <blockquote style={{ 
    borderLeft: '3px solid var(--accent)', 
    paddingLeft: '1em', 
    margin: '0.5em 0', 
    color: 'var(--text-secondary)', 
    fontStyle: 'italic', 
    background: 'rgba(88, 166, 255, 0.05)', 
    padding: '0.5em 1em', 
    borderRadius: '0 var(--radius) var(--radius) 0' 
  }} {...props} />,

  // Tabelas
  table: (props) => <div style={{ overflowX: 'auto', margin: '0.5em 0' }}><table style={{ borderCollapse: 'collapse', width: '100%', fontSize: '0.9em' }} {...props} /></div>,
  th: (props) => <th style={{ border: '1px solid var(--border-color)', padding: '0.5em 0.75em', background: 'var(--bg-tertiary)', textAlign: 'left', fontWeight: 600, color: 'var(--text-primary)' }} {...props} />,
  td: (props) => <td style={{ border: '1px solid var(--border-color)', padding: '0.5em 0.75em', color: 'var(--text-primary)' }} {...props} />,

  // Linha horizontal
  hr: (props) => <hr style={{ border: 'none', borderTop: '1px solid var(--border-color)', margin: '1em 0' }} {...props} />,

  // Links
  a: (props) => <a style={{ color: 'var(--accent)', textDecoration: 'underline', textUnderlineOffset: '2px' }} target="_blank" rel="noopener noreferrer" {...props} />,

  // Formatação inline
  strong: (props) => <strong style={{ fontWeight: 600 }} {...props} />,
  em: (props) => <em style={{ fontStyle: 'italic' }} {...props} />,
  del: (props) => <del style={{ textDecoration: 'line-through', opacity: 0.7 }} {...props} />,
};

export function MarkdownMessage({ content }) {
  if (!content) return null;

  return (
    <ReactMarkdown
      components={components}
      remarkPlugins={[remarkGfm]}
    >
      {content}
    </ReactMarkdown>
  );
}