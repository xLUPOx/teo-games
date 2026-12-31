// The data files of the page (maps, scenarios, documents, which drawing each card uses). In a single-file build
// this module is replaced by one that carries them inside.
export const carica = async (nome) => (await fetch(new URL(`./${nome}.json`, import.meta.url))).json();
