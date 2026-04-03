import { useState, useEffect, useRef } from 'react';
import { Stage, Layer, Image as KonvaImage, Circle, Text, Group, Ring } from 'react-konva';
import useImage from 'use-image';
import './BoardCanvas.css';

/**
 * Animated pulsing ring component that creates a glowing effect around active pins.
 * Uses requestAnimationFrame for smooth, continuous animation.
 */
function PulseRing({ x, y, color, isActive }) {
  const ringRef = useRef(null);
  const outerRingRef = useRef(null);
  const animFrameRef = useRef(null);
  const startTimeRef = useRef(Date.now());

  useEffect(() => {
    if (!isActive) {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      return;
    }

    startTimeRef.current = Date.now();

    const animate = () => {
      const elapsed = (Date.now() - startTimeRef.current) / 1000;

      // Inner pulse ring
      if (ringRef.current) {
        const scale = 1 + 0.3 * Math.sin(elapsed * 3);
        const opacity = 0.6 + 0.3 * Math.sin(elapsed * 3);
        ringRef.current.scaleX(scale);
        ringRef.current.scaleY(scale);
        ringRef.current.opacity(opacity);
      }

      // Outer expanding ring (radar-style)
      if (outerRingRef.current) {
        const cycle = (elapsed * 1.5) % 1; // 0→1 repeating
        const outerScale = 1 + cycle * 1.5;
        const outerOpacity = 0.5 * (1 - cycle);
        outerRingRef.current.scaleX(outerScale);
        outerRingRef.current.scaleY(outerScale);
        outerRingRef.current.opacity(outerOpacity);
      }

      animFrameRef.current = requestAnimationFrame(animate);
    };

    animFrameRef.current = requestAnimationFrame(animate);

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isActive]);

  if (!isActive) return null;

  return (
    <>
      {/* Inner pulsing glow ring */}
      <Ring
        ref={ringRef}
        x={0}
        y={0}
        innerRadius={11}
        outerRadius={22}
        fill={color}
        opacity={0.5}
        listening={false}
      />
      {/* Outer expanding radar ring */}
      <Ring
        ref={outerRingRef}
        x={0}
        y={0}
        innerRadius={18}
        outerRadius={25}
        stroke={color}
        strokeWidth={2}
        opacity={0.3}
        listening={false}
      />
    </>
  );
}

export default function BoardCanvas({ board, activePins, pinStates, onPinClick }) {
  const [image] = useImage(board.image);
  const [hoveredPin, setHoveredPin] = useState(null);
  const containerRef = useRef(null);
  const [viewportSize, setViewportSize] = useState({ width: 800, height: 600 });
  const boardRotation = board.rotation || 0;

  // Map state names to hex colors (Konva can't use CSS vars)
  const STATE_COLORS = {
    yellow: { fill: '#ffa502', stroke: '#FFEa00', glow: '#ffa502', shadow: '#ffc400' },
    green:  { fill: '#2ed573', stroke: '#6BFB6B', glow: '#2ed573', shadow: '#00ff6a' },
    red:    { fill: '#ff4757', stroke: '#FF6B6B', glow: '#ff4757', shadow: '#ff0033' },
    reference: { fill: '#4dabf7', stroke: '#8fd3ff', glow: '#4dabf7', shadow: '#2b8cff' },
  };

  const getColors = (pinId) => {
    const state = pinStates[pinId];
    if (state && STATE_COLORS[state]) return STATE_COLORS[state];
    return { fill: '#444455', stroke: 'transparent', glow: 'transparent', shadow: 'transparent' };
  };

  useEffect(() => {
    if (!containerRef.current) {
      return undefined;
    }

    const updateSize = () => {
      if (!containerRef.current) {
        return;
      }

      const rect = containerRef.current.getBoundingClientRect();
      setViewportSize({
        width: Math.max(Math.floor(rect.width), 320),
        height: Math.max(Math.floor(rect.height), 320),
      });
    };

    updateSize();

    const resizeObserver = new ResizeObserver(() => {
      updateSize();
    });

    resizeObserver.observe(containerRef.current);
    window.addEventListener('resize', updateSize);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, []);

  const radians = Math.abs(boardRotation) * (Math.PI / 180);
  const cos = Math.abs(Math.cos(radians));
  const sin = Math.abs(Math.sin(radians));
  const rotatedBoardWidth = Math.ceil(board.width * cos + board.height * sin);
  const rotatedBoardHeight = Math.ceil(board.width * sin + board.height * cos);
  const stagePaddingX = board.stagePaddingX || 120;
  const stagePaddingY = board.stagePaddingY || 120;
  const stageWidth = viewportSize.width;
  const stageHeight = viewportSize.height;
  const fitScale = Math.min(
    (viewportSize.width - stagePaddingX) / rotatedBoardWidth,
    (viewportSize.height - stagePaddingY) / rotatedBoardHeight,
    1
  );
  const boardScale = Number.isFinite(fitScale) && fitScale > 0 ? fitScale : 1;

  const getMarkerPosition = (pin) => {
    if (board.id === 'arduino-uno' && boardRotation === -90) {
      if (pin.y <= 50) {
        return { x: pin.x, y: pin.y + 30 };
      }

      if (pin.y >= 350) {
        return { x: pin.x, y: pin.y - 30 };
      }
    }

    return { x: pin.x, y: pin.y };
  };

  const getLabelProps = (_pin, isHighlighted) => {
    if (board.id === 'esp32') {
      return {
        x: -28,
        y: -34,
        width: 56,
        align: 'center',
        fontSize: isHighlighted ? 11 : 10,
      };
    }

    return {
      x: -30,
      y: -28,
      width: 60,
      align: 'center',
      fontSize: isHighlighted ? 11 : 9,
    };
  };

  if (!board) return null;

  return (
    <div className="konva-container" ref={containerRef}>
      <Stage width={stageWidth} height={stageHeight}>
        <Layer>
          {/* Centered Board Image Wrapper */}
          <Group
            x={stageWidth / 2}
            y={stageHeight / 2}
            rotation={boardRotation}
            scaleX={boardScale}
            scaleY={boardScale}
          >
          <Group x={-board.width / 2} y={-board.height / 2}>
            
            {image && (
               <KonvaImage 
                  image={image} 
                  width={board.width} 
                  height={board.height} 
               />
            )}

            {/* Pin Overlays */}
            {board.pins.map(pin => {
               const markerPosition = getMarkerPosition(pin);
               const isTarget = activePins.includes(pin.id);
               const st = pinStates[pin.id];
               const isLive = Boolean(st);
               const shouldHighlight = isTarget || isLive;
               const colors = getColors(pin.id);
               const isHovered = hoveredPin === pin.id;
               const labelProps = getLabelProps(pin, shouldHighlight);

               // Base dot radius vs Target dot radius
               const baseRadius = shouldHighlight ? 11 : 5;
               const radius = isHovered && shouldHighlight ? 15 : baseRadius;
               const opacity = shouldHighlight ? 1 : 0.35;
               
               return (
                  <Group 
                    key={pin.id} 
                    x={markerPosition.x} 
                    y={markerPosition.y}
                    onClick={() => onPinClick(pin.id)}
                    onTap={() => onPinClick(pin.id)}
                    onMouseEnter={() => { setHoveredPin(pin.id); }}
                    onMouseLeave={() => { setHoveredPin(null); }}
                  >
                     {/* Animated pulse rings for active pins */}
                     <PulseRing
                       x={0}
                       y={0}
                       color={colors.glow}
                       isActive={shouldHighlight && !!st}
                     />

                     {/* Static outer glow halo (always visible for active or live pins) */}
                     {shouldHighlight && st && (
                       <Circle
                         radius={board.id === 'esp32' ? 30 : 26}
                         fill={colors.glow}
                         opacity={board.id === 'esp32' ? 0.22 : 0.14}
                         listening={false}
                       />
                     )}

                     {/* Main pin dot */}
                     <Circle
                        radius={radius}
                        fill={colors.fill}
                        stroke={colors.stroke}
                        strokeWidth={shouldHighlight ? 3 : 0}
                        shadowColor={shouldHighlight ? colors.shadow : 'transparent'}
                        shadowBlur={shouldHighlight ? (board.id === 'esp32' ? 28 : 20) : 0}
                        shadowOpacity={0.9}
                        opacity={opacity}
                        cursor={shouldHighlight ? 'pointer' : 'default'}
                     />

                     {/* Bright center dot for connected pins */}
                     {shouldHighlight && st === 'green' && (
                       <Circle
                         radius={4}
                         fill="#ffffff"
                         opacity={0.8}
                         listening={false}
                       />
                     )}

                     {/* Show label above dot for context when active or hovered */}
                     {(shouldHighlight || isHovered) && (
                       <Text 
                          text={pin.label}
                          x={labelProps.x}
                          y={labelProps.y}
                          width={labelProps.width}
                          align={labelProps.align}
                          fill="#ffffff"
                          fontSize={labelProps.fontSize}
                          fontStyle="bold"
                          fontFamily="Inter, sans-serif"
                          shadowColor="#000"
                          shadowBlur={6}
                          shadowOpacity={0.9}
                          listening={false}
                       />
                     )}

                     {/* Status indicator text below pin */}
                     {shouldHighlight && st && (
                       <Text
                          text={st === 'green' ? '✓' : st === 'red' ? '✗' : '●'}
                          x={-12}
                          y={14}
                          width={24}
                          align="center"
                          fill={colors.fill}
                          fontSize={st === 'reference' ? 8 : st === 'yellow' ? 8 : 10}
                          fontStyle="bold"
                          shadowColor={colors.shadow}
                          shadowBlur={4}
                          listening={false}
                       />
                     )}
                  </Group>
               );
            })}
          </Group>
          </Group>
        </Layer>
      </Stage>
    </div>
  );
}
