# GuitarShelf

GuitarShelf is a web app for keeping track of your guitars. You can save the guitars you own, keep a wishlist of the ones you want, and see what your collection is worth. Prices can be switched to other currencies using live exchange rates. This is my CSC 372 term project.

**Live app:** https://guitarshelf.onrender.com

**Demo login:** username `demo`, password `password123` (or sign up for your own account)

**Who it's for:** guitar players who want one place to keep their gear and their wishlist.

## What it can do

- Sign up, log in, and log out
- Add, edit, and delete guitars (brand, model, type, year, price, photo, notes)
- Mark a guitar as **owned** or **wishlist**, and move it to owned with an "I got it!" button
- Filter by owned/wishlist and by type (electric, acoustic, bass, classical)
- See how many guitars you own and what they're worth, plus what your wishlist costs
- Show every price in euros, pounds, yen, and more with live exchange rates
- Everyone only sees their own guitars
- An "API activity" box that shows every request the page sends (method, URL, and status code)
- Works on phones and laptops

## Tech I used

- **Frontend:** HTML, CSS, and plain JavaScript (static pages + fetch)
- **Backend:** Node.js + Express
- **Database:** PostgreSQL on Neon
- **External API:** [Frankfurter](https://frankfurter.dev) for exchange rates (free, no key needed)
- **Login:** bcryptjs to hash passwords + cookie-session for the login cookie
- **Hosting:** Render

## Files

- `server.js` - starts the server and connects everything
- `db/` - database connection, the tables, and the starter data
- `models/` - all the SQL queries
- `controllers/` - checks the requests and sends back responses
- `routes/` - connects the URLs to the controllers
- `middleware/requireLogin.js` - blocks routes if you're not logged in
- `public/` - the front end (HTML, CSS, JS)

## Database

Two tables:

- **users** - `id`, `username`, `password_hash`, `created_at`
- **guitars** - `id`, `user_id`, `brand`, `model`, `type`, `status`, `year`, `price`, `notes`, `image_url`, `created_at`

Each user can have many guitars (`guitars.user_id` points to `users.id`). `type` can only be electric, acoustic, bass, or classical, and `status` can only be owned or wishlist (the database checks this too). `year`, `price`, `notes`, and `image_url` (a link to a photo) are optional. Prices are saved in US dollars.

## API routes

| Method | URL | Login? | What it does |
|--------|-----|--------|--------------|
| GET    | `/api/guitars` | yes | Gets all my guitars. Can add `?status=wishlist&type=electric` |
| GET    | `/api/guitars/:id` | yes | Gets one of my guitars |
| POST   | `/api/guitars` | yes | Adds a guitar |
| PUT    | `/api/guitars/:id` | yes | Updates one of my guitars |
| DELETE | `/api/guitars/:id` | yes | Deletes one of my guitars |
| GET    | `/api/rates?to=EUR` | no | Gets the USD to EUR rate from Frankfurter |
| POST   | `/api/auth/register` | no | Makes an account and logs you in |
| POST   | `/api/auth/login` | no | Logs in |
| POST   | `/api/auth/logout` | no | Logs out |
| GET    | `/api/auth/me` | no | Says who is logged in |

Example body for POST and PUT:
```json
{ "brand": "Fender", "model": "Telecaster", "type": "electric", "status": "owned", "year": 2020, "price": 899.99, "notes": "Butterscotch", "image_url": "https://example.com/tele.jpg" }
```

**Status codes:** 200 OK, 201 created, 400 bad input, 401 not logged in / wrong password, 403 not your guitar, 404 not found, 409 username taken, 502/504 exchange rate service is down, 500 server error.

## How to run it

1. Clone the repo and install packages:
   ```bash
   git clone https://github.com/alkapuadi/guitarshelf.git
   cd guitarshelf
   npm install
   ```
2. Make a `.env` file (copy `.env.example`):
   ```
   DATABASE_URL=your-neon-connection-string
   SESSION_SECRET=any-long-random-string
   ```
3. Run `npm start`. The first time, it makes the tables and adds a `demo` user with some starter guitars.
4. Go to http://localhost:3000

## How I deployed it

1. Made a Neon project and copied the connection string.
2. Pushed this repo to GitHub.
3. On Render: New, then Web Service, and picked the repo.
   - Build command: `npm install`
   - Start command: `npm start`
   - Environment variables: `DATABASE_URL`, `SESSION_SECRET`, and `NODE_ENV=production`
4. Render builds it and gives me the live URL.

## Photo credits

The demo guitar photos are saved in `public/images` and come from Wikimedia Commons:

- Gibson Les Paul: "Full front R9 Les Paul" by Lightburst, CC BY-SA 4.0
- Fender Stratocaster: "Fender Stratocaster 004-2", public domain
- Fender Precision Bass: "Fender Precision Bass", public domain
- Yamaha acoustic: "Yamaha Acoustic Guitar FG-331v2" by Veradrive, CC0

## Reflection

### Design choices

- **Why guitars:** I play guitar, so I wanted to build something I'd actually use. Keeping track of what I own and what I want next is a real thing I think about.
- **Express + plain JavaScript:** I already used Express and Neon in Assignment 6, so I could spend my time on the new parts (login, full CRUD, the outside API) instead of learning a new framework. The front end is one page with fetch calls, which keeps it simple.
- **Routes, controllers, models:** Routes only list the URLs, controllers check the input and pick the status code, and models have all the SQL. When something broke, I knew which file to look in.
- **Database:** I used two tables, users and guitars, with `user_id` linking them. That way every user has their own shelf. I used one `status` column for owned/wishlist instead of two tables, so moving a guitar from the wishlist to owned is just an update.
- **Login:** Passwords are hashed with bcrypt so I never save the real password. After you log in, your user id goes in a signed cookie, so the server knows who you are on every request.
- **Exchange rate API:** Guitars get bought and sold all over the world, so seeing prices in other currencies is useful. Frankfurter is free with no API key. My server calls it (not the browser), so I can check the input and handle errors in one place.

### Challenges

- **Changing my idea:** I first built a trivia app, then decided I wanted to do something with guitars. Because my code was split into routes, controllers, and models, I could keep the login and database setup and only rewrite the guitar parts.
- **Prices came back as text:** Postgres sends `NUMERIC` values back as strings like `"799.00"`, so my totals were wrong at first. I fixed it by turning price into a number in the model before sending it out.
- **Only touching your own guitars:** At first anyone logged in could open someone else's guitar by changing the id in the URL. I added a check that compares the guitar's `user_id` to the logged-in user and sends a 403 if they don't match.
- **Adding photos later:** I added photos after my table was already on Neon. `CREATE TABLE IF NOT EXISTS` skips a table that already exists, so the new column never showed up. I fixed it with `ALTER TABLE ... ADD COLUMN IF NOT EXISTS`, and gave the demo guitars their photos when the server starts.
- **Optional fields:** An empty year or price box sends `""`, which would break the database. I made the controller turn empty values into `null` and check that year and price are real numbers.
- **Getting the database connected:** My first `.env` still had the placeholder text, so the app couldn't find the database. I learned to read the error (`ENOTFOUND`) and check what my `.env` actually had in it.

### What I learned

- How the front end, back end, and database all connect: the page sends a fetch, Express runs the route, the model runs SQL, and JSON comes back.
- How login actually works: hashing passwords, cookies, and protecting routes with middleware.
- Why status codes matter. The front end uses them to know what message to show.
- How to deploy with environment variables so secrets aren't in my GitHub repo.

### Future work

- Upload photos from my computer instead of pasting a link
- Track strings, pedals, and amps too, not just guitars
- Price history so I can see if a guitar on my wishlist gets cheaper
- Share your shelf with a public link
- Password reset and a profile page
