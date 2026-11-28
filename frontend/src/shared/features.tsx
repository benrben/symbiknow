import { createContext, useContext } from "react";

/** Parts of the screens a host may leave out. The original app shows everything; the embeddable package hides the connection views and adds the "check a change" panel. */
export type Features = { connections: boolean; imagine: boolean };
export const FeaturesContext = createContext<Features>({ connections: true, imagine: false });
export const useFeatures = () => useContext(FeaturesContext);
