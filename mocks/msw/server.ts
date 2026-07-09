import { setupServer } from 'msw/node';

import { handlers } from './handlers';

/** Node-side MSW server for jest — `server.listen()` in test setup. */
export const server = setupServer(...handlers);
