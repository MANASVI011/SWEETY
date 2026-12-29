import { JSDOM } from "jsdom";
const { window } = new JSDOM("<!doctype html><body></body>");
Object.assign(globalThis, {
  window,
  document: window.document,
  FormData: window.FormData,
  HTMLElement: window.HTMLElement,
});
