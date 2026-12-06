import React, { useEffect, useRef } from "react";
export function Drawing({ length, width, height, style }) {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current,
      ctx = c.getContext("2d");
    const s = 2;
    c.width = 460 * s;
    c.height = 274 * s;
    ctx.scale(s, s);
    ctx.clearRect(0, 0, 460, 274);
    const l = Math.max(80, Math.min(210, (+length || 240) * 0.65)),
      w = Math.max(55, Math.min(119, (+width || 160) * 0.55)),
      h = Math.max(32, Math.min(88, (+height || 80) * 0.66));
    const x = 225 - (l - w) / 2,
      y = 158 + (l * 0.28 + w * 0.38 - h) / 2;
    const p = (a, b, z) => [x + a - b, y + a * 0.28 - b * -0.38 - z]; // front corner is at (l,w)
    const poly = (pts, fill, stroke = "#c9e4ef") => {
      ctx.beginPath();
      pts.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b)));
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.35;
      ctx.stroke();
    };
    const line = (a, b, color = "#99bed1", dash = []) => {
      ctx.beginPath();
      ctx.setLineDash(dash);
      ctx.moveTo(...a);
      ctx.lineTo(...b);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.setLineDash([]);
    };
    const base = p(0, 0, h),
      back = p(l, 0, h),
      front = p(l, w, h),
      side = p(0, w, h);
    poly([base, back, front, side], "#36566a");
    if (style === "Mailer box") {
      const t = [base[0] - 12, base[1] - w * 0.63],
        u = [back[0] - 12, back[1] - w * 0.63];
      poly([base, back, u, t], "#58798a");
      poly([t, u, [u[0] - 7, u[1] - 10], [t[0] - 7, t[1] - 10]], "#7692a0");
      poly(
        [base, t, [t[0] - 15, t[1] + 8], [base[0] - 11, base[1] + 5]],
        "#476878",
      );
      line(base, back, "#e4ac72", [3, 3]);
    } else {
      line(p(0, w * 0.5, h), p(l, w * 0.5, h), "#f0b77d", [5, 3]);
    }
    poly([side, front, p(l, w, 0), p(0, w, 0)], "#547689");
    poly([front, back, p(l, 0, 0), p(l, w, 0)], "#334f60");
    for (let i = 4; i < l; i += 6)
      line(p(i, w, h - 2), p(i - 2, w, h - 6), "#a0becc");
    function dimension(a, b, label, dx, dy) {
      const A = [a[0] + dx, a[1] + dy],
        B = [b[0] + dx, b[1] + dy];
      line(a, A, "#7f9dac", [2, 3]);
      line(b, B, "#7f9dac", [2, 3]);
      line(A, B, "#eeac73");
      for (const v of [A, B])
        line([v[0] - 3, v[1] + 3], [v[0] + 3, v[1] - 3], "#eeac73");
      ctx.save();
      ctx.translate((A[0] + B[0]) / 2, (A[1] + B[1]) / 2);
      let angle = Math.atan2(B[1] - A[1], B[0] - A[0]);
      if (angle > Math.PI / 2) angle -= Math.PI;
      if (angle < -Math.PI / 2) angle += Math.PI;
      ctx.rotate(angle);
      ctx.font = "12px monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = "#f7c299";
      ctx.fillText(label, 0, -5);
      ctx.restore();
    }
    dimension(p(0, w, 0), p(l, w, 0), String(length || "—"), -2, 17);
    dimension(p(l, w, 0), p(l, 0, 0), String(width || "—"), 13, 15);
    dimension(back, p(l, 0, 0), String(height || "—"), 18, 0);
  }, [length, width, height, style]);
  return (
    <canvas
      ref={ref}
      aria-label={
        style +
        " schematic, " +
        [length, width, height].join(" by ") +
        " millimetres"
      }
      role="img"
    />
  );
}
