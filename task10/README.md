# DropLive

Real-time media sharing board. Users upload images, see every upload and delete instantly in all open tabs, and see the number of online users.

Built with Node.js, Express, MongoDB (Mongoose), Multer, Cloudinary, Socket.IO, Axios and Sentry.

## Features

1. **File upload:** Multer (memory storage, jpeg/png/webp only, max 5MB) then Cloudinary. The `secure_url` and `public_id` are saved in MongoDB. Delete removes the record and the file from Cloudinary. Update can replace the image and the old file is deleted from Cloudinary.
2. **Integrations:**
   - Axios + public API (ZenQuotes): a quote is attached to every new item (`extraData`) and shown in the page.
   - Sentry: unhandled server errors are reported when `SENTRY_DSN` is set.
3. **Real-time (Socket.IO):** `online_users`, `item_created`, `item_updated`, `item_deleted`.
4. **Frontend:** one simple page in `public/` (HTML, CSS, JS) served by Express.

## Setup

1. Install the packages

```
npm install
```

2. Create the `.env` file and fill it

```
copy .env.example .env
```

3. Run the project

```
npm run dev
```

Open `http://localhost:4000` in two browser tabs to see the real-time updates.

## Environment Variables

| Name | Description |
| --- | --- |
| PORT | Server port |
| MONGODB_URL | MongoDB connection string (with the database name, e.g. `droplive`) |
| CLOUDINARY_CLOUD_NAME | Cloudinary cloud name |
| CLOUDINARY_API_KEY | Cloudinary API key |
| CLOUDINARY_API_SECRET | Cloudinary API secret |
| SENTRY_DSN | Optional. Leave it empty to disable Sentry |

## API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | /api/items | Get all items (newest first) |
| GET | /api/items/quote | Get a live quote from the public API |
| POST | /api/items | Upload a new item (`multipart/form-data`: `title`, `description`, `file`) |
| PUT | /api/items/:id | Update title / description and optionally replace the file (`file`) |
| DELETE | /api/items/:id | Delete the item and its file from Cloudinary |

Upload rules: field name `file`, allowed types `image/jpeg`, `image/png`, `image/webp`, max size 5MB.

## Socket.IO Events

| Event | Direction | Description |
| --- | --- | --- |
| online_users | server to clients | Number of connected users |
| item_created | server to clients | The new item |
| item_updated | server to clients | The updated item |
| item_deleted | server to clients | `{ id }` of the deleted item |

## Testing

- From the page: upload, edit and delete items in one tab and watch the other tab update without refresh.
- From Postman: `POST /api/items` with Body > form-data (`title` as Text, `file` as File).
- Sentry: open `/debug-sentry` and check the error in your Sentry project.

The quotes API (ZenQuotes) is free without a key but limited to 5 requests every 30 seconds per IP. If it fails or is limited, the upload still works and `extraData` stays `null`.

## Folder Structure

```
droplive/
├── src/
│   ├── config/          db.js, cloudinary.js, socket.js
│   ├── middlewares/     upload.js, errorHandler.js
│   ├── models/          Item.js
│   ├── controllers/     itemController.js
│   ├── routes/          itemRoutes.js
│   ├── services/        integrationService.js
│   └── utils/           asyncHandler.js
├── public/              index.html, app.js, style.css
├── instrument.js
├── server.js
├── .env.example
└── package.json
```
