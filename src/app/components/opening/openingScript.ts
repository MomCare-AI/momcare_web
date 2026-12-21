export const OPENING_ID = "opening";
export const OPENING_SEEN_KEY = "momcare:opening-seen";

/** Never trap anyone: if the page's own code fails to load, the screen goes. */
const GIVE_UP_MS = 8000;

/**
 * Decides, before anything is painted, whether the opening screen plays.
 *
 * It plays once per browser tab. It is skipped for people who ask for less
 * motion and for links that point at a section (#about). `?opening=1` always
 * plays it, for checking the design. With scripts off, the screen stays hidden.
 */
export const OPENING_SCRIPT = `(function(){
var el=document.getElementById("${OPENING_ID}");
if(!el)return;
var state="play";
try{
var forced=new URLSearchParams(location.search).get("opening")==="1";
if(!forced&&(location.hash||sessionStorage.getItem("${OPENING_SEEN_KEY}")||matchMedia("(prefers-reduced-motion: reduce)").matches))state="skip";
sessionStorage.setItem("${OPENING_SEEN_KEY}","1");
}catch(e){}
el.setAttribute("data-started",String(performance.now()));
el.setAttribute("data-state",state);
setTimeout(function(){if(el.getAttribute("data-state")==="play")el.setAttribute("data-state","skip")},${GIVE_UP_MS});
})()`;
