import './TopBar.css';

export default function TopBar({ boardName, uploadUnlocked = false, connected = false }) {
  return (
    <div className="topbar">
      <div className="topbar-left">
        <span className="project-name">Untitled Project</span>
        <div className="project-badges">
          <span className="badge">{boardName}</span>
          <span className={`badge port ${connected ? 'port-connected' : 'port-disconnected'}`}>
            <span className={`status-dot ${connected ? 'dot-green' : 'dot-red'}`}></span>
            {connected ? 'CONNECTED' : 'NO DEVICE'}
          </span>
        </div>
      </div>
      
      <div className="topbar-right">
        <button className="btn btn-compile">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m18 15-6-6-6 6"/></svg>
          COMPILE
        </button>
        <button 
          className={`btn ${uploadUnlocked ? 'btn-upload-ready' : 'btn-upload'}`} 
          disabled={!uploadUnlocked}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/></svg>
          {uploadUnlocked ? '✅ UPLOAD' : 'UPLOAD'}
        </button>
      </div>
    </div>
  );
}
