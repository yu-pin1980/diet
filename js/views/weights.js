import { renderStepperField } from "../form-controls.js";
import { renderPhotoAssistCard } from "../photo-intake.js";
import { renderSaveFeedback } from "../view-feedback.js";
import { escapeHtml, formatDate, getTodayString, sortWeightsByDate, toNumber } from "../utils.js";

function formatBodyFat(value) {
  const parsed = toNumber(value);
  return parsed === null ? "-" : `${parsed.toFixed(1)}%`;
}

export function getWeightsView(weights, photoAssist, feedback) {
  const latest = sortWeightsByDate(weights, "desc").slice(0, 10);
  const defaultDate = getTodayString();

  return `
    <section class="screen">
      <article class="card section-stack">
        <div>
          <h2>体重記録</h2>
          <p>日付・体重・体脂肪率を保存します。同じ日付は上書きです。</p>
        </div>
        <form id="weight-form" class="form-grid">
          <div class="field">
            <label for="weight-date">日付</label>
            <input id="weight-date" name="date" type="date" value="${escapeHtml(defaultDate)}" required />
          </div>
          <div class="field-row">
            ${renderStepperField({
              id: "weight-value",
              name: "weight",
              label: "体重",
              placeholder: "65.0",
              step: "0.1",
              min: "0",
              inputmode: "decimal",
              required: true,
              buttonStep: "0.5",
              hint: "0.5kgずつ",
            })}
            ${renderStepperField({
              id: "body-fat",
              name: "bodyFat",
              label: "体脂肪率",
              placeholder: "20.0",
              step: "0.1",
              min: "0",
              inputmode: "decimal",
              buttonStep: "0.5",
              hint: "0.5%ずつ",
              optional: true,
              emptyActionLabel: "未計測",
              emptyNote: "今日は測っていなければ 0 ではなく空欄のままで保存してください。",
            })}
          </div>
          ${renderPhotoAssistCard("weights", photoAssist)}
          <div class="button-row">
            <button class="button button-primary" type="submit">保存する</button>
            <button class="button button-secondary" type="button" data-action="clear-weight-form">入力クリア</button>
          </div>
          ${renderSaveFeedback(feedback)}
        </form>
      </article>

      <article class="card section-stack">
        <div>
          <h3 class="section-title">保存済みデータ</h3>
          <p>新しい順に10件表示します。誤入力はここから削除できます。</p>
        </div>
        ${latest.length === 0 ? '<div class="empty-state">まだ保存された体重記録はありません。</div>' : `
          <ul class="list">
            ${latest
              .map(
                (entry) => `
                  <li class="list-item list-item-actions">
                    <div>
                      <p class="list-title">${formatDate(entry.date)}</p>
                      <p class="list-meta">体脂肪率 ${formatBodyFat(entry.bodyFat)}</p>
                    </div>
                    <div class="list-actions">
                      <span class="list-value">${Number(entry.weight).toFixed(1)} kg</span>
                      <button
                        class="list-delete-button"
                        type="button"
                        data-action="delete-weight"
                        data-date="${escapeHtml(entry.date)}"
                      >
                        削除
                      </button>
                    </div>
                  </li>
                `,
              )
              .join("")}
          </ul>
        `}
      </article>
    </section>
  `;
}
