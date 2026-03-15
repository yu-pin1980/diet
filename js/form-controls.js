import { escapeHtml } from "./utils.js";

function formatAttr(name, value) {
  return value === undefined || value === null || value === "" ? "" : ` ${name}="${escapeHtml(String(value))}"`;
}

export function renderStepperField({
  id,
  name,
  label,
  value = "",
  placeholder = "",
  step = "1",
  min = "0",
  inputmode = "decimal",
  required = false,
  buttonStep,
  hint = "",
  optional = false,
  emptyActionLabel = "空欄にする",
  emptyNote = "",
}) {
  const increment = buttonStep ?? step;

  return `
    <div class="field">
      <div class="field-head">
        <label for="${escapeHtml(id)}">${escapeHtml(label)}</label>
        <div class="field-head-side">
          ${optional ? '<span class="field-badge">任意</span>' : ""}
          ${hint ? `<span class="field-hint-inline">${escapeHtml(hint)}</span>` : ""}
        </div>
      </div>
      <div class="number-stepper">
        <button
          class="stepper-button"
          type="button"
          data-action="adjust-number"
          data-target-id="${escapeHtml(id)}"
          data-step="-${escapeHtml(String(increment))}"
          aria-label="${escapeHtml(label)}を減らす"
        >
          -
        </button>
        <input
          class="number-stepper-input"
          id="${escapeHtml(id)}"
          name="${escapeHtml(name)}"
          type="number"
          inputmode="${escapeHtml(inputmode)}"
          step="${escapeHtml(String(step))}"
          min="${escapeHtml(String(min))}"
          placeholder="${escapeHtml(String(placeholder))}"
          value="${escapeHtml(String(value ?? ""))}"
          ${required ? "required" : ""}
          ${formatAttr("data-empty-base", placeholder)}
        />
        <button
          class="stepper-button"
          type="button"
          data-action="adjust-number"
          data-target-id="${escapeHtml(id)}"
          data-step="${escapeHtml(String(increment))}"
          aria-label="${escapeHtml(label)}を増やす"
        >
          +
        </button>
      </div>
      ${(optional || emptyNote)
        ? `
          <div class="field-meta">
            <span class="field-note">${escapeHtml(emptyNote || "未計測・不明の日は 0 ではなく空欄のままでOKです。")}</span>
            ${optional
              ? `
                <button
                  class="field-clear-button"
                  type="button"
                  data-action="clear-number-field"
                  data-target-id="${escapeHtml(id)}"
                >
                  ${escapeHtml(emptyActionLabel)}
                </button>
              `
              : ""}
          </div>
        `
        : ""}
    </div>
  `;
}
