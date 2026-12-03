import { test } from "node:test";
import assert from "node:assert/strict";
import { setLanguage } from "../src/services/i18n.js";
import english from "../src/locales/en.js";
import {
  notificationNames,
  notificationTitle,
  notificationLabel,
} from "../src/services/notifications.js";
test("notificaciones traducen nombres dinámicos y contador sin alterar códigos", () => {
  const previous = globalThis.document;
  globalThis.document = { documentElement: { lang: "es" } };
  try {
    setLanguage("en");
    for (const [code, label] of Object.entries(notificationNames)) {
      assert.ok(Object.hasOwn(english, label), code);
      assert.equal(notificationTitle(code), english[label]);
    }
    assert.equal(notificationLabel(1), "Notifications, 1 unread");
    assert.equal(notificationLabel(0), "Notifications");
    setLanguage("es");
    assert.equal(notificationLabel(2), "Notificaciones, 2 sin leer");
  } finally {
    setLanguage("es");
    globalThis.document = previous;
  }
});
