import { DIRECTIONS, LOAD_RADIUS, SIZE } from "../game/constants";
import { key, mod, parseKey, squareOf } from "../game/coords";
import { getHint } from "../game/hint";
import { hash } from "../game/random";
import { Tile, type GameState } from "../game/types";
import { getWorld, isDanger, type World } from "../game/world";
import { drawSprite, type SpriteName } from "./sprites";

/** tile position & size on screen, also used to read clicks */
export interface Camera {
    tile: number;
    originX: number;
    originY: number;
}

const TRAP_SPRITE: Partial<Record<Tile, SpriteName>> = {
    [Tile.Arrow]: "arrow",
    [Tile.Spike]: "spike",
    [Tile.Pit]: "pit",
    [Tile.Monster]: "skull",
    [Tile.Boss]: "boss",
};

export function drawMap(
    ctx: CanvasRenderingContext2D,
    state: GameState,
    width: number,
    height: number,
    zoom: number,
): Camera {
    const world = getWorld(state.seed);
    const T = Math.round(
        Math.max(22, Math.floor(Math.min(width, height) / 13)) * zoom,
    );
    const ox = Math.round(width / 2 - (state.x + 0.5) * T);
    const oy = Math.round(height / 2 - (state.y + 0.5) * T);
    const [cx, cy] = squareOf(state.x, state.y);
    const loaded = (x: number, y: number) => {
        const [a, b] = squareOf(x, y);
        return (
            Math.abs(a - cx) <= LOAD_RADIUS && Math.abs(b - cy) <= LOAD_RADIUS
        );
    };
    const forVisible = (
        draw: (x: number, y: number, X: number, Y: number) => void,
    ) => {
        for (let y = Math.floor(-oy / T); y < Math.ceil((height - oy) / T); y++)
            for (
                let x = Math.floor(-ox / T);
                x < Math.ceil((width - ox) / T);
                x++
            )
                if (loaded(x, y)) draw(x, y, ox + x * T, oy + y * T);
    };

    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, width, height);

    // medan
    forVisible((x, y, X, Y) => {
        const id = key(x, y);
        if (!state.seen[id]) {
            ctx.fillStyle = "#1c1c1c";
            ctx.fillRect(X + T / 2 - 1, Y + T / 2 - 1, 2, 2);
            return;
        }
        const tile = world.tile(x, y, state.changed);
        ctx.globalAlpha =
            Math.max(Math.abs(x - state.x), Math.abs(y - state.y)) > 2
                ? 0.55
                : 1;
        if (tile === Tile.Wall) drawWall(ctx, world, x, y, X, Y, T);
        else if (!state.visited[id]) {
            ctx.strokeStyle = "#666";
            ctx.lineWidth = 1;
            ctx.strokeRect(X + T * 0.22, Y + T * 0.22, T * 0.56, T * 0.56);
            if (tile === Tile.Chest)
                drawSprite(
                    ctx,
                    "chest",
                    X + T * 0.18,
                    Y + T * 0.18,
                    T * 0.64,
                    "#ffe66d",
                );
        }
        ctx.globalAlpha = 1;
    });

    // jejak rute
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = Math.max(2, T * 0.12);
    ctx.beginPath();
    for (const edge in state.trail) {
        const [a, b] = edge.split("|").map(parseKey);
        if (!loaded(...a) || !loaded(...b)) continue;
        ctx.moveTo(ox + (a[0] + 0.5) * T, oy + (a[1] + 0.5) * T);
        ctx.lineTo(ox + (b[0] + 0.5) * T, oy + (b[1] + 0.5) * T);
    }
    ctx.stroke();

    // path dots, traps, marks
    forVisible((x, y, X, Y) => {
        const id = key(x, y);
        const mx = X + T / 2;
        const my = Y + T / 2;
        const tile = world.tile(x, y, state.changed);

        if (
            state.visited[id] &&
            !state.revealed[id] &&
            tile !== Tile.Wall &&
            tile !== Tile.Chest
        ) {
            circle(ctx, mx, my, T * 0.13, "#fff");
            // pintu antar square
            if (mod(x, SIZE) === 0 || mod(y, SIZE) === 0) {
                circle(ctx, mx, my, T * 0.3, "#fff");
                circle(ctx, mx, my, T * 0.14, "#000");
            }
        }

        // a chest stays on the map until its item is taken
        if (tile === Tile.Chest && state.seen[id])
            drawSprite(
                ctx,
                "chest",
                X + T * 0.18,
                Y + T * 0.18,
                T * 0.64,
                "#ffe66d",
            );
        if (tile === Tile.Chest && state.treasure[id]) {
            ctx.strokeStyle = "#ffe66d";
            ctx.lineWidth = 3;
            ctx.setLineDash([4, 3]);
            ctx.strokeRect(X + 2, Y + 2, T - 4, T - 4);
            ctx.setLineDash([]);
        }
        // the boss is visible as soon as you stand next to it
        if (tile === Tile.Boss && state.seen[id]) {
            ctx.fillStyle = "#000";
            ctx.fillRect(X + 2, Y + 2, T - 4, T - 4);
            drawSprite(
                ctx,
                "boss",
                X + T * 0.1,
                Y + T * 0.1,
                T * 0.8,
                "#e0303f",
            );
        }

        const trap =
            state.revealed[id] && isDanger(tile)
                ? TRAP_SPRITE[tile]
                : undefined;
        if (trap) {
            ctx.fillStyle = "#000";
            ctx.fillRect(X + 2, Y + 2, T - 4, T - 4);
            drawSprite(
                ctx,
                trap,
                X + T * 0.14,
                Y + T * 0.14,
                T * 0.72,
                "#e0303f",
            );
        }
        if (state.marks[id] && !trap)
            drawSprite(
                ctx,
                "flag",
                X + T * 0.2,
                Y + T * 0.18,
                T * 0.64,
                "#ffe66d",
            );
    });
    if (!state.keys[key(cx, cy)])
        for (let i = 0; i < SIZE; i++)
            for (let j = 0; j < SIZE; j++) {
                const x = cx * SIZE + i;
                const y = cy * SIZE + j;
                const onEdge =
                    i === 0 || j === 0 || i === SIZE - 1 || j === SIZE - 1;
                if (
                    !onEdge ||
                    !state.seen[key(x, y)] ||
                    world.tile(x, y, state.changed) === Tile.Wall
                )
                    continue;
                const locked = DIRECTIONS.some(([dx, dy]) => {
                    const [nx, ny] = squareOf(x + dx, y + dy);
                    return (
                        (nx !== cx || ny !== cy) &&
                        !state.squares[key(nx, ny)] &&
                        world.tile(x + dx, y + dy, state.changed) !== Tile.Wall
                    );
                });
                if (!locked) continue;
                ctx.fillStyle = "#000";
                ctx.fillRect(ox + x * T + 2, oy + y * T + 2, T - 4, T - 4);
                drawSprite(
                    ctx,
                    "lock",
                    ox + x * T + T * 0.14,
                    oy + y * T + T * 0.14,
                    T * 0.72,
                    "#ffe66d",
                );
            }

    // pemain
    const px = ox + state.x * T;
    const py = oy + state.y * T;
    ctx.fillStyle = "#000";
    ctx.fillRect(px + 1, py + 1, T - 2, T - 2);
    drawSprite(
        ctx,
        "face",
        px + T * 0.08,
        py + T * 0.08,
        T * 0.84,
        getHint(world, state.changed, state.x, state.y).color,
    );

    drawMinimap(ctx, state, world, width);
    return { tile: T, originX: ox, originY: oy };
}

function circle(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    r: number,
    color: string,
) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
}

function drawWall(
    ctx: CanvasRenderingContext2D,
    world: World,
    x: number,
    y: number,
    X: number,
    Y: number,
    T: number,
) {
    const pad = T * 0.08;
    const size = T - 2 * pad;
    switch (world.biome(...squareOf(x, y))) {
        case 0:
            drawSprite(ctx, "hill", X + pad, Y + pad, size, "#f08a30");
            break;
        case 1:
            drawSprite(ctx, "mount", X + pad, Y + pad, size, "#46961f");
            ctx.fillStyle = "#55432f";
            ctx.fillRect(X + T * 0.45, Y + T * 0.78, T * 0.12, T * 0.2);
            break;
        case 2:
            drawSprite(ctx, "wave", X + pad, Y + pad, size, "#3f97e0");
            break;
        default:
            if (hash(x, y, 21) % 3 !== 0) {
                drawSprite(ctx, "mount", X + pad, Y + pad, size, "#9a9a9a");
                break;
            }
            ctx.fillStyle = "#8c8c8c";
            for (let i = 0; i < 4; i++)
                for (let j = 0; j < 4; j++)
                    if ((i + j) % 2)
                        ctx.fillRect(
                            X + pad + i * T * 0.21,
                            Y + pad + j * T * 0.21,
                            T * 0.21,
                            T * 0.21,
                        );
    }
}

/** the 3x3 squares currently loaded */
function drawMinimap(
    ctx: CanvasRenderingContext2D,
    state: GameState,
    world: World,
    width: number,
) {
    const unit = width < 500 ? 2 : 3;
    const span = (LOAD_RADIUS * 2 + 1) * SIZE;
    const size = span * unit;
    const X = width - size - 10;
    const Y = 150;
    const [cx, cy] = squareOf(state.x, state.y);
    const startX = (cx - LOAD_RADIUS) * SIZE;
    const startY = (cy - LOAD_RADIUS) * SIZE;

    ctx.fillStyle = "#000";
    ctx.fillRect(X - 3, Y - 3, size + 6, size + 6);
    for (let y = 0; y < span; y++)
        for (let x = 0; x < span; x++) {
            const id = key(startX + x, startY + y);
            if (!state.seen[id]) continue;
            const wall =
                world.tile(startX + x, startY + y, state.changed) === Tile.Wall;
            ctx.fillStyle = wall ? "#555" : state.visited[id] ? "#fff" : "#222";
            ctx.fillRect(X + x * unit, Y + y * unit, unit, unit);
        }
    ctx.strokeStyle = "#777";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i <= span; i += SIZE) {
        ctx.moveTo(X + i * unit, Y);
        ctx.lineTo(X + i * unit, Y + size);
        ctx.moveTo(X, Y + i * unit);
        ctx.lineTo(X + size, Y + i * unit);
    }
    ctx.stroke();
    ctx.fillStyle = "#e0303f";
    ctx.fillRect(
        X + (state.x - startX) * unit,
        Y + (state.y - startY) * unit,
        unit + 1,
        unit + 1,
    );
}
