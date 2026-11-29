import { useCallback, useState } from 'react';
import { DrawingTool, StrokeItem, StrokePoint } from '@/utils/canvasExport';

export function useCanvasDrawing() {
  const [strokes, setStrokes] = useState<StrokeItem[]>([]);
  const [redoStack, setRedoStack] = useState<StrokeItem[]>([]);
  const [activeStroke, setActiveStroke] = useState<StrokeItem | null>(null);

  const [tool, setTool] = useState<DrawingTool>('pen');
  const [color, setColor] = useState<string>('#dc2626');
  const [size, setSize] = useState<number>(4);
  const [stylusOnly, setStylusOnly] = useState<boolean>(false);

  const startStroke = useCallback(
    (point: StrokePoint, pointerType: string) => {
      if (stylusOnly && pointerType !== 'pen') return;
      setRedoStack([]);
      setActiveStroke({
        tool,
        color,
        size,
        points: [point],
      });
    },
    [tool, color, size, stylusOnly]
  );

  const appendPoint = useCallback(
    (point: StrokePoint, pointerType: string) => {
      if (stylusOnly && pointerType !== 'pen') return;
      setActiveStroke((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          points: [...prev.points, point],
        };
      });
    },
    [stylusOnly]
  );

  const endStroke = useCallback(() => {
    setActiveStroke((prev) => {
      if (prev && prev.points.length > 0) {
        setStrokes((list) => [...list, prev]);
      }
      return null;
    });
  }, []);

  const undo = useCallback(() => {
    setStrokes((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setRedoStack((r) => [...r, last]);
      return prev.slice(0, -1);
    });
  }, []);

  const redo = useCallback(() => {
    setRedoStack((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setStrokes((s) => [...s, last]);
      return prev.slice(0, -1);
    });
  }, []);

  const clearAll = useCallback(() => {
    if (strokes.length === 0) return;
    setRedoStack([]);
    setStrokes([]);
  }, [strokes.length]);

  const allStrokes = activeStroke ? [...strokes, activeStroke] : strokes;

  return {
    strokes,
    allStrokes,
    canUndo: strokes.length > 0,
    canRedo: redoStack.length > 0,
    tool,
    setTool,
    color,
    setColor,
    size,
    setSize,
    stylusOnly,
    setStylusOnly,
    startStroke,
    appendPoint,
    endStroke,
    undo,
    redo,
    clearAll,
  };
}
