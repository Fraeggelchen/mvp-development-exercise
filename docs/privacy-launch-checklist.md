# Privacy checks before public launch

The operator confirmed Tavon GmbH runs the app using its own Cloudflare account. This document is internal operational guidance, not part of the public legal page and not legal advice.

## Still verify in the actual account

1. Confirm the contracting Cloudflare entity, applicable customer DPA/AVV, subprocessors, and the legal safeguards applying to transfers. The public notice links to Cloudflare's own descriptions; it does not claim an AVV was inspected or signed, EU-only hosting, or a specific account configuration.
2. Review which Workers request/error/security logs and analytics are enabled and their retention. The application does not create access logs or log raw IP addresses, but infrastructure services may process/store them. Tighten retention where possible and make the public notice more specific once the actual configuration is known. Check for any Cloudflare-added cookies/scripts (for example security challenges, Web Analytics, or Zaraz); these are not added by our code and would need to be assessed separately if enabled.
3. Check recovery/backup retention and the deletion/restore procedure. Votes are automatically removed from the active database after 365 days from their last edit. A restored backup must not resurrect expired data (API reads and writes prune expired votes). A privacy-request deletion must also be respected after a restore. Do not imply immediate erasure from every recovery copy.
4. Confirm that the live deployment actually uses this hosting arrangement. The local Applet build configuration is not evidence that a public deployment runs under Tavon's Cloudflare contract. MarketBites is published through Applet in workspace `demo` at https://market-stands.applet.works. This is a separate deployment from the reference Bonn Glühwein app. Live smoke checks observed no voting cookie during browsing. This does not independently verify ownership of the underlying Cloudflare account, contractual arrangements, or all infrastructure log/backup settings.
5. Review the stated legitimate interests and TDDDG necessity assessment with the actual operator. No analytics/advertising consent UI is implemented. This is justified only while optional tracking remains absent and device storage is limited to the user-requested features described below.
6. Confirm image/description reuse rights separately. Importing publicly available photographs does not grant republication rights.

## Implemented data flow

| Processing | Purpose / proposed basis | Application retention |
| --- | --- | --- |
| Delivery/security via Cloudflare | Secure operation, Art. 6(1)(f) GDPR | Account/service-specific; verify logs and recovery settings |
| Random voting cookie `bg_visitor` | Recognise/edit requested votes, §25(2)(2) TDDDG; server processing Art. 6(1)(f) GDPR | Issued only on a successful first vote; one year, HttpOnly, SameSite=Lax, Secure on HTTPS |
| Stand ID, scores, SHA-256 browser reference, last edit time | Public averages and editable votes; Art. 6(1)(f) GDPR | Active records expire 365 days after last edit; no public per-browser history |
| HMAC-derived daily network key and request counters | Spam prevention, Art. 6(1)(f) GDPR | Browser counter valid 1 minute, network counter 10 minutes; writes and alarms clean expired rows |
| `bg:favorites` Local Storage | Explicitly requested device-only favorites; §25(2)(2) TDDDG | Until removed or browser data cleared; never transmitted to server |
| Privacy/support emails | Answer requests and fulfil legal duties, Art. 6(1)(c)/(f) GDPR | According to case resolution, evidence needs and applicable legal duties |

No account, names, email addresses, location, advertising, or analytics are requested by the voting application. Error logging is limited to error messages; never add request/cookie/IP logging casually. All photos and the font load from the same origin. External links are not fetched before a user follows them.

## Handling a rights request

Privacy contact: info@tavon.ai. Respond within the applicable GDPR time limits. Establish a secure, proportionate association with the requesting browser where needed; do not ask users to email HttpOnly cookie secrets. There is no public self-service deletion endpoint yet, so browser-specific access/deletion requests require an operator-assisted verification and database procedure. Do not disclose vote records to an email address merely because it asks for them. If no browser association can be established, consider Article 11 GDPR rather than collecting unnecessary identity data. Clearing the cookie alone does not delete votes.

## Public sources checked while drafting

- https://www.cloudflare.com/privacypolicy/
- https://www.cloudflare.com/cloudflare-customer-dpa/
- https://www.ldi.nrw.de/

Published provider statements are not a substitute for reviewing Tavon's actual contract, enabled services and settings.
