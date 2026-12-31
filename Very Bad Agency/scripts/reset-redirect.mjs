// Local only. Supabase reset emails return to http://localhost:3000; browsers keep the
// token fragment across this redirect and never send it to this server.
import { createServer } from 'node:http';
const handler = (_request, response) => {
  response.writeHead(302, { Location: 'http://127.0.0.1:5173/admin/index.html', 'Cache-Control': 'no-store' });
  response.end();
};
// Browsers may resolve localhost to either loopback address.
createServer(handler).listen(3000, '127.0.0.1');
createServer(handler).listen(3000, '::1').on('error', () => {});
console.log('Forwarding http://localhost:3000 to the local CMS');
