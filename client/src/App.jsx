import { useEffect, useState } from 'react';
import './App.css';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import BoardCanvas from './components/BoardCanvas';
import CodeBlock from './components/CodeBlock';
import ChatPanel from './components/ChatPanel';
import { boardConfigs } from './data/boardConfigs';
import { normalizePinValue, resolvePinId } from './utils/pinMatcher';
import { useHardwareSocket } from './hooks/useHardwareSocket';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

function buildBoardRequest(board) {
  return {
    id: board.id,
    name: board.name,
    pins: board.pins.map(({ id, label }) => ({ id, label })),
  };
}

async function readResponseBody(resp) {
  const raw = await resp.text();
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw);
  } catch {
    return { error: raw };
  }
}

function formatApiError(resp, payload) {
  const message = payload?.details || payload?.error || 'Failed to fetch from backend API';

  if (resp.status === 429 || /quota/i.test(message)) {
    return message;
  }

  if (resp.status >= 500) {
    return `Backend error: ${message}`;
  }

  return message;
}

function App() {
  const [selectedBoardId, setSelectedBoardId] = useState('arduino-uno');
  const [chatMessages, setChatMessages] = useState([
    { role: 'ai', text: 'Hello! Describe the hardware project you want to build and I will generate code plus the right wiring for your selected board.' }
  ]);
  const [activePins, setActivePins] = useState([]);
  const [pinStates, setPinStates] = useState({});
  const [generatedCode, setGeneratedCode] = useState('// Your generated code will appear here');
  const [isLoading, setIsLoading] = useState(false);
  const [uploadUnlocked, setUploadUnlocked] = useState(false);
  const [toastMessage, setToastMessage] = useState(null); // { text, type: 'error'|'success' }

  // Pin ID lookup map: raw pin value → board canvas pin ID
  // Rebuilt whenever activePins changes via wiring_map
  const [pinIdMap, setPinIdMap] = useState({}); // { '4': 'D4', 'GND': 'GND_1', ... }

  const { lastMessage, connected } = useHardwareSocket();

  const selectedBoard = boardConfigs[selectedBoardId];

  // ── WebSocket message handler ───────────────────────────────────────────
  useEffect(() => {
    if (!lastMessage) {
      return;
    }

    // Pin state update (green, red, or yellow for disconnection)
    if (lastMessage.pin && lastMessage.status) {
      const normalizedPin = normalizePinValue(lastMessage.pin);
      const plannedPinId = normalizedPin ? pinIdMap[normalizedPin] : null;
      const resolvedPinId = plannedPinId || resolvePinId(lastMessage.pin, selectedBoard);

      if (resolvedPinId) {
        setPinStates((prev) => {
          const next = { ...prev };
          const isExpectedPin = activePins.includes(resolvedPinId);

          if (lastMessage.status === 'off') {
            if (isExpectedPin) {
              next[resolvedPinId] = 'yellow';
            } else {
              delete next[resolvedPinId];
            }
            return next;
          }

          next[resolvedPinId] = lastMessage.status;
          return next;
        });
      }

      if (lastMessage.status === 'yellow' || lastMessage.status === 'off') {
        setUploadUnlocked(false);
      }
    }

    // AI correction message → toast in chat panel
    if (lastMessage.ai_message) {
      showToast(lastMessage.ai_message, 'error');
    }

    // All pins connected → unlock upload
    if (lastMessage.unlock_upload === true) {
      setUploadUnlocked(true);
      showToast('All pins connected! Ready to upload 🚀', 'success');
    }

    // Device connection status → toast notification
    if (lastMessage.unlock_upload === false) {
      setUploadUnlocked(false);
    }

    if (lastMessage.arduino_connected === true) {
      showToast(`${selectedBoard.name} detected on ${lastMessage.port}`, 'success');
    }
  }, [activePins, lastMessage, pinIdMap, selectedBoard]);

  function showToast(text, type = 'error') {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 5000);
  }

  const handleSendMessage = async (userText) => {
    setChatMessages(prev => [...prev, { role: 'user', text: userText }]);
    setIsLoading(true);
    setUploadUnlocked(false);
    setPinStates({});
    setActivePins([]);
    setPinIdMap({});

    try {
      const resp = await fetch(`${API_BASE_URL}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_request: userText,
          board: buildBoardRequest(selectedBoard),
        })
      });

      const data = await readResponseBody(resp);

      if (!resp.ok) {
        throw new Error(formatApiError(resp, data));
      }
      
      // Update UI with AI response
      const displayText = data.component
        ? `${data.explanation} (Component: ${data.component})`
        : data.explanation;
      setChatMessages(prev => [...prev, { role: 'ai', text: displayText }]);
      setGeneratedCode(data.code || '// Error getting code');
      
      // Map API wiring map back to board coordinates
      if (Array.isArray(data.wiring_map)) {
        const usageTracker = {};
        const matchingPinIds = [];
        
        // Build raw-pin → canvas-pin-id lookup for WebSocket messages
        const newPinIdMap = {};
        const newPinStates = {};

        data.wiring_map.forEach((entry) => {
          const canvasId = resolvePinId(entry.pin, selectedBoard, usageTracker);
          const normalizedPin = normalizePinValue(entry.pin);

          if (!canvasId || !normalizedPin) {
            return;
          }

          matchingPinIds.push(canvasId);
          newPinIdMap[normalizedPin] = canvasId;
          newPinStates[canvasId] = entry.detectable ? 'yellow' : 'reference';
        });
        setActivePins(matchingPinIds);
        setPinIdMap(newPinIdMap);
        setPinStates(newPinStates);
      }

    } catch (err) {
      console.error(err);
      showToast(err.message, 'error');
      setGeneratedCode('// API request failed. Check backend logs or the provider/API key configuration.');
      setChatMessages(prev => [...prev, { role: 'ai', text: `Error: ${err.message}` }]);
    } finally {
      setIsLoading(false);
    }
  };

  // Allow clicking on canvas pins to cycle status yellow -> green -> red -> yellow
  const handlePinClick = (pinId) => {
    if (!activePins.includes(pinId)) return;
    
    setPinStates(prev => {
      const current = prev[pinId] || 'yellow';
      let nextState = 'yellow';
      if (current === 'yellow') nextState = 'green';
      else if (current === 'green') nextState = 'red';
      
      return { ...prev, [pinId]: nextState };
    });
  };

  return (
    <div className="layout-container">
      <Sidebar 
        currentBoard={selectedBoardId} 
        onSelectBoard={(id) => {
          setSelectedBoardId(id);
          setActivePins([]);
          setPinStates({});
          setUploadUnlocked(false);
          setPinIdMap({});
        }} 
      />
      
      <div className="main-content">
        <TopBar boardName={selectedBoard.name} uploadUnlocked={uploadUnlocked} connected={connected} />
        
        <div className="center-workspace">
          <div className="canvas-wrapper">
            <BoardCanvas 
              board={selectedBoard} 
              activePins={activePins}
              pinStates={pinStates}
              onPinClick={handlePinClick}
            />
          </div>
          <div className="code-wrapper">
            <CodeBlock code={generatedCode} />
          </div>
        </div>
      </div>
      
      <ChatPanel 
        messages={chatMessages} 
        onSendMessage={handleSendMessage} 
        isLoading={isLoading}
        toastMessage={toastMessage}
      />
    </div>
  );
}

export default App;
