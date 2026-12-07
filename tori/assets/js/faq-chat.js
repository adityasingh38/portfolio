const faqMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

document.querySelectorAll('.faq-message').forEach((message) => {
  const question = message.querySelector('summary');
  const bubbles = message.querySelector('.faq-reply-bubbles');
  const answer = message.querySelector('.faq-answer-text');

  question.addEventListener('click', (event) => {
    event.preventDefault();
    if (message.open) return;

    answer.remove();
    message.classList.add('is-replying');
    message.open = true;

    window.setTimeout(() => {
      message.classList.remove('is-replying');
      bubbles.append(answer);
    }, faqMotion.matches ? 0 : 600);
  });
});
