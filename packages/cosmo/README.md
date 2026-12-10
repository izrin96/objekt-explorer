# cosmo

This package is a copy from [teamreflex/cosmo-web/packages/cosmo](https://github.com/teamreflex/cosmo-web/tree/main/packages/cosmo).

## QR sign-in and sessions

`src/server/` also holds the QR sign-in and session calls. Every one throws `CosmoSessionError` (`kind` and `status` only): it carries no URL, body or header, since ofetch's own message holds `?ticket=…`.

- Cosmo refuses a reCAPTCHA token minted on any origin but `https://shop.cosmo.fans`, so `mintRecaptchaToken` mints it there in the `browser` service over CDP.
- A 401 or 403 is `dead` only with Cosmo's JSON error body; any other 403 is `unavailable`, since Cosmo's firewall blocks some server IPs with an HTML page.
