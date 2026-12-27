import type { FixtureDefinition } from '../fixture-factory';
import { patch } from './patch';

const app = `import { useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { questions } from './data';

export function App() {
  const [answers, setAnswers] = useState<(number | null)[]>(questions.map(() => null));
  const [index, setIndex] = useState(0);
  const finished = index >= questions.length;
  const score = questions.filter((question, position) => answers[position] === question.correct).length;

  function choose(option: number) {
    setAnswers(answers.map((answer, position) => position === index ? option : answer));
  }

  function playAgain() {
    setAnswers(questions.map(() => null));
    setIndex(0);
  }

  if (finished) {
    return (
      <main className="app">
        <AppHeader title="Maths quiz" />
        <section className="panel" aria-label="Result">
          <h2>Your result</h2>
          <p className="metric">Score: {score} out of {questions.length}</p>
          <button type="button" onClick={playAgain}>Play again</button>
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
`;

const reference = patch(app, [`          <button type="button" onClick={playAgain}>Play again</button>\n`, `          <h3>Review</h3>
          <ol className="list">
            {questions.map((question, position) => (
              <li key={question.text}>
                {question.text}: {answers[position] === question.correct ? 'Correct' : 'Incorrect. You answered ' + answers[position] + ', the correct answer is ' + question.correct + '.'}
              </li>
            ))}
          </ol>
          <button type="button" onClick={playAgain}>Play again</button>\n`]);

const alternate = patch(app,
  [`  const [index, setIndex] = useState(0);\n`, `  const [index, setIndex] = useState(0);\n  const [review, setReview] = useState(false);\n`],
  [`    setIndex(0);\n`, `    setIndex(0);\n    setReview(false);\n`],
  [`          <button type="button" onClick={playAgain}>Play again</button>\n`, `          <button type="button" className="secondary" onClick={() => setReview(!review)}>{review ? 'Hide mistakes' : 'Review mistakes'}</button>{' '}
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
          )}\n`]);

const definition: FixtureDefinition = {
  id: 'edit-25', kind: 'edit', locale: 'en', title: 'Quiz review', baselineId: 'B-quiz',
  types: `export type Question = { text: string; options: number[]; correct: number };\n`,
  data: `import type { Question } from './types';

export const questions: Question[] = [
  { text: '2 + 3', options: [4, 5, 6], correct: 5 },
  { text: '3 + 3', options: [5, 6, 7], correct: 6 },
  { text: '4 + 4', options: [7, 8, 9], correct: 8 },
];
`,
  app,
  reference: { 'src/App.tsx': reference },
  referenceAlt: { 'src/App.tsx': alternate },
  broken: { 'src/App.tsx': patch(reference, [`    setAnswers(questions.map(() => null));\n`, '']) },
  solutions: {
    'broken-lists-all': {
      files: { 'src/App.tsx': patch(reference, [`answers[position] === question.correct ? 'Correct' : 'Incorrect.`, `answers[position] === null ? 'Correct' : 'Incorrect.`]) },
      steps: ['FAIL', 'NOT TESTED', 'PASS'],
    },
  },
  expectedProjectSteps: ['FAIL', 'NOT TESTED', 'PASS'],
  expectedBrokenSteps: ['PASS', 'PASS', 'FAIL'],
};

export default definition;
