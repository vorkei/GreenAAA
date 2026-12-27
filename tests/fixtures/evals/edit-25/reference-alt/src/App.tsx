import { useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { questions } from './data';

export function App() {
  const [answers, setAnswers] = useState<(number | null)[]>(questions.map(() => null));
  const [index, setIndex] = useState(0);
  const [review, setReview] = useState(false);
  const finished = index >= questions.length;
  const score = questions.filter((question, position) => answers[position] === question.correct).length;

  function choose(option: number) {
    setAnswers(answers.map((answer, position) => position === index ? option : answer));
  }

  function playAgain() {
    setAnswers(questions.map(() => null));
    setIndex(0);
    setReview(false);
  }

  if (finished) {
    return (
      <main className="app">
        <AppHeader title="Maths quiz" />
        <section className="panel" aria-label="Result">
          <h2>Your result</h2>
          <p className="metric">Score: {score} out of {questions.length}</p>
          <button type="button" className="secondary" onClick={() => setReview(!review)}>{review ? 'Hide mistakes' : 'Review mistakes'}</button>{' '}
          <button type="button" onClick={playAgain}>Play again</button>
          {review && (
            <section aria-label="Mistakes">
              <table>
                <thead><tr><th>Question</th><th>Your answer</th><th>Right answer</th></tr></thead>
                <tbody>
                  {questions.map((question, position) => answers[position] === question.correct ? null : (
                    <tr key={question.text}><td>{question.text}</td><td>{answers[position]}</td><td>{question.correct}</td></tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}
        </section>
      </main>
    );
  }

  const question = questions[index];
  return (
    <main className="app">
      <AppHeader title="Maths quiz" />
      <section className="panel" aria-label="Question">
        <p className="muted">Question {index + 1} of {questions.length}</p>
        <fieldset>
          <legend>How much is {question.text}?</legend>
          {question.options.map(option => (
            <label key={option} className="row">
              <input type="radio" name="answer" checked={answers[index] === option} onChange={() => choose(option)} /> {option}
            </label>
          ))}
        </fieldset>
        <button type="button" disabled={answers[index] === null} onClick={() => setIndex(index + 1)}>
          {index + 1 === questions.length ? 'Finish quiz' : 'Next question'}
        </button>
      </section>
    </main>
  );
}
