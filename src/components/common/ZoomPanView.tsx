import React, {
  createContext,
  useContext,
  useState,
  useRef,
  useEffect,
  useCallback,
  ReactNode,
} from "react";

interface TransformState {
  scale: number;
  positionX: number;
  positionY: number;
}

interface TransformContextValue {
  scale: number;
  position: { x: number; y: number };
  zoomIn: (step?: number) => void;
  zoomOut: (step?: number) => void;
  resetTransform: () => void;
  setTransform: (x: number, y: number, scale: number) => void;
  minScale: number;
  maxScale: number;
  panningDisabled: boolean;
  wheelDisabled: boolean;
  pinchDisabled: boolean;
  onTransformCallback?: (ref: { state: TransformState }) => void;
}

const TransformContext = createContext<TransformContextValue | null>(null);

export interface TransformWrapperProps {
  initialScale?: number;
  minScale?: number;
  maxScale?: number;
  centerOnInit?: boolean;
  panning?: { disabled?: boolean };
  wheel?: { disabled?: boolean };
  pinch?: { disabled?: boolean };
  doubleClick?: { disabled?: boolean };
  onTransform?: (ref: { state: TransformState }) => void;
  children:
    | ReactNode
    | ((helpers: {
        zoomIn: (step?: number) => void;
        zoomOut: (step?: number) => void;
        resetTransform: () => void;
      }) => ReactNode);
}

export function TransformWrapper({
  initialScale = 1,
  minScale = 0.2,
  maxScale = 4,
  panning,
  wheel,
  pinch,
  onTransform,
  children,
}: TransformWrapperProps) {
  const [scale, setScale] = useState(initialScale);
  const [position, setPosition] = useState({ x: 0, y: 0 });

  const panningDisabled = panning?.disabled ?? false;
  const wheelDisabled = wheel?.disabled ?? false;
  const pinchDisabled = pinch?.disabled ?? false;

  const onTransformRef = useRef(onTransform);
  onTransformRef.current = onTransform;

  const notifyTransform = useCallback((s: number, x: number, y: number) => {
    if (onTransformRef.current) {
      onTransformRef.current({
        state: { scale: s, positionX: x, positionY: y },
      });
    }
  }, []);

  const zoomIn = useCallback(
    (step = 0.2) => {
      setScale((prev) => {
        const next = Math.min(maxScale, Number((prev + step).toFixed(2)));
        notifyTransform(next, position.x, position.y);
        return next;
      });
    },
    [maxScale, position.x, position.y, notifyTransform]
  );

  const zoomOut = useCallback(
    (step = 0.2) => {
      setScale((prev) => {
        const next = Math.max(minScale, Number((prev - step).toFixed(2)));
        notifyTransform(next, position.x, position.y);
        return next;
      });
    },
    [minScale, position.x, position.y, notifyTransform]
  );

  const resetTransform = useCallback(() => {
    setScale(initialScale);
    setPosition({ x: 0, y: 0 });
    notifyTransform(initialScale, 0, 0);
  }, [initialScale, notifyTransform]);

  const setTransform = useCallback(
    (x: number, y: number, newScale: number) => {
      const clampedScale = Math.min(maxScale, Math.max(minScale, newScale));
      setScale(clampedScale);
      setPosition({ x, y });
      notifyTransform(clampedScale, x, y);
    },
    [minScale, maxScale, notifyTransform]
  );

  const contextValue: TransformContextValue = {
    scale,
    position,
    zoomIn,
    zoomOut,
    resetTransform,
    setTransform,
    minScale,
    maxScale,
    panningDisabled,
    wheelDisabled,
    pinchDisabled,
    onTransformCallback: onTransform,
  };

  const renderedChildren =
    typeof children === "function"
      ? children({ zoomIn, zoomOut, resetTransform })
      : children;

  return (
    <TransformContext.Provider value={contextValue}>
      {renderedChildren}
    </TransformContext.Provider>
  );
}

export interface TransformComponentProps {
  children: ReactNode;
  wrapperClassName?: string;
  contentClassName?: string;
  wrapperStyle?: React.CSSProperties;
  contentStyle?: React.CSSProperties;
}

export function TransformComponent({
  children,
  wrapperClassName = "",
  contentClassName = "",
  wrapperStyle,
  contentStyle,
}: TransformComponentProps) {
  const ctx = useContext(TransformContext);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const isDraggingRef = useRef(false);
  const hasCapturedRef = useRef(false);
  const dragStartRef = useRef({ x: 0, y: 0 });
  const posStartRef = useRef({ x: 0, y: 0 });

  const initialPinchDistRef = useRef<number | null>(null);
  const initialScaleRef = useRef<number>(1);

  const scale = ctx?.scale ?? 1;
  const position = ctx?.position ?? { x: 0, y: 0 };
  const minScale = ctx?.minScale ?? 0.2;
  const maxScale = ctx?.maxScale ?? 4;
  const panningDisabled = ctx?.panningDisabled ?? false;
  const wheelDisabled = ctx?.wheelDisabled ?? false;
  const pinchDisabled = ctx?.pinchDisabled ?? false;
  const setTransform = ctx?.setTransform;

  const stateRef = useRef({ scale, position, minScale, maxScale, setTransform });
  stateRef.current = { scale, position, minScale, maxScale, setTransform };

  // Native wheel handler with passive: false so preventDefault() works to zoom
  useEffect(() => {
    const el = wrapperRef.current;
    if (!el || wheelDisabled) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const current = stateRef.current;
      if (!current.setTransform) return;
      const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
      const nextScale = Math.min(
        current.maxScale,
        Math.max(current.minScale, Number((current.scale * zoomFactor).toFixed(2)))
      );
      current.setTransform(current.position.x, current.position.y, nextScale);
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      el.removeEventListener("wheel", onWheel);
    };
  }, [wheelDisabled]);

  // Pointer/Mouse panning handlers
  const handlePointerDown = (e: React.PointerEvent) => {
    if (panningDisabled || !setTransform) return;
    // Only primary mouse button or touch
    if (e.button !== 0) return;

    isDraggingRef.current = true;
    hasCapturedRef.current = false;
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    posStartRef.current = { x: position.x, y: position.y };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDraggingRef.current || panningDisabled || !setTransform) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    if (!hasCapturedRef.current && Math.hypot(dx, dy) > 4) {
      hasCapturedRef.current = true;
      try {
        wrapperRef.current?.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
    if (!hasCapturedRef.current) return;
    setTransform(
      posStartRef.current.x + dx,
      posStartRef.current.y + dy,
      scale
    );
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (isDraggingRef.current) {
      isDraggingRef.current = false;
      hasCapturedRef.current = false;
      try {
        if (wrapperRef.current && wrapperRef.current.hasPointerCapture(e.pointerId)) {
          wrapperRef.current.releasePointerCapture(e.pointerId);
        }
      } catch {
        // ignore
      }
    }
  };

  // Touch pinch-to-zoom handlers for mobile
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && !pinchDisabled) {
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      initialPinchDistRef.current = dist;
      initialScaleRef.current = scale;
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (
      e.touches.length === 2 &&
      !pinchDisabled &&
      initialPinchDistRef.current &&
      setTransform
    ) {
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      const ratio = dist / initialPinchDistRef.current;
      const nextScale = Math.min(
        maxScale,
        Math.max(minScale, Number((initialScaleRef.current * ratio).toFixed(2)))
      );
      setTransform(position.x, position.y, nextScale);
    }
  };

  const handleTouchEnd = () => {
    initialPinchDistRef.current = null;
  };

  return (
    <div
      ref={wrapperRef}
      className={`overflow-hidden relative ${wrapperClassName}`}
      style={{
        touchAction: panningDisabled ? "auto" : "none",
        cursor: panningDisabled ? "default" : isDraggingRef.current ? "grabbing" : "grab",
        ...wrapperStyle,
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <div
        className={`transform-gpu will-change-transform ${contentClassName}`}
        style={{
          transform: `translate3d(${position.x}px, ${position.y}px, 0) scale(${scale})`,
          transformOrigin: "center center",
          transition: isDraggingRef.current ? "none" : "transform 0.05s ease-out",
          ...contentStyle,
        }}
      >
        {children}
      </div>
    </div>
  );
}
