import { useEffect, useState, type Dispatch } from "react";
import { ITEMS } from "../game/items";
import { computeScore } from "../game/engine";
import { randomSeed } from "../game/storage";
import type { Action, GameState, Upgrades } from "../game/types";
import { FightDialog } from "./FightDialog";
import { Legend } from "./Legend";
import { Modal } from "./Modal";

interface Props {
    state: GameState;
    dispatch: Dispatch<Action>;
    upgrades: Upgrades;
    onMenu: () => void;
}


function useIsMobileEnv() {
    const [isMobile, setIsMobile] = useState<boolean>(() => {
        if (typeof window === "undefined") return false;
        const coarsePointer =
            window.matchMedia?.("(pointer: coarse)").matches ?? false;
        const smallViewport = window.innerWidth < 768;
        const touchPoints = (navigator.maxTouchPoints ?? 0) > 0;
        return (
            (coarsePointer && smallViewport) || (touchPoints && smallViewport)
        );
    });

    useEffect(() => {
        if (typeof window === "undefined") return;
        const mqCoarse = window.matchMedia?.("(pointer: coarse)");
        const mqSmall = window.matchMedia?.("(max-width: 767px)");

        const update = () => {
            const coarse = mqCoarse?.matches ?? false;
            const small = mqSmall?.matches ?? window.innerWidth < 768;
            const touch = (navigator.maxTouchPoints ?? 0) > 0;
            setIsMobile((coarse && small) || (touch && small));
        };

        update();
        mqCoarse?.addEventListener?.("change", update);
        mqSmall?.addEventListener?.("change", update);
        window.addEventListener("resize", update);
        return () => {
            mqCoarse?.removeEventListener?.("change", update);
            mqSmall?.removeEventListener?.("change", update);
            window.removeEventListener("resize", update);
        };
    }, []);

    return isMobile;
}

export function GameDialogs({ state, dispatch, upgrades, onMenu }: Props) {
    const isMobile = useIsMobileEnv();
    const { fight, popup } = state;
    const isDead = !fight && state.hp <= 0;
    const hasPopup = !fight && state.hp > 0 && Boolean(popup);

    const close = () => dispatch({ type: "closePopup" });
    const playAgain = () =>
        dispatch({ type: "new", seed: randomSeed(), upgrades });
    const keyHint = (hint: string) => (isMobile ? "" : ` ${hint}`);

    useEffect(() => {
        if (isMobile || (!isDead && !hasPopup)) return;

        const onKeyDown = (e: KeyboardEvent) => {
            if (e.repeat) return;

            const target = e.target as HTMLElement | null;
            if (
                target &&
                (target.tagName === "INPUT" ||
                    target.tagName === "TEXTAREA" ||
                    target.isContentEditable)
            ) {
                return;
            }

            const key = e.key.toLowerCase();

            if (hasPopup) {
                if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    close();
                }
                return;
            }

            if (isDead) {
                if (key === "r" || e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    playAgain();
                } else if (key === "m" || e.key === "Escape") {
                    e.preventDefault();
                    onMenu();
                }
            }
        };

        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [isMobile, isDead, hasPopup, upgrades, onMenu]);

    // the last roll stays visible before the death screen
    if (fight)
        return (
            <FightDialog
                key={fight.key}
                fight={fight}
                state={state}
                dispatch={dispatch}
            />
        );

    if (state.hp <= 0) {
        const score = computeScore(state);
        const result = state.result;
        return (
            <Modal
                title="YOU DIED"
                icon="skull"
                color="#fff"
                actions={[
                    {
                        label: `Play again${keyHint("[Enter]")}`,
                        onClick: playAgain,
                    },
                    { label: `Menu${keyHint("[M]")}`, onClick: onMenu },
                ]}
            >
                Score: {score}
                {result?.isBest && <b className="text-gold"> NEW BEST!</b>}
                <br />
                Blocks explored: {Object.keys(state.squares).length}
                <br />
                Bosses: {state.stats.bosses} &nbsp; Monsters:{" "}
                {state.stats.kills}
                <br />
                <br />
                {result ? (
                    <span className="text-gold">
                        +{result.souls} souls · best {result.best}
                    </span>
                ) : (
                    "..."
                )}
            </Modal>
        );
    }

    if (popup?.type === "chest")
        return (
            <Modal
                title={popup.treasure ? "TREASURE FOUND" : "TREASURE CHEST"}
                icon={popup.taken ? popup.item : "chest"}
                color={popup.taken ? ITEMS[popup.item].color : "#ffe66d"}
                actions={[
                    {
                        label: `${popup.taken ? "Take" : "OK"}${keyHint("[Enter]")}`,
                        onClick: close,
                    },
                ]}
            >
                {popup.taken ? (
                    <>
                        You got <b>{ITEMS[popup.item].name}</b>:{" "}
                        {ITEMS[popup.item].description}.
                        {popup.treasure && (
                            <span className="text-gold"> Bonus points!</span>
                        )}
                    </>
                ) : (
                    <>
                        Your bag is full ({state.bagCap}/{state.bagCap}), so the{" "}
                        <b>{ITEMS[popup.item].name}</b> stays here. Use or drop
                        an item, then press Pick up.
                    </>
                )}
                <br />
            </Modal>
        );

    if (popup?.type === "help")
        return (
            <Modal
                title="HOW TO PLAY"
                icon="face"
                color="#fff"
                actions={[
                    { label: `Close${keyHint("[Esc]")}`, onClick: close },
                ]}
            >
                Move one tile with WASD / arrow keys, or tap the map.
                <br />
                <br />
                Your face color shows the distance to danger. The dots beside
                the map count the dangers.
                <br />
                <br />
                Every block has a boss. Defeat it to get the key, then the exits
                open.
                <br />
                <br />
                Combat: roll dice in turns. Damage = attack die minus defense
                die.
                <br />
                <br />
                Your bag holds {state.bagCap} items. If it is full, chest items
                stay on the floor until you free a slot.
                <br />
                <br />
                <Legend />
            </Modal>
        );

    return null;
}
