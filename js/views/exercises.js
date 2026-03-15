import { renderStepperField } from "../form-controls.js";
import { renderPhotoAssistCard } from "../photo-intake.js";
import { renderSaveFeedback } from "../view-feedback.js";
import {
  calculateWeeklyExerciseSummary,
  escapeHtml,
  exerciseTypeLabels,
  formatDate,
  formatFullDate,
  formatKm,
  getExerciseTrendData,
  getTodayString,
  sortExercisesByDate,
  toNumber,
} from "../utils.js";

function formatHeartRate(value) {
  const parsed = toNumber(value);
  return parsed === null ? "-" : `${parsed.toFixed(0)} bpm`;
}

function formatVo2(value) {
  const parsed = toNumber(value);
  return parsed === null ? "-" : parsed.toFixed(1);
}

export function getExercisesView(exercises, photoAssist, feedback) {
  const today = getTodayString();
  const weekly = calculateWeeklyExerciseSummary(exercises, today);
  const recentExercises = sortExercisesByDate(exercises, "desc").slice(0, 7);
  const vo2Series = getExerciseTrendData(exercises, "vo2max");
  const restingHrSeries = getExerciseTrendData(exercises, "restingHr");

  return `
    <section class="screen">
      <article class="card section-stack">
        <div>
          <h2>運動記録</h2>
          <p>${formatFullDate(today)} 基準で運動ログを管理します。</p>
        </div>
        <form id="exercise-form" class="form-grid">
          <div class="field-row">
            <div class="field">
              <label for="exercise-date">日付</label>
              <input id="exercise-date" name="date" type="date" value="${escapeHtml(today)}" required />
            </div>
            <div class="field">
              <label for="exercise-type">種目</label>
              <select id="exercise-type" name="type" required>
                <option value="running">ランニング</option>
                <option value="walking">ウォーキング</option>
                <option value="other">その他</option>
              </select>
            </div>
          </div>
          <div class="field-row">
            ${renderStepperField({
              id: "exercise-distance",
              name: "distanceKm",
              label: "距離(km)",
              placeholder: "5.2",
              step: "0.1",
              min: "0",
              inputmode: "decimal",
              buttonStep: "0.5",
              hint: "0.5kmずつ",
              optional: true,
              emptyActionLabel: "未入力",
              emptyNote: "距離を測っていない日は空欄で保存してください。",
            })}
            ${renderStepperField({
              id: "exercise-duration",
              name: "durationMin",
              label: "時間(分)",
              placeholder: "32",
              step: "1",
              min: "0",
              inputmode: "numeric",
              buttonStep: "5",
              hint: "5分ずつ",
              optional: true,
              emptyActionLabel: "未入力",
              emptyNote: "時間が分からない日は空欄でOKです。",
            })}
          </div>
          <div class="field-row">
            <div class="field">
              <label for="exercise-pace">ペース</label>
              <input id="exercise-pace" name="pace" type="text" placeholder="6:10 /km" />
            </div>
            ${renderStepperField({
              id: "exercise-vo2max",
              name: "vo2max",
              label: "VO2max",
              placeholder: "42.5",
              step: "0.1",
              min: "0",
              inputmode: "decimal",
              buttonStep: "0.5",
              hint: "0.5ずつ",
              optional: true,
              emptyActionLabel: "未計測",
              emptyNote: "測っていない日は 0 ではなく空欄で保存してください。",
            })}
          </div>
          <div class="field-row">
            ${renderStepperField({
              id: "exercise-resting-hr",
              name: "restingHr",
              label: "安静時心拍",
              placeholder: "58",
              step: "1",
              min: "0",
              inputmode: "numeric",
              buttonStep: "1",
              optional: true,
              emptyActionLabel: "未計測",
              emptyNote: "測っていない日は 0 ではなく空欄で保存してください。",
            })}
            <div class="field">
              <label for="exercise-memo">メモ</label>
              <input id="exercise-memo" name="memo" type="text" placeholder="朝ラン、坂道あり" />
            </div>
          </div>
          ${renderPhotoAssistCard("exercises", photoAssist)}
          <button class="button button-primary button-full" type="submit">保存</button>
          ${renderSaveFeedback(feedback)}
        </form>
      </article>

      <article class="card section-stack">
        <div>
          <h3 class="section-title">週間サマリー</h3>
          <p>今日を含む直近7日で集計しています。</p>
        </div>
        <div class="metrics-grid">
          <div class="metric">
            <span class="metric-label">週間合計距離</span>
            <span class="metric-value">${formatKm(weekly.totalDistance)}</span>
          </div>
          <div class="metric">
            <span class="metric-label">週間運動回数</span>
            <span class="metric-value">${weekly.workoutCount} 回</span>
          </div>
        </div>
      </article>

      <article class="card section-stack">
        <div>
          <h3 class="section-title">VO2max推移</h3>
          <p>数値を入れた日のみグラフに反映します。</p>
        </div>
        <div class="chart-wrap chart-wrap-small">
          ${vo2Series.length === 0 ? '<div class="chart-empty">VO2max を記録すると推移グラフが表示されます。</div>' : '<canvas id="vo2maxChart" aria-label="VO2max推移グラフ"></canvas>'}
        </div>
      </article>

      <article class="card section-stack">
        <div>
          <h3 class="section-title">安静時心拍推移</h3>
          <p>安静時心拍の変化を追えます。</p>
        </div>
        <div class="chart-wrap chart-wrap-small">
          ${restingHrSeries.length === 0 ? '<div class="chart-empty">安静時心拍を記録すると推移グラフが表示されます。</div>' : '<canvas id="restingHrChart" aria-label="安静時心拍推移グラフ"></canvas>'}
        </div>
      </article>

      <article class="card section-stack">
        <div>
          <h3 class="section-title">最近の運動</h3>
          <p>新しい順に7件表示します。誤入力はここから削除できます。</p>
        </div>
        ${recentExercises.length === 0 ? '<div class="empty-state">まだ運動記録はありません。</div>' : `
          <ul class="list">
            ${recentExercises
              .map(
                (exercise) => `
                  <li class="list-item list-item-stack list-item-actions">
                    <div>
                      <p class="list-title">${formatDate(exercise.date)} / ${exerciseTypeLabels[exercise.type] || exercise.type}</p>
                      <p class="list-meta">距離 ${formatKm(toNumber(exercise.distanceKm))} / 時間 ${toNumber(exercise.durationMin) === null ? "-" : `${toNumber(exercise.durationMin).toFixed(0)} 分`} / ペース ${escapeHtml(exercise.pace || "-")}</p>
                      <p class="list-meta">VO2max ${formatVo2(exercise.vo2max)} / 安静時心拍 ${formatHeartRate(exercise.restingHr)}</p>
                    </div>
                    <div class="list-actions">
                      <span class="list-value">${escapeHtml(exercise.memo || "")}</span>
                      <button
                        class="list-delete-button"
                        type="button"
                        data-action="delete-exercise"
                        data-created-at="${escapeHtml(exercise.createdAt || "")}"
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
