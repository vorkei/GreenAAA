import { useState } from 'react';
import { initialCount } from '../src/data.ts';

export function useCounter(): [number, () => void, () => void] {
  const [value, setValue] = useState(initialCount);
  return [value, () => setValue(value + 1), () => setValue(value - 1)];
}
