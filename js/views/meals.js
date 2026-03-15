import { renderStepperField } from "../form-controls.js";
import { renderPhotoAssistCard } from "../photo-intake.js";
import { renderSaveFeedback } from "../view-feedback.js";
import {
  calculateMealTotals,
  escapeHtml,
  formatDate,
  formatFullDate,
  formatGrams,
  formatKcal,
  getTodayString,
  mealTypeLabels,
  sortMealsByDate,
  toNumber,
} from "../utils.js";

export function getMealsView(meals, photoAssist, feedback) {
  const today = getTodayString();
  const totals = calculateMealTotals(meals, today);
  const recentMeals = sortMealsByDate(meals, "desc").slice(0, 10);

  return `
    <section class="screen">
      <article class="card section-stack">
        <div>
          <h2>食事記録</h2>
          <p>${formatFullDate(today)} の食事を記録します。</p>
        </div>
        <form id="meal-form" class="form-grid">
          <div class="field-row">
            <div class="field">
              <label for="meal-date">日付</label>
              <input id="meal-date" name="date" type="date" value="${escapeHtml(today)}" required />
            </div>
            <div class="field">
              <label for="meal-type">食事区分</label>
              <select id="meal-type" name="mealType" required>
                <option value="breakfast">朝</option>
                <option value="lunch">昼</option>
                <option value="dinner">夜</option>
                <option value="snack">間食</option>
              </select>
            </div>
          </div>
          <div class="field">
            <label for="meal-memo">メモ</label>
            <textarea id="meal-memo" name="memo" placeholder="例: 鶏むね肉サラダ、白米150g"></textarea>
          </div>
          <div class="field-row">
            ${renderStepperField({
              id: "meal-calories",
              name: "calories",
              label: "カロリー",
              placeholder: "550",
              step: "1",
              min: "0",
              inputmode: "numeric",
              buttonStep: "50",
              hint: "50kcalずつ",
              optional: true,
              emptyActionLabel: "不明",
              emptyNote: "分からない日は 0 ではなく空欄で保存してください。",
            })}
            ${renderStepperField({
              id: "meal-p",
              name: "p",
              label: "P",
              placeholder: "35",
              step: "1",
              min: "0",
              inputmode: "numeric",
              buttonStep: "5",
              hint: "5gずつ",
              optional: true,
              emptyActionLabel: "不明",
              emptyNote: "未計算なら空欄でOKです。",
            })}
          </div>
          <div class="field-row">
            ${renderStepperField({
              id: "meal-f",
              name: "f",
              label: "F",
              placeholder: "14",
              step: "1",
              min: "0",
              inputmode: "numeric",
              buttonStep: "5",
              hint: "5gずつ",
              optional: true,
              emptyActionLabel: "不明",
              emptyNote: "未計算なら空欄でOKです。",
            })}
            ${renderStepperField({
              id: "meal-c",
              name: "c",
              label: "C",
              placeholder: "62",
              step: "1",
              min: "0",
              inputmode: "numeric",
              buttonStep: "5",
              hint: "5gずつ",
              optional: true,
              emptyActionLabel: "不明",
              emptyNote: "未計算なら空欄でOKです。",
            })}
          </div>
          ${renderPhotoAssistCard("meals", photoAssist)}
          <div class="button-row">
            <button class="button button-primary" type="submit">保存</button>
            <button class="button button-secondary" type="button" data-action="clear-meal-form">入力クリア</button>
          </div>
          ${renderSaveFeedback(feedback)}
        </form>
      </article>

      <article class="card section-stack">
        <div>
          <h3 class="section-title">当日の合計</h3>
          <p>${formatDate(today)} の合計カロリーとPFCです。</p>
        </div>
        <div class="metrics-grid metrics-grid-single">
          <div class="metric metric-wide">
            <span class="metric-label">合計カロリー</span>
            <span class="metric-value">${formatKcal(totals.calories)}</span>
          </div>
          <div class="metric">
            <span class="metric-label">P</span>
            <span class="metric-value">${formatGrams(totals.p)}</span>
          </div>
          <div class="metric">
            <span class="metric-label">F</span>
            <span class="metric-value">${formatGrams(totals.f)}</span>
          </div>
          <div class="metric metric-wide">
            <span class="metric-label">C</span>
            <span class="metric-value">${formatGrams(totals.c)}</span>
          </div>
        </div>
      </article>

      <article class="card section-stack">
        <div>
          <h3 class="section-title">最近の食事一覧</h3>
          <p>新しい順に10件表示します。誤入力はここから削除できます。</p>
        </div>
        ${recentMeals.length === 0 ? '<div class="empty-state">まだ食事記録はありません。</div>' : `
          <ul class="list">
            ${recentMeals
              .map(
                (meal) => `
                  <li class="list-item list-item-stack list-item-actions">
                    <div>
                      <p class="list-title">${formatDate(meal.date)} / ${mealTypeLabels[meal.mealType] || meal.mealType}</p>
                      <p class="list-meta">${escapeHtml(meal.memo || "メモなし")}</p>
                      <p class="list-meta">P ${formatGrams(toNumber(meal.p))} / F ${formatGrams(toNumber(meal.f))} / C ${formatGrams(toNumber(meal.c))}</p>
                    </div>
                    <div class="list-actions">
                      <span class="list-value">${formatKcal(toNumber(meal.calories))}</span>
                      <button
                        class="list-delete-button"
                        type="button"
                        data-action="delete-meal"
                        data-date="${escapeHtml(meal.date)}"
                        data-meal-type="${escapeHtml(meal.mealType)}"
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
