import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import './CodeBlock.css';

export default function CodeBlock({ code }) {
  const handleCopy = () => {
    navigator.clipboard.writeText(code);
  };

  return (
    <div className="codebox">
      <div className="codebox-header">
        <span>Generated Arduino Sketch</span>
        <button onClick={handleCopy} className="copy-btn">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
        </button>
      </div>
      <div className="codebox-content">
        <SyntaxHighlighter 
          language="cpp" 
          style={vscDarkPlus}
          wrapLongLines={false}
          customStyle={{
            margin: 0,
            padding: '16px',
            background: 'transparent',
            height: '100%',
            overflowX: 'auto',
            overflowY: 'auto',
            scrollbarGutter: 'stable',
            fontSize: '14px',
            fontFamily: 'Consolas, Monaco, "Andale Mono", "Ubuntu Mono", monospace'
          }}
        >
          {code}
        </SyntaxHighlighter>
      </div>
    </div>
  );
}
