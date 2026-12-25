import { it } from 'vitest';
import { rescueLap } from './helpers/resgate.js';

it('o modelo de resgate passa por falhas, cruzamento e obstáculo com 4% de ruído', () => rescueLap(4), 60_000);
