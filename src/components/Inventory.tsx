import type { Dispatch } from "react";
import { ITEMS, ITEM_IDS } from "../game/items";
import type { Action, GameState } from "../game/types";
import { PixelSprite } from "./PixelSprite";

export function Inventory({
    bag,
    dispatch,
}: {
    bag: GameState["bag"];
    dispatch: Dispatch<Action>;
}) {
    return (
        <div className="flex flex-wrap gap-1.5">
            {ITEM_IDS
                .filter((item) => bag[item] > 0)
                .map((item) => (
                    <button
                        key={item}
                        className="btn flex items-center gap-1.5"
                        title={ITEMS[item].description}
                        onClick={() => dispatch({ type: "useItem", item })}
                    >
                        <PixelSprite name={item} color={ITEMS[item].color} className="size-5" />
                        {bag[item]}
                    </button>
                ))}
        </div>
    );
}
