import {
    BASE_BAG,
    BASE_MAX_HP,
    UPGRADES,
    type UpgradeId,
} from "../game/balance";
import type { Meta } from "../game/meta";
import { PixelSprite } from "./PixelSprite";

interface Props {
    meta: Meta;
    canContinue: boolean;
    onContinue: () => void;
    onNew: () => void;
    onBuy: (id: UpgradeId) => void;
}

const RULES = [
    "Move with WASD / arrows, or tap the map.",
    "Your face color is the distance to danger: white safe, blue 3 tiles, yellow 2, red 1.",
    "Each block has a boss. Beat it to get the key to the next blocks.",
    `Bag holds ${BASE_BAG} items (more with upgrades). A full bag leaves chests on the floor.`,
    "Combat: both roll a d6. Damage = attack die + bonus - (defense die + bonus).",
    "Your score turns into souls when the run ends. Spend souls on upgrades.",
];

export function MenuScreen({
    meta,
    canContinue,
    onContinue,
    onNew,
    onBuy,
}: Props) {
    const ids = Object.keys(UPGRADES) as UpgradeId[];
    return (
        <main className="fixed inset-0 overflow-y-auto bg-black">
            <div className="mx-auto flex base:max-w-xl md:h-full flex-col md:justify-center gap-5 md:gap-10 px-4 py-8 pb-[max(2rem,env(safe-area-inset-bottom))]">
                <div className="flex md:justify-center flex-col md:flex-row gap-5 md:gap-10">
                    <div className="flex md:justify-center flex-col gap-5">
                        <header className="text-center">
                            <PixelSprite
                                name="skull"
                                color="#e0303f"
                                className="mx-auto mb-3 size-16"
                            />
                            <h1 className="text-[18px] leading-relaxed">
                                THE MIGHTY HAUNT
                            </h1>
                            <p className="mt-1 text-[8px] text-dim">
                                An endless dungeon. Every run makes you
                                stronger.
                            </p>
                        </header>

                        <div className="flex flex-col gap-2">
                            {canContinue && (
                                <button
                                    className="btn bg-black py-3! text-[10px]!"
                                    onClick={onContinue}
                                >
                                    Continue run
                                </button>
                            )}
                            <button
                                className={`btn py-3! text-[10px]! ${canContinue ? "bg-black" : "bg-white text-black"}`}
                                onClick={onNew}
                            >
                                {canContinue
                                    ? "New run (ends current)"
                                    : "Start run"}
                            </button>
                        </div>

                        <dl className="grid grid-cols-3 gap-2 text-center">
                            {[
                                ["BEST SCORE", meta.best],
                                ["SOULS", meta.souls],
                                ["RUNS", meta.runs],
                            ].map(([label, value]) => (
                                <div
                                    key={label}
                                    className="rounded-lg border-2 border-dim p-2"
                                >
                                    <dt className="text-[7px] text-dim">
                                        {label}
                                    </dt>
                                    <dd className="mt-1 text-[12px] text-gold">
                                        {value}
                                    </dd>
                                </div>
                            ))}
                        </dl>
                    </div>

                    <div className="flex flex-col md:justify-center">
                        <h2 className="mb-2 text-[10px]">UPGRADES</h2>
                        <ul className="flex flex-col gap-2">
                            {ids.map((id) => {
                                const info = UPGRADES[id];
                                const level = meta.upgrades[id];
                                const maxed = level >= info.max;
                                const cost = info.cost(level);
                                return (
                                    <li
                                        key={id}
                                        className="rounded-lg border-2 border-dim p-2.5"
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-[9px]">
                                                {info.name}
                                            </span>
                                            <span
                                                className="flex gap-0.5"
                                                role="img"
                                                aria-label={`Level ${level} of ${info.max}`}
                                            >
                                                {Array.from(
                                                    { length: info.max },
                                                    (_, i) => (
                                                        <span
                                                            key={i}
                                                            className={`size-2.5 ${i < level ? "bg-gold" : "bg-[#333]"}`}
                                                        />
                                                    ),
                                                )}
                                            </span>
                                        </div>
                                        <p className="mt-1 text-[7px] text-dim">
                                            {info.effect}
                                        </p>
                                        <p className="mt-0.5 text-[7px] text-gold">
                                            Now: {info.now(level)}
                                        </p>
                                        <button
                                            className="btn mt-2 w-full bg-black"
                                            disabled={
                                                maxed || meta.souls < cost
                                            }
                                            onClick={() => onBuy(id)}
                                        >
                                            {maxed
                                                ? "MAX"
                                                : `Upgrade · ${cost} souls`}
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                        <p className="mt-2 text-[7px] text-dim">
                            Base: {BASE_MAX_HP} HP. Upgrades apply to the next
                            run you start.
                        </p>
                    </div>
                </div>

                <div className="flex flex-col items-center">
                    <h2 className="mb-2 text-[10px]">HOW TO PLAY</h2>
                    <ul className="flex list-disc flex-col gap-1.5 pl-4 text-[8px] text-dim">
                        {RULES.map((rule) => (
                            <li key={rule}>{rule}</li>
                        ))}
                    </ul>
                </div>
            </div>
        </main>
    );
}
