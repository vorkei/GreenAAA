export const projectFiles: Record<string, string> = {
  'index.html': '<!doctype html>\n<html lang="cs">\n<head><meta charset="UTF-8" /><title>Pokus</title></head>\n<body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body>\n</html>\n',
  'src/main.tsx': "import { createRoot } from 'react-dom/client';\nimport { App } from './App';\n\ncreateRoot(document.getElementById('root')!).render(<App />);\n",
  'src/App.tsx': "import { useState } from 'react';\n\nexport function App() {\n  const [count, setCount] = useState(0);\n  return <main><h1>Pokus</h1><button onClick={() => setCount(count + 1)}>Kliknuto {count}</button></main>;\n}\n",
};
