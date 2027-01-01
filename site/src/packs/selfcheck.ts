/**
 * Self-check pack (:::autoeval): one try per question, immediate feedback, explanation revealed, score at the end.
 * Nothing is sent anywhere; it is practice, not grading.
 */
export function init(root: ParentNode = document) {
  root.querySelectorAll<HTMLElement>(".block--autoeval").forEach((block) => {
    if (block.classList.contains("selfcheck--ready")) return;
    block.classList.add("selfcheck--ready");
    const questions = [...block.querySelectorAll<HTMLElement>(".selfcheck__question")];
    const score = document.createElement("p");
    score.className = "selfcheck__score";
    score.hidden = true;
    score.setAttribute("aria-live", "polite");
    block.append(score);
    let answered = 0;
    let right = 0;

    for (const q of questions) {
      const options = [...q.querySelectorAll<HTMLElement>(".selfcheck__option")];
      const list = q.querySelector(".selfcheck__options");
      list?.setAttribute("role", "radiogroup");
      list?.setAttribute("aria-label", q.querySelector("p")?.textContent?.trim() ?? "Question");
      options.forEach((opt, i) => {
        opt.setAttribute("role", "radio");
        opt.setAttribute("aria-checked", "false");
        opt.tabIndex = i === 0 ? 0 : -1;
        const choose = () => {
          if (q.dataset.answered) return;
          q.dataset.answered = "1";
          const ok = opt.dataset.correct === "1";
          opt.dataset.picked = "1";
          opt.setAttribute("aria-checked", "true");
          opt.dataset.result = ok ? "right" : "wrong";
          options.forEach((o) => {
            o.setAttribute("aria-disabled", "true");
            if (o.dataset.correct === "1") o.dataset.result = "right";
          });
          const why = q.querySelector<HTMLElement>(".selfcheck__why");
          if (why) why.hidden = false;
          answered += 1;
          if (ok) right += 1;
          if (answered === questions.length) {
            score.hidden = false;
            score.textContent = `${right} / ${questions.length} bonne${right > 1 ? "s" : ""} réponse${right > 1 ? "s" : ""}. ${right === questions.length ? "Vous pouvez marquer ce sujet comme terminé." : "Relisez les explications avant de continuer."}`;
          }
        };
        opt.addEventListener("click", choose);
        opt.addEventListener("keydown", (ev) => {
          if (ev.key === "Enter" || ev.key === " ") {
            ev.preventDefault();
            choose();
          } else if (ev.key === "ArrowDown" || ev.key === "ArrowUp") {
            ev.preventDefault();
            const next = options[(i + (ev.key === "ArrowDown" ? 1 : options.length - 1)) % options.length];
            next.focus();
          }
        });
      });
    }
  });
}
