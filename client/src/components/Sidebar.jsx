import { boardConfigs } from '../data/boardConfigs';
import './Sidebar.css';

export default function Sidebar({ currentBoard, onSelectBoard }) {
  return (
    <div className="sidebar">
      <div className="sidebar-logo">
        IDE
      </div>
      <div className="boards-list">
        {Object.values(boardConfigs).map(board => (
          <div 
            key={board.id}
            className={`board-thumbnail ${currentBoard === board.id ? 'active' : ''} ${board.height > board.width ? 'board-thumbnail-tall' : ''}`}
            onClick={() => onSelectBoard(board.id)}
            title={board.name}
          >
            <img src={board.image} alt={board.name} />
          </div>
        ))}
      </div>
    </div>
  );
}
