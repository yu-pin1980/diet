import {
  buildHomeMetrics,
  escapeHtml,
  formatDate,
  formatKg,
  formatPercent,
  sortWeightsByDate,
  toNumber,
} from "../utils.js";

function renderProgressText(achievementRate) {
  if (achievementRate === null) {
    return "設定を入れると達成率を表示できます。";
  }

  return `${achievementRate.toFixed(1)}% 達成`;
}

function renderSevenDayText(sevenDayChange) {
  if (sevenDayChange === null) {
    return "比較データがまだ少ないです";
  }

  const sign = sevenDayChange > 0 ? "+" : "";
  return `${sign}${sevenDayChange.toFixed(1)} kg`;
}

function formatBodyFat(value) {
  const parsed = toNumber(value);
  return parsed === null ? "-" : `${parsed.toFixed(1)}%`;
}

export function getHomeView(settings, weights) {
  const metrics = buildHomeMetrics(settings, weights);
  const recentWeights = sortWeightsByDate(weights, "desc").slice(0, 5);
  const displayName = settings.name ? `${escapeHtml(settings.name)}さん` : "あなた";

  return `
    <section class="screen">
      <article class="card hero-card">
        <p class="eyebrow">Weight Snapshot</p>
        <h2>${displayName}の現在体重</h2>
        <p class="hero-value">${formatKg(metrics.currentWeight)}</p>
        <p class="hero-meta">最終記録: ${metrics.currentEntry ? formatDate(metrics.currentEntry.date) : "まだ未記録"}</p>
        <div class="progress-bar" aria-hidden="true">
          <span style="width: ${metrics.achievementRate === null ? 0 : metrics.achievementRate.toFixed(1)}%"></span>
        </div>
        <p class="hero-meta">${renderProgressText(metrics.achievementRate)}</p>
      </article>

      <article class="card section-stack">
        <h3 class="section-title">進捗サマリー</h3>
        <div class="metrics-grid">
          <div class="metric">
            <span class="metric-label">開始体重</span>
            <span class="metric-value">${formatKg(metrics.startWeight)}</span>
          </div>
          <div class="metric">
            <span class="metric-label">目標体重</span>
            <span class="metric-value">${formatKg(metrics.targetWeight)}</span>
          </div>
          <div class="metric">
            <span class="metric-label">残りkg</span>
            <span class="metric-value">${formatKg(metrics.remainingKg)}</span>
            <span class="metric-subtext">現在体重 - 目標体重</span>
          </div>
          <div class="metric">
            <span class="metric-label">直近7日変化</span>
            <span class="metric-value">${renderSevenDayText(metrics.sevenDayChange)}</span>
          </div>
          <div class="metric">
            <span class="metric-label">達成率</span>
            <span class="metric-value">${formatPercent(metrics.achievementRate)}</span>
          </div>
          <div class="metric">
            <span class="metric-label">BMI</span>
            <span class="metric-value">${metrics.bmi === null ? "-" : metrics.bmi.toFixed(1)}</span>
            <span class="metric-subtext">体重 / 身長^2</span>
          </div>
        </div>
      </article>

      <article class="card section-stack">
        <div>
          <h3 class="section-title">体重グラフ</h3>
          <p>Chart.js で体重推移を確認できます。</p>
        </div>
        <div class="chart-wrap">
          ${weights.length === 0 ? '<div class="chart-empty">体重を記録するとここに推移グラフが表示されます。</div>' : '<canvas id="weightChart" aria-label="体重推移グラフ"></canvas>'}
        </div>
      </article>

      <article class="card section-stack">
        <div>
          <h3 class="section-title">最近の記録</h3>
          <p>同じ日付で保存すると上書きされます。</p>
        </div>
        ${recentWeights.length === 0 ? '<div class="empty-state">まだ体重記録がありません。体重タブから最初の記録を追加しましょう。</div>' : `
          <ul class="list">
            ${recentWeights
              .map(
                (entry) => `
                  <li class="list-item">
                    <div>
                      <p class="list-title">${formatDate(entry.date)}</p>
                      <p class="list-meta">体脂肪率 ${formatBodyFat(entry.bodyFat)}</p>
                    </div>
                    <span class="list-value">${Number(entry.weight).toFixed(1)} kg</span>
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
