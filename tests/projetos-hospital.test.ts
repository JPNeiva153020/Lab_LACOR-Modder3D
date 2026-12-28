import { testLevel } from './helpers/projetosCasa.js';

for (const level of ['inicial', 'medio', 'dificil'] as const) testLevel(level, 0, 1, 'hospital');
