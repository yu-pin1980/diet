import { renderStepperField } from "../form-controls.js";
import { renderSaveFeedback } from "../view-feedback.js";
import { escapeHtml } from "../utils.js";

function inputValue(value) {
  return escapeHtml(value ?? "");
}

export function getSettingsView(settings, feedback) {
  return `
    <section class="screen">
      <article class="card section-stack">
        <div>
          <h2>設定</h2>
          <p>ホームで使う基本情報と目標を保存します。</p>
        </div>
        <form id="settings-form" class="form-grid">
          <div class="field">
            <label for="settings-name">名前</label>
            <input id="settings-name" name="name" type="text" placeholder="ゆういち" value="${inputValue(settings.name)}" />
          </div>
          <div class="field-row">
            ${renderStepperField({
              id: "settings-height",
              name: "heightCm",
              label: "身長(cm)",
              value: settings.heightCm,
              placeholder: "170",
              step: "1",
              min: "0",
              inputmode: "numeric",
              buttonStep: "1",
            })}
            ${renderStepperField({
              id: "settings-protein",
              name: "proteinTarget",
              label: "タンパク質目標(g)",
              value: settings.proteinTarget,
              placeholder: "120",
              step: "1",
              min: "0",
              inputmode: "numeric",
              buttonStep: "10",
              hint: "10gずつ",
            })}
          </div>
          <div class="field-row">
            ${renderStepperField({
              id: "settings-start-weight",
              name: "startWeight",
              label: "開始体重(kg)",
              value: settings.startWeight,
              placeholder: "72.0",
              step: "0.1",
              min: "0",
              inputmode: "decimal",
              buttonStep: "0.5",
              hint: "0.5kgずつ",
            })}
            ${renderStepperField({
              id: "settings-target-weight",
              name: "targetWeight",
              label: "目標体重(kg)",
              value: settings.targetWeight,
              placeholder: "64.0",
              step: "0.1",
              min: "0",
              inputmode: "decimal",
              buttonStep: "0.5",
              hint: "0.5kgずつ",
            })}
          </div>
          <div class="field">
            <label for="settings-target-date">目標期限</label>
            <input id="settings-target-date" name="targetDate" type="date" value="${inputValue(settings.targetDate)}" />
          </div>
          <div class="button-row">
            <button class="button button-primary" type="submit">設定を保存</button>
            <button class="button button-ghost" type="button" data-action="export-data">全データをエクスポート</button>
          </div>
          ${renderSaveFeedback(feedback)}
          <p class="form-hint">エクスポートには settings / weights / meals / exercises を JSON 形式で含めます。</p>
        </form>
      </article>

      <article class="card section-stack">
        <h3 class="section-title">保存内容</h3>
        <span class="inline-badge">LocalStorage に保存</span>
        <p>iPhone 内だけで使える設計です。外部DBや同期は使いません。</p>
      </article>
    </section>
  `;
}
