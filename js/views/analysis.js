import { buildAnalysisReport } from "../analysis-engine.js";
import { escapeHtml } from "../utils.js";

function getBadgeLabel(status) {
  if (status === "good") {
    return "良好";
  }

  if (status === "warn") {
    return "要確認";
  }

  return "参考";
}

function getBadgeClass(status) {
  if (status === "good") {
    return "status-badge status-good";
  }

  if (status === "warn") {
    return "status-badge status-warn";
  }

  return "status-badge status-neutral";
}

function renderSection(title, section) {
  return `
    <article class="card section-stack">
      <div class="analysis-card-header">
        <h3 class="section-title">${title}</h3>
        <span class="${getBadgeClass(section.status)}">${getBadgeLabel(section.status)}</span>
      </div>
      <p class="analysis-text">${escapeHtml(section.body)}</p>
      ${section.details ? `<p class="analysis-subtext">${escapeHtml(section.details)}</p>` : ""}
    </article>
  `;
}

export function getAnalysisView(settings, weights, meals, exercises) {
  const report = buildAnalysisReport(settings, weights, meals, exercises);

  return `
    <section class="screen">
      <article class="card section-stack">
        <div class="analysis-card-header">
          <div>
            <h2>分析</h2>
            <p>記録済みデータをもとに、客観的に今の状況を整理します。</p>
          </div>
          <button class="button button-primary analysis-refresh-button" type="button" data-action="refresh-analysis">分析を更新</button>
        </div>
      </article>

      <article class="card section-stack">
        <h3 class="section-title">今日の評価</h3>
        <p class="analysis-text">${escapeHtml(report.today)}</p>
      </article>

      <article class="card section-stack">
        <h3 class="section-title">今週の評価</h3>
        <p class="analysis-text">${escapeHtml(report.week)}</p>
      </article>

      ${renderSection("停滞判定", report.stagnation)}
      ${renderSection("食事評価", report.food)}
      ${renderSection("運動評価", report.exercise)}
      ${renderSection("体の変化", report.body)}

      <article class="card section-stack">
        <h3 class="section-title">次にやるべきこと</h3>
        <ul class="action-list">
          ${report.actions.map((action) => `<li class="action-item">${escapeHtml(action)}</li>`).join("")}
        </ul>
      </article>
    </section>
  `;
}
