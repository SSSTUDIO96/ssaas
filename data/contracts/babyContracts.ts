import { Contract } from '../../types';
import { generateContracts } from './contractGenerationUtils';

export const babyContracts: Contract[] = generateContracts('Baby', 5);
