import { it } from 'vitest';
import { rescueLap } from './helpers/resgate.js';

it('o modelo de resgate passa por falhas, cruzamento e obstáculo com 25% de ruído', () => rescueLap(25), 60_000);
