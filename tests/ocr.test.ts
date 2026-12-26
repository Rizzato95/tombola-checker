import { expect, it } from "vitest";
import { recognize } from "../app/lib/ocr";
it("una foto bianca non genera cartelle", () => {
  const scan = recognize({
    width: 200,
    height: 100,
    data: new Uint8ClampedArray(200 * 100 * 4).fill(255),
  });
  expect(scan.cards).toEqual([]);
  expect(scan.select(0, 0, 200, 100).v).toEqual(Array(27).fill(0));
});

// A synthetic frame with two printed cards. Each bit represents a pixel of ink.
import glyphs from "./glyphs.json";
it("separa due cartelle stampate nella stessa immagine", () => {
  const width = 1700,
    height = 720;
  const data = new Uint8ClampedArray(width * height * 4).fill(255);
  const numbers = [
    3, 0, 22, 0, 41, 0, 63, 0, 82, 0, 14, 26, 34, 0, 54, 0, 74, 0, 8, 19, 0, 0,
    49, 0, 69, 0, 90,
  ];
  for (let card = 0; card < 2; card++)
    numbers.forEach((value, i) => {
      if (!value) return;
      const x = 40 + card * 830 + (i % 9) * 84,
        y = 50 + Math.floor(i / 9) * 83;
      const rows = (glyphs as Record<string, string[]>)[String(value)];
      rows.forEach((line, j) => {
        const bits = BigInt("0x" + line);
        for (let k = 0; k < 64; k++)
          if ((bits >> BigInt(k)) & 1n) {
            const index = ((y + j + 20) * width + x + k + 10) * 4;
            data.fill(0, index, index + 3);
          }
      });
    });
  const { cards } = recognize({ width, height, data });
  expect(cards).toHaveLength(2);
  for (const card of cards) expect(card.v).toEqual(numbers);
});
