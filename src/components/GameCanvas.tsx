import {
    useEffect,
    useRef,
    useState,
    type Dispatch,
    type MouseEvent,
    type PointerEvent,
} from "react";
import type { Action, GameState, Point } from "../game/types";
import { drawMap, type Camera } from "../render/drawMap";

interface Props {
    state: GameState;
    dispatch: Dispatch<Action>;
    zoom: number;
    zoomBy: (factor: number) => void;
}

export function GameCanvas({ state, dispatch, zoom, zoomBy }: Props) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const camera = useRef<Camera>({ tile: 24, originX: 0, originY: 0 });
    const [size, setSize] = useState({ width: 0, height: 0 });
    // for pinch zoom on phones
    const pointers = useRef(new Map<number, { x: number; y: number }>());
    const pinched = useRef(false);

    useEffect(() => {
        const canvas = canvasRef.current!;
        const observer = new ResizeObserver(([entry]) => {
            const { width, height } = entry.contentRect;
            setSize({ width, height });
        });
        observer.observe(canvas);
        // gambar ulang setelah font pixel selesai dimuat
        document.fonts.ready.then(() => setSize((s) => ({ ...s })));

        // must be non-passive so the page does not scroll
        const onWheel = (event: WheelEvent) => {
            event.preventDefault();
            zoomBy(Math.exp(-event.deltaY * 0.0015));
        };
        canvas.addEventListener("wheel", onWheel, { passive: false });
        return () => {
            observer.disconnect();
            canvas.removeEventListener("wheel", onWheel);
        };
    }, [zoomBy]);

    useEffect(() => {
        const canvas = canvasRef.current!;
        const { width, height } = size;
        if (!width || !height) return;
        const ratio = window.devicePixelRatio || 1;
        canvas.width = width * ratio;
        canvas.height = height * ratio;
        const ctx = canvas.getContext("2d")!;
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        camera.current = drawMap(ctx, state, width, height, zoom);
    }, [state, size, zoom]);

    const cellAt = (event: MouseEvent): Point => {
        const rect = canvasRef.current!.getBoundingClientRect();
        const { tile, originX, originY } = camera.current;
        return [
            Math.floor((event.clientX - rect.left - originX) / tile),
            Math.floor((event.clientY - rect.top - originY) / tile),
        ];
    };

    const spread = () => {
        const [a, b] = [...pointers.current.values()];
        return Math.hypot(a.x - b.x, a.y - b.y);
    };

    const onPointerDown = (event: PointerEvent) => {
        if (!pointers.current.size) pinched.current = false;
        pointers.current.set(event.pointerId, {
            x: event.clientX,
            y: event.clientY,
        });
    };

    const onPointerMove = (event: PointerEvent) => {
        if (!pointers.current.has(event.pointerId)) return;
        const before = pointers.current.size === 2 ? spread() : 0;
        pointers.current.set(event.pointerId, {
            x: event.clientX,
            y: event.clientY,
        });
        if (before) {
            pinched.current = true;
            zoomBy(spread() / before);
        }
    };

    const onPointerEnd = (event: PointerEvent) => {
        pointers.current.delete(event.pointerId);
    };

    return (
        <canvas
            ref={canvasRef}
            aria-label="Dungeon map"
            className="absolute inset-0 size-full touch-none"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerEnd}
            onPointerCancel={onPointerEnd}
            onPointerLeave={onPointerEnd}
            onClick={(event) => {
                // do not walk if this touch was used for zooming
                if (pinched.current) return;
                dispatch({
                    type: state.flagMode ? "toggleMark" : "walkTo",
                    target: cellAt(event),
                });
            }}
            onContextMenu={(event) => {
                event.preventDefault();
                dispatch({ type: "toggleMark", target: cellAt(event) });
            }}
        />
    );
}
