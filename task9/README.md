# AutoVault Car Store API

Backend API for a car dealership. Customers can browse cars, filter them, and book test drives. The admin manages the cars, the test drive requests, and sees dashboard stats.

Built with Node.js, Express, MongoDB (Mongoose), JWT, cookie-parser, express-rate-limit and express-validator.

## Setup

1. Create folder

2. CMD: npm init -y

3. CMD: npm i express nodemon & morgan & mongoose & ....

4. Update package.json => scripts

5. Create src Folder => { controllers, models, middlewares, routes, app.js }

6. Create the `.env` file from the example and fill it

7. Add the admin account and sample cars

```
npm run seed
```

8. Run the project

```
npm run dev
```

The server runs on `http://localhost:4000` (or the PORT in your `.env`).
Open that address in a browser to use the AutoVault storefront and dashboard.

## Web App

The frontend is served by Express from `public/`; it needs no separate build or development server.
It uses the same origin as the API, so the `httpOnly` login cookie is sent automatically.

- Visitors can browse, search, filter, sort, and view cars.
- Customers can sign up, log in, update their profile, book test drives, and review their bookings.
- Admins can manage cars and availability, review bookings, update booking statuses, view customers, and see dashboard counts.

Use the seeded admin credentials from your local `.env` to access the admin dashboard. Change the example password before using it.

## Environment Variables

| Name | Description |
| --- | --- |
| PORT | Server port |
| MONGODB_URL | MongoDB connection string (with the database name, e.g. `autovault`) |
| JWT_SECRET_KEY | Secret used to sign the JWT tokens |
| ADMIN_NAME | Admin name used by the seed script |
| ADMIN_EMAIL | Admin email used by the seed script |
| ADMIN_PASSWORD | Admin password used by the seed script |

## Authentication

Login returns a token in the response, and also saves it in an `httpOnly` cookie named `token`. Every protected request can send it in one of two ways:

```
Authorization: Bearer <token>
```

or the `token` cookie (sent by the browser automatically). If both are sent, the header is used.

Logout clears the `token` cookie. If you use the header, delete the token on the client side.

The admin account is only created by `npm run seed`. Signup always creates a normal `user`.

## Security

- Passwords are hashed with bcrypt, and the password is never returned in any response.
- Rate limit on all routes: 100 requests per 15 minutes for each IP.
- Rate limit on login: 5 requests per hour for each IP (restart the server to reset it while testing).
- Signup and login inputs are validated with express-validator before reaching the controller.
- Routes are protected with `authenticate` (JWT) and `authorize` (role).

## Endpoints

### Auth `/api/auth`

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| POST | /signup | Public | Register a new account |
| POST | /login | Public | Login and get the token |
| POST | /logout | User / Admin | Logout (clears the token cookie) |
| GET | /profile | User / Admin | Get my profile |
| PUT | /profile | User / Admin | Update name, phone, avatar |

### Cars `/api/cars`

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | / | Public | List cars with filters, search, sort and pagination |
| GET | /featured | Public | Featured cars |
| GET | /:id | Public | Car details |
| POST | / | Admin | Add a car |
| PUT | /:id | Admin | Update a car |
| DELETE | /:id | Admin | Delete a car |
| PATCH | /:id/availability | Admin | Toggle Available / Sold |

Query params for `GET /api/cars`:

- `brand`, `condition`, `fuelType`, `transmission`
- `minPrice`, `maxPrice`
- `search` (brand, model, description)
- `sort` = `price_asc` | `price_desc` | `newest`
- `page` (default 1), `limit` (default 9)

Example: `/api/cars?brand=BMW&condition=New&minPrice=50000&maxPrice=100000&sort=price_asc&page=1&limit=9`

### Test Drives `/api/test-drives`

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| POST | / | User | Book a test drive (`carId`, `requestedDate`, `notes`) |
| GET | /my | User | My test drives |
| GET | / | Admin | All test drives with user and car details |
| PATCH | /:id/status | Admin | Set status: Pending, Approved, Completed, Cancelled |

### Admin `/api/admin`

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | /stats | Admin | Cars in stock, registered users, pending test drives |
| GET | /users | Admin | All registered customers |

## Folder Structure

```
car-store-api/
├── src/
│   ├── config/db.js
│   ├── models/          User.js, Car.js, TestDrive.js
│   ├── controllers/     auth, car, testDrive, admin
│   ├── routes/          auth, car, testDrive, admin
│   ├── middlewares/     auth.middleware.js, errorHandler.js, limiter.js, validate.js
│   ├── validation/      auth.validation.js
│   ├── utils/asyncHandler.js
│   └── app.js
├── seed.js
├── AutoVault.postman_collection.json
├── .env.example
└── package.json
```

## Testing

Import `AutoVault.postman_collection.json` in Postman. Run `Login (Customer)` and `Login (Admin)` first, the tokens are saved automatically in the collection variables.
