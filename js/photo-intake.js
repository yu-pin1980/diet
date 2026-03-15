import {
  escapeHtml,
  exerciseTypeLabels,
  formatDate,
  formatGrams,
  formatKcal,
  formatKg,
  formatKm,
  mealTypeLabels,
  toNumber,
} from "./utils.js";

export const photoTargetConfig = {
  weights: {
    title: "体重を写真から読み取る",
    summary: "体重計の画面写真を選ぶと、仮の解析結果をフォームへ反映できます。",
    inputId: "photo-input-weights",
    formId: "weight-form",
    fields: [
      { key: "date", label: "日付", format: (value) => (value ? formatDate(value) : "-") },
      { key: "weight", label: "体重", format: (value) => formatKg(toNumber(value)) },
      { key: "bodyFat", label: "体脂肪率", format: (value) => (toNumber(value) === null ? "-" : `${toNumber(value).toFixed(1)}%`) },
    ],
  },
  meals: {
    title: "食事を写真から読み取る",
    summary: "食事写真から、将来はAI解析を追加できる構造です。現在は仮の解析結果を表示します。",
    inputId: "photo-input-meals",
    formId: "meal-form",
    fields: [
      { key: "date", label: "日付", format: (value) => (value ? formatDate(value) : "-") },
      { key: "mealType", label: "食事区分", format: (value) => mealTypeLabels[value] || value || "-" },
      { key: "memo", label: "メモ", format: (value) => escapeHtml(value || "-") },
      { key: "calories", label: "カロリー", format: (value) => formatKcal(toNumber(value)) },
      { key: "p", label: "P", format: (value) => formatGrams(toNumber(value)) },
      { key: "f", label: "F", format: (value) => formatGrams(toNumber(value)) },
      { key: "c", label: "C", format: (value) => formatGrams(toNumber(value)) },
    ],
  },
  exercises: {
    title: "運動を写真から読み取る",
    summary: "ランニングアプリやウォーキング記録のスクリーンショットを想定しています。",
    inputId: "photo-input-exercises",
    formId: "exercise-form",
    fields: [
      { key: "date", label: "日付", format: (value) => (value ? formatDate(value) : "-") },
      { key: "type", label: "種目", format: (value) => exerciseTypeLabels[value] || value || "-" },
      { key: "distanceKm", label: "距離", format: (value) => formatKm(toNumber(value)) },
      { key: "durationMin", label: "時間", format: (value) => (toNumber(value) === null ? "-" : `${toNumber(value).toFixed(0)} 分`) },
      { key: "pace", label: "ペース", format: (value) => escapeHtml(value || "-") },
      { key: "vo2max", label: "VO2max", format: (value) => (toNumber(value) === null ? "-" : toNumber(value).toFixed(1)) },
      { key: "restingHr", label: "安静時心拍", format: (value) => (toNumber(value) === null ? "-" : `${toNumber(value).toFixed(0)} bpm`) },
      { key: "memo", label: "メモ", format: (value) => escapeHtml(value || "-") },
    ],
  },
};

export function createPhotoAssistState() {
  return {
    status: "idle",
    previewUrl: "",
    fileName: "",
    result: null,
    applied: false,
  };
}

function renderResultRows(target, result) {
  const config = photoTargetConfig[target];
  if (!config || !result) {
    return '<div class="empty-state photo-empty">まだ解析結果はありません。</div>';
  }

  return `
    <div class="photo-result-list">
      ${config.fields
        .map(
          (field) => `
            <div class="photo-result-item">
              <span class="photo-result-label">${field.label}</span>
              <strong class="photo-result-value">${field.format(result.fields[field.key])}</strong>
            </div>
          `,
        )
        .join("")}
    </div>
  `;
}

function renderStatusText(photoState) {
  if (photoState.status === "loading") {
    return "画像を解析中です。現在は仮の解析結果を生成します。";
  }

  if (photoState.result && photoState.applied) {
    return "解析結果をフォームに反映済みです。保存時は解析結果のみ保存します。";
  }

  if (photoState.result) {
    return "解析結果を確認して、フォームに反映してから保存してください。";
  }

  return "写真は保存せず、解析結果のみをフォームへ反映する設計です。";
}

export function renderPhotoAssistCard(target, photoState) {
  const config = photoTargetConfig[target];

  return `
    <section class="photo-assist card section-stack" data-photo-assist-container="${target}">
      <div>
        <h3 class="section-title">${config.title}</h3>
        <p>${config.summary}</p>
      </div>
      <input id="${config.inputId}" class="photo-file-input" data-photo-input="${target}" type="file" accept="image/*" />
      <div class="button-row button-row-single">
        <button class="button button-ghost" type="button" data-action="open-photo-picker" data-photo-target="${target}">写真から読み取る</button>
      </div>
      <div class="photo-preview-shell">
        ${photoState.previewUrl ? `<img class="photo-preview-image" src="${photoState.previewUrl}" alt="${escapeHtml(photoState.fileName || config.title)}" />` : '<div class="photo-preview-placeholder">写真を選択するとプレビューがここに表示されます。</div>'}
      </div>
      <div class="photo-status-row">
        <span class="inline-badge">${photoState.result ? "仮解析結果" : "未解析"}</span>
        ${photoState.fileName ? `<span class="photo-file-name">${escapeHtml(photoState.fileName)}</span>` : ""}
      </div>
      <p class="form-hint">${renderStatusText(photoState)}</p>
      <div class="photo-result-shell">
        <h4 class="section-title">解析結果表示エリア</h4>
        ${renderResultRows(target, photoState.result)}
      </div>
      <div class="button-row ${photoState.result ? "" : "button-row-single"}">
        ${photoState.result ? `<button class="button button-primary" type="button" data-action="apply-photo-result" data-photo-target="${target}">結果確認して反映</button>` : '<button class="button button-secondary" type="button" disabled>結果待ち</button>'}
        <button class="button button-secondary" type="button" data-action="clear-photo-assist" data-photo-target="${target}">写真を外す</button>
      </div>
    </section>
  `;
}
