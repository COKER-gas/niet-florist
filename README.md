# Niet Florist — Appwrite integration starter

This version connects the React website to Appwrite TablesDB and Auth.

## Appwrite configuration
- Endpoint: https://sgp.cloud.appwrite.io/v1
- Project ID: 6b23dcd400046334a356
- Database ID: niet_florist_db
- Product table ID: produk
- Admin user ID: 6b23f1ce0006aa8e028a

No API secret is used in the browser. The public endpoint and project ID are client configuration.

## Deploy
Build with `npm install` and `npm run build`, output directory `dist`.

## Notes
The CMS currently implements admin login and a read-only product-row check. It intentionally does not create/update/delete rows or upload files until table and bucket permissions have been verified.
