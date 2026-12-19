import "@testing-library/jest-dom/vitest";

// Node 25+ defines its own experimental localStorage/sessionStorage globals.
// Without --localstorage-file they are undefined, and they shadow happy-dom's
// implementations. Replace them with happy-dom's Storage when that happens.
for (const key of ["localStorage", "sessionStorage"] as const) {
  if (globalThis[key] === undefined) {
    Object.defineProperty(globalThis, key, {
      value: new Storage(),
      configurable: true,
      writable: true,
    });
  }
}
