import type { Hint } from "../game/hint";

/** dots beside the map: one dot per danger at the nearest distance */
export function DangerIndicator({ hint }: { hint: Hint }) {
    const label = hint.count
        ? `${hint.count} dangers, distance ${hint.distance} tiles`
        : "Safe";
    return (
        <div
            role="status"
            aria-label={label}
            className="pointer-events-none absolute top-[max(5rem,env(safe-area-inset-top))] right-[max(0.5rem,env(safe-area-inset-left))] flex w-16 flex-col items-center gap-2 rounded-md border-2 border-dim bg-black/75 px-1 py-2"
        >
            <span className="text-[7px]" style={{ color: hint.color }}>
                {hint.count
                    ? `${hint.distance} ${hint.distance === 1 ? "TILE" : "TILES"}`
                    : "SAFE"}
            </span>
            {hint.count > 0 && (
                <div className="flex max-w-11 flex-wrap justify-center gap-1">
                    {Array.from({ length: hint.count }, (_, i) => (
                        <span
                            key={i}
                            className="size-2 rounded-full"
                            style={{ background: hint.color }}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}
