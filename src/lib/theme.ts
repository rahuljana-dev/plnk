export type Theme = "light" | "dark";

export const THEME_KEY = "inbit-theme";

/** Runs in <head> before the first paint, so a dark page never flashes light. */
export const THEME_SCRIPT = `(function(){try{if(localStorage.getItem("${THEME_KEY}")==="dark")document.documentElement.classList.add("dark")}catch(e){}})()`;
