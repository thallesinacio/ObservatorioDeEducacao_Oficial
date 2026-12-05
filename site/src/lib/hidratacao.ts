import { useEffect, useState } from 'preact/hooks';

/**
 * Falso na primeira renderização do cliente (a da hidratação) e verdadeiro depois.
 * A hidratação precisa produzir o mesmo HTML do build ("Toda a rede"); só depois a ilha aplica a rede
 * da URL ou dados que chegaram antes — senão o Preact reaproveita nós SVG com cores e posições antigas.
 */
export function useHidratado(): boolean {
  const [ok, setOk] = useState(false);
  useEffect(() => setOk(true), []);
  return ok;
}
