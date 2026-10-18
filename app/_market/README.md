# MARKET (disabled)

The general marketplace pages (Bazar, listing pages, ordering a listing, my
listings, open requests, admin listing moderation). Fermachi is a
tractor-sharing app for now, so they are parked here: a folder starting with
`_` is not routed by Next. The old URLs 308 to tractor pages (`next.config.ts`).
To bring them back: move each folder back under `app/` (same path), drop the
`MARKET (disabled)` redirects, and undo every other `MARKET (disabled)` spot.
