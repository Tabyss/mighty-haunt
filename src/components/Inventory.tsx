import type { Dispatch } from "react";
import { ITEMS } from "../game/constants";
import type { Action, GameState, ItemId } from "../game/types";

export function Inventory({
    bag,
    dispatch,
}: {
    bag: GameState["bag"];
    dispatch: Dispatch<Action>;
}) {
    return (
        <div className="flex flex-wrap gap-1.5">
            {(Object.keys(ITEMS) as ItemId[])
                .filter((item) => bag[item] > 0)
                .map((item) => (
                    <button
                        key={item}
                        className="btn"
                        title={ITEMS[item].description}
                        onClick={() => dispatch({ type: "useItem", item })}
                    >
                        {ITEMS[item].name} {bag[item]}
                    </button>
                ))}
        </div>
    );
}
