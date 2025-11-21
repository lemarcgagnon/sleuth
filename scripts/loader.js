// scripts/loader.js
// ES Module loader for scripts
export async function resolve(specifier, context, nextResolve) {
  return nextResolve(specifier);
}

export async function load(url, context, nextLoad) {
  return nextLoad(url);
}
