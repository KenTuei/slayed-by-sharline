# Product image uploads

The Admin product image manager is at `/admin/products/images`. Sign in with an
ADMIN account, search by product name or SKU, then select a product to manage its
gallery. Each product supports up to five JPEG, PNG, or WebP images (5 MB each).
The first image is the card cover and the product detail page displays the full
gallery in order.

## Seed catalogue photography

Local development seeds the sample catalogue and one illustrative stock photo
per sample product. These photos are examples and may not show the exact item;
the admin image manager labels them and replaces a product's stock photo as
soon as the first real photo is uploaded. Additional uploaded photos count
toward the five-photo limit. Existing custom galleries are left untouched when
the seeder runs again.

Set `CATALOGUE_SEED_ENABLED=false` to skip the 40 sample products, or
`CATALOGUE_SEED_IMAGES_ENABLED=false` to skip illustrative photos. Both are off
by default in the `prod` profile; production operators can explicitly enable
them with the matching environment variables if they are seeding a demo.

Seed photo sources use product photography from [Unsplash](https://unsplash.com),
whose [license](https://unsplash.com/license) permits commercial use. They are
remote URLs, so the browser needs internet access to show the seed photos.

## Run locally

With the database values configured in the ignored `backend/.env`, use one
terminal for the backend:

```powershell
cd backend
docker compose up -d db
.\mvnw.cmd spring-boot:run
```
powershell
docker compose -f .\backend\compose.yaml up -d db
docker compose -f .\backend\compose.yaml ps
.\backend\mvnw.cmd -f .\backend\pom.xml spring-boot:run

Use a second terminal for the frontend:

```powershell
cd frontend
npm ci
npm run dev
```

Open the Vite URL printed by the frontend command, sign in as ADMIN, then open
`/admin/products/images`. Local uploads are saved to disk and served by the
backend. Keep the upload directory if you want the photographs to remain after
restarting the application.

## Storage

Local development stores files on disk under `uploads/product-images` by default.
The stored database location is relative to that directory; public image URLs are
served by the backend at `/api/uploads/...`. To choose another durable local
directory, set `IMAGE_STORAGE_LOCAL_PATH` before starting the backend. Keep this
directory between restarts and include it in local backups.

Production deployments with an ephemeral filesystem must use Cloudinary (or
another durable object store implementation) rather than local storage. The
`prod` profile refuses local storage unless `IMAGE_STORAGE_LOCAL_PATH` explicitly
points to a persistent mounted directory. For Cloudinary, configure these
environment variables in the deployment secret
manager and set `IMAGE_STORAGE_BACKEND=cloudinary`:

- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`

The backend fails startup when Cloudinary is selected without all three values.
Credentials are used only by the backend and are never returned to the browser.
Do not commit them or paste them into source files. Cloudinary image URLs are
stored in `product_images.image_location`; local mode stores a relative path.

## API

- `POST /api/admin/products/{productId}/images` — multipart upload with `file`
  and optional `altText` fields.
- `GET /api/admin/products/{productId}/images` — list the product gallery.
- `DELETE /api/admin/products/{productId}/images/{imageId}` — remove an image.
- `PUT /api/admin/products/{productId}/images/order?imageIds=...` — provide all
  image IDs in the desired order. The first ID becomes the primary image.

All management endpoints require an ADMIN session and the configured CSRF
header. The public catalogue remains available without authentication.
