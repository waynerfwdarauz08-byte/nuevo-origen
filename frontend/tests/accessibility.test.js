import { test } from "node:test";
import assert from "node:assert/strict";
import english from "../src/locales/en.js";
import { setLanguage, uiText, dateLocale } from "../src/services/i18n.js";
import { lockPageScroll } from "../src/services/scrollLock.js";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

test("todo texto estático registrado para traducción tiene entrada inglesa", () => {
  function check(directory) {
    for (const item of readdirSync(directory, { withFileTypes: true })) {
      const filename = join(directory, item.name);
      if (item.isDirectory()) { if (item.name !== "locales") check(filename); continue; }
      if (!/\.(jsx|js)$/.test(filename)) continue;
      const source = readFileSync(filename, "utf8");
      for (const match of source.matchAll(/uiText\(\s*("(?:\\.|[^"\\])*")/g)) {
        const key = JSON.parse(match[1].replace(/\\x([0-9a-f]{2})/gi, "\\u00$1"));
        assert.ok(Object.hasOwn(english, key), `${item.name}: ${key}`);
      }
    }
  }
  check(fileURLToPath(new URL("../src/", import.meta.url)));
});

test("el idioma conserva interpolaciones, códigos y contenido sin traducción", () => {
  const previous = globalThis.document;
  globalThis.document = { documentElement: { lang: "es" } };
  try {
    setLanguage("en");
    assert.equal(uiText("Cerrar"), "Close");
    assert.equal(dateLocale(), "en-US");
    assert.equal(
      uiText("{p0} sin leer", { p0: "9007199254740993" }),
      "9007199254740993 unread",
    );
    assert.equal(
      uiText("Contenido privado sin traducción"),
      "Contenido privado sin traducción",
    );
    assert.equal(uiText(undefined), "");
    setLanguage("es");
    assert.equal(uiText("Cerrar"), "Cerrar");
    assert.equal(dateLocale(), "es-CR");
    assert.equal(document.documentElement.lang, "es");
  } finally {
    setLanguage("es");
    globalThis.document = previous;
  }
});

test("las traducciones conservan todos los campos interpolados", () => {
  for (const [source, translated] of Object.entries(english)) {
    assert.ok(typeof translated === "string" && translated.length > 0);
    assert.deepEqual(
      (source.match(/\{p\d+\}/g) || []).sort(),
      (translated.match(/\{p\d+\}/g) || []).sort(),
      source,
    );
  }
});

test("dos ventanas comparten bloqueo y restauran posición y estilos solo al cerrar la última", () => {
  const previous = {
    document: globalThis.document,
    window: globalThis.window,
    computed: globalThis.getComputedStyle,
  };
  const html = {
    style: { overflow: "auto", scrollBehavior: "smooth" },
    clientWidth: 980,
  };
  const body = {
    style: {
      position: "relative",
      top: "",
      left: "",
      width: "",
      paddingRight: "5px",
    },
  };
  const positions = [];
  globalThis.document = { documentElement: html, body };
  globalThis.window = {
    innerWidth: 1000,
    scrollX: 0,
    scrollY: 600,
    scrollTo: (...args) => positions.push(args),
  };
  globalThis.getComputedStyle = () => ({ paddingRight: "5px" });
  let closeFirst, closeSecond;
  try {
    closeFirst = lockPageScroll();
    closeSecond = lockPageScroll();
    assert.equal(body.style.position, "fixed");
    assert.equal(body.style.top, "-600px");
    assert.equal(body.style.paddingRight, "25px");
    closeFirst();
    closeFirst();
    assert.equal(body.style.position, "fixed");
    assert.equal(positions.length, 0);
    closeSecond();
    assert.equal(body.style.position, "relative");
    assert.equal(body.style.paddingRight, "5px");
    assert.equal(html.style.overflow, "auto");
    assert.equal(html.style.scrollBehavior, "smooth");
    assert.deepEqual(positions, [[0, 600]]);
  } finally {
    closeFirst?.();
    closeSecond?.();
    globalThis.document = previous.document;
    globalThis.window = previous.window;
    globalThis.getComputedStyle = previous.computed;
  }
});
