// The church site and the super admin site are two separate apps:
//   example.org / www.example.org  -> church admins
//   admin.example.org              -> platform super admin
// Locally they run on localhost:3000 and localhost:3001.
const isLocal = (host: string) => /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
const baseDomain = (host: string) => host.replace(/:\d+$/, '').replace(/^(www|admin)\./, '');

export const superAdminSiteUrl = (host: string) =>
  isLocal(host) ? 'http://localhost:3001' : `https://admin.${baseDomain(host)}`;

export const churchSiteUrl = (host: string) =>
  isLocal(host) ? 'http://localhost:3000' : `https://${baseDomain(host)}`;
