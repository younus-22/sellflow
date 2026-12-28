/** Runs before the first paint, so a saved choice never flashes the other theme. */
export const themeScript = 'try{var t=localStorage.getItem("theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}';
