export function demo() {
  let c = document.createElement("canvas");
  c.width = 840;
  c.height = 640;
  let a = c.getContext("2d")!;
  a.fillStyle = "#fff";
  a.fillRect(0, 0, 840, 640);
  a.font = "bold 42px Arial";
  a.textAlign = "center";
  a.lineWidth = 3;
  [
    [
      3, 0, 22, 0, 41, 0, 63, 0, 82, 0, 14, 26, 34, 0, 54, 0, 74, 0, 8, 19, 0,
      0, 49, 0, 69, 0, 90,
    ],
    [
      5, 0, 21, 0, 40, 0, 61, 0, 81, 0, 12, 24, 36, 0, 57, 0, 76, 0, 9, 18, 0,
      0, 47, 0, 68, 0, 89,
    ],
  ].forEach((row, k) =>
    row.forEach((v, i) => {
      let x = 42 + (i % 9) * 84,
        y = 40 + k * 312 + Math.floor(i / 9) * 83;
      a.strokeRect(x, y, 84, 83);
      if (v) {
        a.fillStyle = "#222";
        a.fillText(String(v), x + 42, y + 55);
      }
    }),
  );
  return new Promise<Blob>((ok, fail) =>
    c.toBlob((blob) => (blob ? ok(blob) : fail(Error())), "image/jpeg", 0.94),
  );
}
