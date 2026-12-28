import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import type { Point, Stroke } from '../../../entities/game';

interface CanvasBoardProps {
  strokes: Stroke[];
  locked?: boolean;
  label: string;
  compact?: boolean;
  onStroke?: (stroke: Stroke) => void;
  onUndo?: () => void;
  onClear?: () => void;
}

function drawStroke(context: CanvasRenderingContext2D, stroke: Stroke) {
  const { canvas } = context;
  const first = stroke.points[0];
  if (!first) return;
  context.save();
  context.globalCompositeOperation =
    stroke.tool === 'eraser' ? 'destination-out' : 'source-over';
  context.strokeStyle = '#29324a';
  context.fillStyle = '#29324a';
  context.lineWidth = Math.max(1, stroke.size * canvas.width);
  context.lineCap = 'round';
  context.lineJoin = 'round';
  if (stroke.points.length === 1) {
    context.beginPath();
    context.arc(
      first.x * canvas.width,
      first.y * canvas.height,
      context.lineWidth / 2,
      0,
      Math.PI * 2,
    );
    context.fill();
    context.restore();
    return;
  }
  context.beginPath();
  context.moveTo(first.x * canvas.width, first.y * canvas.height);
  stroke.points.slice(1).forEach((point) => {
    context.lineTo(point.x * canvas.width, point.y * canvas.height);
  });
  context.stroke();
  context.restore();
}

function eventPoint(event: PointerEvent, canvas: HTMLCanvasElement): Point {
  const rect = canvas.getBoundingClientRect();
  return {
    x: Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width)),
    y: Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height)),
  };
}

export function CanvasBoard({
  strokes,
  locked = false,
  label,
  compact = false,
  onStroke,
  onUndo,
  onClear,
}: CanvasBoardProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const currentRef = useRef<Stroke | null>(null);
  const [localStrokes, setLocalStrokes] = useState<Stroke[]>([]);
  const [tool, setTool] = useState<Stroke['tool']>('pen');
  const [size, setSize] = useState(0.008);
  const editable = Boolean(onStroke) && !locked;
  const allStrokes = useMemo(
    () => [...strokes, ...localStrokes],
    [localStrokes, strokes],
  );

  useEffect(() => {
    setLocalStrokes((current) =>
      current.filter(
        (localStroke) => !strokes.some((stroke) => stroke.id === localStroke.id),
      ),
    );
  }, [strokes]);

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    context.clearRect(0, 0, canvas.width, canvas.height);
    allStrokes.forEach((stroke) => drawStroke(context, stroke));
    if (currentRef.current) drawStroke(context, currentRef.current);
  }, [allStrokes]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const ratio = window.devicePixelRatio || 1;
      const width = Math.max(1, Math.round(rect.width * ratio));
      const height = Math.max(1, Math.round(rect.height * ratio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      redraw();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    window.addEventListener('resize', resize);
    resize();
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, [redraw]);

  useEffect(() => {
    redraw();
  }, [redraw]);

  useEffect(() => {
    if (locked) currentRef.current = null;
  }, [locked]);

  const addPoint = (point: Point) => {
    const current = currentRef.current;
    const previous = current?.points.at(-1);
    if (!current) return;
    if (previous && Math.hypot(previous.x - point.x, previous.y - point.y) < 0.001) {
      return;
    }
    current.points.push(point);
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!editable || currentRef.current || !event.isPrimary) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    currentRef.current = {
      id: crypto.randomUUID(),
      tool,
      size: tool === 'eraser' ? Math.max(size, 0.025) : size,
      points: [eventPoint(event.nativeEvent, event.currentTarget)],
    };
    redraw();
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!editable || !currentRef.current) return;
    event.preventDefault();
    const events = event.nativeEvent.getCoalescedEvents?.() ?? [event.nativeEvent];
    events.forEach((nativeEvent) => {
      addPoint(eventPoint(nativeEvent, event.currentTarget));
    });
    redraw();
  };

  const finishStroke = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!currentRef.current || !onStroke) return;
    event.preventDefault();
    addPoint(eventPoint(event.nativeEvent, event.currentTarget));
    const completed = currentRef.current;
    currentRef.current = null;
    setLocalStrokes((current) => [...current, completed]);
    onStroke(completed);
  };

  return (
    <div className={`canvas-board ${compact ? 'canvas-compact' : ''}`}>
      <div className="canvas-paper">
        <canvas
          ref={canvasRef}
          className={editable ? 'drawing-canvas editable' : 'drawing-canvas'}
          aria-label={label}
          role="img"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishStroke}
          onPointerCancel={() => {
            currentRef.current = null;
            redraw();
          }}
          onContextMenu={(event) => event.preventDefault()}
        />
        {locked && onStroke && <span className="canvas-locked">Рисунок завершён</span>}
      </div>
      {onStroke && (
        <div className="drawing-tools" aria-label="Инструменты рисования">
          <div className="tool-group">
            <button
              className={`tool-button ${tool === 'pen' ? 'active' : ''}`}
              disabled={locked}
              onClick={() => setTool('pen')}
            >
              Маркер
            </button>
            <button
              className={`tool-button ${tool === 'eraser' ? 'active' : ''}`}
              disabled={locked}
              onClick={() => setTool('eraser')}
            >
              Ластик
            </button>
          </div>
          <div className="tool-group thickness-tools" aria-label="Толщина линии">
            {[0.004, 0.008, 0.016].map((width, index) => (
              <button
                className={`thickness-button ${size === width ? 'active' : ''}`}
                aria-label={['Тонкая линия', 'Средняя линия', 'Толстая линия'][index]}
                title={['Тонкая', 'Средняя', 'Толстая'][index]}
                disabled={locked}
                key={width}
                onClick={() => {
                  setSize(width);
                  setTool('pen');
                }}
              >
                <span style={{ height: `${(index + 1) * 3}px` }} />
              </button>
            ))}
          </div>
          <div className="tool-group">
            <button
              className="tool-button"
              disabled={locked || (!strokes.length && !localStrokes.length)}
              onClick={() => {
                setLocalStrokes([]);
                onUndo?.();
              }}
            >
              Отменить
            </button>
            <button
              className="tool-button"
              disabled={locked || (!strokes.length && !localStrokes.length)}
              onClick={() => {
                setLocalStrokes([]);
                onClear?.();
              }}
            >
              Очистить
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
