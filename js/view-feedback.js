export function renderSaveFeedback(feedback) {
  if (!feedback) {
    return "";
  }

  return `
    <div class="save-feedback" aria-live="polite">
      <div>
        <p class="save-feedback-title">${feedback.title}</p>
        ${feedback.detail ? `<p class="save-feedback-detail">${feedback.detail}</p>` : ""}
      </div>
      <span class="save-feedback-badge">保存完了</span>
    </div>
  `;
}
