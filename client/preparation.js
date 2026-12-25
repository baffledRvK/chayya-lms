import { badge, esc, icon } from "./ui.js";

// Always measure from the kitchen's recorded start. Tabs can sleep between ticks.
export function elapsed(start, end) {
  const seconds = Math.max(0, Math.floor((end - start) / 1000));
  const pad = (n) => String(n).padStart(2, "0");
  return pad(Math.floor(seconds / 60)) + ":" + pad(seconds % 60);
}

export function remaining(start, minutes, now) {
  const left = start + minutes * 60000 - now;
  if (left <= 0) return "Taking a little longer";
  if (left < 60000) return "Less than a minute left";
  return "About " + Math.ceil(left / 60000) + " min left";
}

export function orderStatus(order, now = Date.now()) {
  const { status, Preparing: start, Ready: end, prepMinutes } = order;
  if (status === "Preparing" && Number.isFinite(start)) {
    const estimate =
      Number.isInteger(prepMinutes) && prepMinutes > 0
        ? `<small data-minutes="${prepMinutes}">${remaining(start, prepMinutes, now)}</small>`
        : "";
    return `<span class="prep">
      <span class="pill prep-clock">${icon("Timer", 16)} Preparing for
        <b role="timer" aria-label="Elapsed preparation time in minutes and seconds" data-prep-start="${start}">${elapsed(start, now)}</b>
      </span>${estimate}</span>`;
  }
  const label = badge(status, status === "Ready" ? "green" : "purple");
  if (
    (status === "Ready" || status === "Collected") &&
    Number.isFinite(start) &&
    Number.isFinite(end) &&
    end >= start
  )
    return `<span class="prep">${label}<small>Prepared in ${elapsed(start, end)}</small></span>`;
  return label;
}

export function tickPreparation(now = Date.now()) {
  for (const timer of document.querySelectorAll("[data-prep-start]")) {
    const start = Number(timer.dataset.prepStart);
    timer.textContent = elapsed(start, now);
    const hint = timer.parentElement.nextElementSibling;
    if (hint) {
      const text = remaining(start, Number(hint.dataset.minutes), now);
      if (hint.textContent !== text) hint.textContent = text;
    }
  }
}

// A new order can redraw the desk before the cook presses Start.
export function selectedEstimate(id) {
  const minutes = Number(document.getElementById("estimate-" + id)?.value);
  return minutes ? { prepMinutes: minutes } : {};
}

export function estimatePicker(id, orderNumber = id.slice(-6)) {
  const selected = selectedEstimate(id).prepMinutes;
  return `<select class="prep-estimate" id="estimate-${esc(id)}" aria-label="Estimated preparation time for order ${esc(orderNumber)}">
      <option value="">No estimate</option>
      ${[1, 2, 3, 5, 7, 10, 15, 20, 25, 30, 45, 60]
        .map(
          (m) =>
            `<option value="${m}"${m === selected ? " selected" : ""}>${m} min</option>`,
        )
        .join("")}
    </select>`;
}
