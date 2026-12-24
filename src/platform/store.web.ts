import { pageStore } from './page';
import { phoneStore } from './phone';

/** Two web builds: the private Claude page, and the Home Screen app that keeps everything on the phone. */
export const store = process.env.EXPO_PUBLIC_TARGET === 'phone' ? phoneStore : pageStore;
