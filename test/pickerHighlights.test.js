import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";

describe("selection picker recommendations", () => {
  it("highlights upgrade-ready passives and stage boss-bane weapons", async () => {
    const html = await readFile("index.html", "utf8");
    document.open();
    document.write(html);
    document.close();
    await import("../js/app.js?picker-highlights");
    await import("../js/features/mission-selection/missionPicker.js?picker-highlights");

    document.querySelector("#weapon-slots .weapon-slot-empty").click();
    expect(
      document.querySelector(
        '#weapon-picker .pick-option[data-name="pf"] [data-reason="boss"]',
      ),
    ).toBeNull();

    document.getElementById("stage-trigger").click();
    document.querySelector('#stage-picker-modal [data-key="ib"]').click();
    expect(
      document.querySelector(
        '#weapon-picker .pick-option[data-name="pf"] [data-reason="boss"]',
      )?.textContent,
    ).toBe("Boss bane");

    document
      .querySelector('#weapon-picker .pick-option[data-name="lg"]')
      .click();
    expect(
      document
        .querySelector("#weapon-slots .weapon-slot-item")
        ?.getAttribute("aria-label"),
    ).toBe("Change Lasgun");
    document.querySelector("#passive-slots .passive-slot-empty").click();
    expect(
      document.querySelector('#passive-picker .pick-option[data-name="gn"]')
        ?.dataset.hinted,
    ).toBe("true");
    expect(
      document.querySelector(
        '#passive-picker .pick-option[data-name="gn"] [data-reason="upgrade"]',
      )?.textContent,
    ).toBe("Upgrade ready");
  });
});
