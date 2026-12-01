# Wanderlust: Complete Project Documentation

## Table of contents

1. [Project overview](#1-project-overview)
2. [Technology stack](#2-technology-stack)
3. [Application architecture](#3-application-architecture)
4. [Directory structure](#4-directory-structure)
5. [Startup and request flow](#5-startup-and-request-flow)
6. [Environment configuration](#6-environment-configuration)
7. [MongoDB and Mongoose models](#7-mongodb-and-mongoose-models)
8. [Authentication and authorization](#8-authentication-and-authorization)
9. [Routes and controllers](#9-routes-and-controllers)
10. [Listing workflow](#10-listing-workflow)
11. [Search and AI discovery](#11-search-and-ai-discovery)
12. [Host AI listing check](#12-host-ai-listing-check)
13. [Admin trust review](#13-admin-trust-review)
14. [Frontend structure](#14-frontend-structure)
15. [Image storage](#15-image-storage)
16. [Map and geocoding](#16-map-and-geocoding)
17. [Validation and error handling](#17-validation-and-error-handling)
18. [Security controls](#18-security-controls)
19. [Testing](#19-testing)
20. [Database maintenance scripts](#20-database-maintenance-scripts)
21. [Local setup](#21-local-setup)
22. [Render deployment](#22-render-deployment)
23. [Troubleshooting](#23-troubleshooting)
24. [Known limitations](#24-known-limited-notes)
25. [File reference](#25-file-reference)

---

## 1. Project overview

Wanderlust is a full-stack travel accommodation listing application inspired by property marketplace websites. It is built with Node.js and Express 5, uses EJS templates rendered by Express, and stores application data in MongoDB Atlas.

The core application supports:

- Browsing property listings.
- Filtering listings by category.
- Searching by title, location or country.
- Text and reference-image AI property search.
- User signup, login and logout.
- Creating, editing and deleting listings owned by the user.
- Uploading a cover photo and optional additional photos.
- Adding and deleting reviews.
- Geocoding listing locations and displaying a Mapbox map.
- Cloudinary image storage.
- Optional AI checks for hosts before publishing or updating listings.
- Admin-only AI trust scans and human review decisions.
- Password hashing and session authentication through Passport.

The project follows an MVC-style layout:

- **Models:** Mongoose schemas in `models/`.
- **Views:** EJS templates in `views/`.
- **Controllers:** request handlers in `controllers/`.
- **Routes:** Express route declarations in `routes/`.
- **Shared middleware:** authentication, ownership and validation in `middleware.js`.
- **Utilities:** AI, search, database URL and image security helpers in `utils/`.

The live public URL referenced by the existing README is:

```text
https://wanderlust-h0hr.onrender.com
```

Do not assume the deployed service is current or recently verified unless it is tested after deployment.

---

## 2. Technology stack

### Runtime and backend

- Node.js 22.5.1 declared in `package.json`.
- Express 5.1.0.
- Mongoose 8.19.0.
- EJS 3.1.10.
- ejs-mate layouts.
- Method Override for PUT and DELETE forms.
- Joi 18.0.2 for request and listing validation.
- Passport 0.7.0 and Passport Local 1.0.0.
- passport-local-mongoose 9.0.1.
- Express Session 1.18.2.
- Connect-Mongo 6.0.0 for MongoDB-backed sessions.
- Connect-Flash for temporary success/error messages.

### Frontend

- HTML5.
- CSS3 and plain JavaScript.
- Bootstrap 5.3.8.
- Font Awesome icons.
- Plus Jakarta Sans from Google Fonts.
- Starability styles for review ratings.
- Mapbox GL JS 3.20.0.

### External services

- MongoDB Atlas.
- Cloudinary for listing image uploads.
- Mapbox for geocoding and map display.
- Cloudflare Workers AI for text and image embeddings.

### AI provider

The approved provider is:

```text
@cf/google/embeddinggemma-2
```

The configured vectors are 768-dimensional values. There is no Python FastAPI AI server and no separate local AI server in the current application.

---

## 3. Application architecture

```text
Browser
  |
  | HTTP request
  v
Express application: app.js
  |
  +--> Listing routes
  |      +--> Listing controller
  |      +--> Host AI controller
  |
  +--> Review routes
  |      +--> Review controller
  |
  +--> User routes
  |      +--> User controller
  |      +--> Passport authentication
  |
  +--> /ai admin routes
         +--> Admin AI controller

Shared data layer
  |
  +--> MongoDB Atlas
  |      Listing
  |      Review
  |      User
  |      ListingAI
  |      AITrustReview
  |      Session store
  |
  +--> Cloudinary
  |
  +--> Cloudflare Workers AI
  |
  +--> Mapbox
```

### MVC responsibilities

#### Models

Models define MongoDB structure and relationships:

- `Listing`
- `Review`
- `User`
- `ListingAI`
- `AITrustReview`

#### Views

EJS views generate HTML and receive data from controllers.

The boilerplate layout contains:

- Page metadata.
- Bootstrap CSS.
- Font Awesome CSS.
- Plus Jakarta Sans.
- Navbar.
- Flash message area.
- Page body.
- Footer.
- Bootstrap JavaScript.
- Shared browser JavaScript.

#### Controllers

Controllers perform application logic and render views or redirects:

- `controllers/listing.js`
- `controllers/reviews.js`
- `controllers/users.js`
- `controllers/hostAi.js`
- `controllers/aiAdmin.js`

#### Routes

Routes associate HTTP methods and URLs with middleware and controllers.

#### Middleware

`middleware.js` protects routes and verifies:

- Authentication.
- Listing ownership.
- Review ownership.
- Admin role.
- Request review validation.

---

## 4. Directory structure

```text
WanderLust/
├── app.js
├── package.json
├── package-lock.json
├── schema.js
├── middleware.js
├── CloudConfig.js
├── fixImages.js
├── README.md
├── PROJECT_DOCUMENTATION.md
├── controllers/
│   ├── listing.js
│   ├── reviews.js
│   ├── users.js
│   ├── hostAi.js
│   └── aiAdmin.js
├── models/
│   ├── listing.js
│   ├── review.js
│   ├── user.js
│   ├── listingAI.js
│   └── aiTrustReview.js
├── routes/
│   ├── listing.js
│   ├── reviews.js
│   ├── user.js
│   └── aiAdmin.js
├── utils/
│   ├── aiClient.js
│   ├── aiSearch.js
│   ├── aiTrust.js
│   ├── atlasDatabaseUrl.js
│   ├── perceptualHash.js
│   ├── ExpressError.js
│   └── wrapAsync.js
├── views/
│   ├── layouts/
│   ├── includes/
│   ├── listings/
│   ├── users/
│   ├── ai/
│   └── error.ejs
├── public/
│   ├── css/
│   └── js/
├── scripts/
│   ├── indexListingAI.js
│   ├── setUserRole.js
│   ├── resetAdminPassword.js
│   └── prepare-own-images.js
├── init/
│   ├── index.js
│   └── data.js
└── tests/
    ├── aiClient.test.js
    ├── aiSearch.test.js
    ├── aiFallback.test.js
    ├── aiSearchController.test.js
    ├── aiTrust.test.js
    ├── aiTrustDashboard.test.js
    ├── aiAdminScan.test.js
    ├── hostAi.test.js
    ├── perceptualHash.test.js
    └── adminAuthorization.test.js
```

---

## 5. Startup and request flow

### `app.js` startup sequence

1. Loads `.env` in local development.
2. Loads and validates `ATLASDB_URL`.
3. Creates the Express application.
4. Configures EJS and ejs-mate.
5. Parses URL-encoded and JSON request bodies.
6. Enables method override for `_method=PUT` and `_method=DELETE`.
7. Exposes `public/` as static content.
8. Creates a MongoDB-backed Express session store.
9. Configures flash messages.
10. Initializes Passport.
11. Registers `User.authenticate()` as the local strategy.
12. Registers user serialization and deserialization.
13. Creates shared EJS locals:
   - `success`
   - `error`
   - `currUser`
   - `page`
14. Mounts listing, review, user and admin routes.
15. Handles unmatched routes with 404 logic.
16. Uses a global error handler.
17. Connects to MongoDB Atlas.
18. Starts the Express server on `PORT`, or port 8080.

### Server port

The application uses:

```text
process.env.PORT || 8080
```

When running locally, no AI-specific port is started. Search calls Cloudflare through HTTPS from the Express process.

### Session storage

Sessions use `connect-mongo` and the same MongoDB Atlas connection as application data.

The session cookie:

- Uses `httpOnly: true`.
- Has a maximum age of seven days.
- Is not configured as `secure: true`, so HTTPS production behavior may need review.

The session uses `SECRET` for signing and Mongo store encryption.

---

## 6. Environment configuration

Create a local `.env` file in the project root.

```env
ATLASDB_URL=mongodb+srv://...
SECRET=replace-with-a-long-random-secret
CLOUD_NAME=replace-with-cloudinary-name
CLOUD_API_KEY=replace-with-cloudinary-key
CLOUD_API_SECRET=replace-with-cloudinary-secret
MAP_TOKEN=replace-with-mapbox-token
CLOUDFLARE_ACCOUNT_ID=32-character-account-id
CLOUDFLARE_API_TOKEN=replace-with-cloudflare-token
PORT=8080
```

Do not commit real credentials.

### Required environment variables

| Variable | Purpose |
|---|---|
| `ATLASDB_URL` | MongoDB Atlas connection string |
| `SECRET` | Express session signing/encryption secret |
| `CLOUD_NAME` | Cloudinary cloud name |
| `CLOUD_API_KEY` | Cloudinary API key |
| `CLOUD_API_SECRET` | Cloudinary API secret |
| `MAP_TOKEN` | Mapbox public token |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare account identifier |
| `CLOUDFLARE_API_TOKEN` | Workers AI server-side bearer token |
| `PORT` | Optional server port |

### Atlas URL validation

`utils/atlasDatabaseUrl.js` only accepts:

- A MongoDB or MongoDB SRV protocol.
- A hostname ending in `.mongodb.net`.

The server does not silently connect to localhost or a local MongoDB instance.

### Cloudflare credentials

The account ID must be exactly 32 hexadecimal characters. The API token must be present. Credentials are read only from environment variables and are never sent to browser templates or rendered pages.

No paid Cloudflare fallback is enabled.

---

## 7. MongoDB and Mongoose models

## 7.1 User model

File: `models/user.js`

Fields:

- `username`: automatically managed by passport-local-mongoose.
- `email`: required.
- `role`: `user` or `admin`; defaults to `user`.
- `hash`: password hash managed by passport-local-mongoose.
- `salt`: password salt managed by passport-local-mongoose.

Plain-text passwords are not stored.

The password plugin uses PBKDF2-based password hashing. The project can reset passwords by calling `setPassword()` and saving the existing user document.

### User registration

The signup controller creates:

```javascript
new User({ email, username })
```

It calls `User.register(newUser, password)` to generate plugin-managed hash and salt fields.

### Role assignment

The default role is `user`.

Administrators are provisioned with:

```bash
npm run user:role -- <existing-username> admin
```

The script updates only `role` and requires an existing account.

## 7.2 Listing model

File: `models/listing.js`

### Fields

- `title`: required string.
- `description`: string.
- `image`: cover image containing `url` and `filename`.
- `images`: array of optional gallery image objects.
- `price`: number.
- `location`: string.
- `country`: string.
- `reviews`: array of Review ObjectIds.
- `owner`: User ObjectId reference.
- `geometry`: GeoJSON Point containing coordinates.
- `category`: one of:
  - `rooms`
  - `mountains`
  - `arctic`
  - `rooms`
  - `iconic cities`
  - `castles`
  - `camping`
  - `domes`
  - `boats`
  - `farms`

Note: the category enum in the Mongoose model contains `rooms` and other values; Joi validation and search utilities use the same practical category set.

### Cover and gallery photos

The original `image` remains the cover photo.

The optional `images` array holds gallery photos:

```javascript
{
  url: "https://...",
  filename: "..."
}
```

### Listing deletion

A Mongoose `post("findOneAndDelete")` hook deletes associated reviews whose IDs appear in the listing review array.

This prevents orphaned review documents from a listing deletion.

## 7.3 Review model

File: `models/review.js`

Fields:

- `comment`: string.
- `rating`: number from 1 through 5.
- `createdAt`: defaults to the creation date.
- `author`: User ObjectId reference.

The application renders reviews under each listing and prevents unauthorized review deletion.

## 7.4 Listing AI metadata model

File: `models/listingAI.js`

Collection:

```text
listing_ai_features
```

Fields:

- `listingId`: unique Listing ObjectId.
- `textFingerprint`: hash of title, description, location, country, category and price.
- `imageFingerprint`: hash of cover and gallery image names/URLs.
- `textEmbedding`: 768 numbers.
- `imageEmbedding`: cover-image vector.
- `galleryEmbeddings`: vectors for additional photos.
- `imagePerceptualHashes`: 64-bit hex perceptual hashes.
- `embeddingModelVersion`: model and dimension identity.
- `indexedAt`: latest indexing date.

Legacy fields are still removed when metadata is refreshed:

- `sentenceEmbedding`
- `clipImageEmbedding`
- `clipGalleryEmbeddings`
- `sentenceModelVersion`
- `clipModelVersion`

AI metadata is separate from listing documents. Valid metadata does not alter listing fields.

## 7.5 AI trust review model

File: `models/aiTrustReview.js`

Collection:

```text
ai_trust_reviews
```

Fields:

- `listingId`: unique Listing ObjectId.
- `flagged`: whether the listing produced at least one signal.
- `signals`: AI/heuristic findings.
- `riskScore`: a weighted heuristic score, not an accuracy or probability metric.
- `priority`: `Low`, `Medium` or `High`.
- `relatedListings`: related listing comparisons.
- `hashFailureCount`: number of listings whose perceptual hash could not be calculated.
- `status`: `Pending`, `Legitimate` or `Escalated`.
- `adminNote`: optional human note.
- `clarificationRequest`: requested host clarification.
- `clarificationRequestedAt`: clarification date.
- `reviewedBy`: administrator ObjectId.
- `reviewedAt`: decision date.
- `analyzedAt`: scan date.

Admin decisions affect only the review record. They do not edit, delete or suspend listings or users.

---

## 8. Authentication and authorization

## 8.1 Signup

Route:

```text
POST /signup
```

Flow:

1. Read `username`, `email` and `password`.
2. Create a `User` with `email` and `username`.
3. Call `User.register()`.
4. Log the user in automatically.
5. Store a flash success message.
6. Redirect to `/listings`.

## 8.2 Login

Routes:

```text
GET /login
POST /login
```

Passport Local authenticates the username and password using `User.authenticate()`.

After login:

- The success flash message is set.
- A saved redirect URL is used if available.
- Otherwise the user is redirected to `/listings`.

## 8.3 Logout

Route:

```text
GET /logout
```

Passport calls `req.logout()`, clears the authenticated session user and redirects to `/listings`.

## 8.4 Protected routes

`isLoggedIn` stores the original URL and redirects unauthenticated users to `/login`.

Protected operations include:

- Creating listings.
- Creating listing AI checks.
- Editing listings.
- Deleting listings.
- Creating reviews.
- Deleting reviews.

## 8.5 Listing ownership

`isOwner` loads the listing and verifies:

```javascript
listing.owner.equals(req.user._id)
```

Unauthorized users are redirected to the listing page.

## 8.6 Review ownership

`isReviewAuthor` loads the review and compares `review.author` to `currUser._id`.

Only the review author can use the existing delete review route.

## 8.7 Admin role

`isAdmin` verifies:

1. The user is authenticated.
2. `req.user.role === "admin"`.

Unauthenticated users are redirected to `/login`.

Ordinary users are redirected to `/listings`.

The entire `/ai` router uses `router.use(isAdmin)`, so the review dashboard and admin actions inherit server-side authorization.

---

## 9. Routes and controllers

## 9.1 Listing routes

| Method | Route | Middleware | Purpose |
|---|---|---|---|
| GET | `/listings` | None | Browse/filter listings |
| POST | `/listings` | Logged in, cover upload, Joi validation | Create listing |
| GET | `/listings/new` | Logged in | Render create form |
| POST | `/listings/ai-search` | Image/text upload, AI search validation | AI or fallback search |
| POST | `/listings/ai-check` | Logged in, memory upload | Host AI draft check |
| POST | `/listings/:id/ai-check` | Logged in, owner, memory upload | Host edit AI check |
| GET | `/listings/:id` | None | Display one listing |
| PUT | `/listings/:id` | Logged in, owner, upload, validation | Update listing |
| DELETE | `/listings/:id` | Logged in, owner | Delete listing |
| GET | `/listings/:id/edit` | Logged in, owner | Render edit form |

### Listing route ordering

Static routes must remain before `/:id` routes.

In particular:

- `/new`
- `/ai-search`
- `/ai-check`
- `/:id/ai-check`

appear before or outside dynamic `/:id` conflicts as configured in `routes/listing.js`.

## 9.2 Review routes

The review router merges listing route parameters.

| Method | Route | Purpose |
|---|---|---|
| POST | `/listings/:id/reviews` | Create review |
| DELETE | `/listings/:id/reviews/:reviewId` | Delete review |

## 9.3 User routes

| Method | Route | Purpose |
|---|---|---|
| GET | `/signup` | Render signup |
| POST | `/signup` | Register user |
| GET | `/login` | Render login |
| POST | `/login` | Authenticate |
| GET | `/logout` | Logout |

## 9.4 Admin routes

All routes below are protected by `isAdmin`.

| Method | Route | Purpose |
|---|---|---|
| GET | `/ai/review` | Display trust dashboard |
| POST | `/ai/review/scan` | Scan all listings |
| POST | `/ai/reviews/:reviewId/action` | Record human review action |
| GET | `/ai/evaluation` | Legacy alias to the review dashboard |

The old manual evaluation workflow is not used.

---

## 10. Listing workflow

## 10.1 Create listing

The create route accepts a cover image and up to eight additional images.

Files are uploaded to Cloudinary through Multer Storage Cloudinary.

The controller:

1. Receives `req.body.listing`.
2. Geocodes `listing.location` using Mapbox.
3. Gets the first returned geometry.
4. Saves the cover image `path` and `filename`.
5. Saves optional gallery files.
6. Sets `owner` to `req.user._id`.
7. Saves the Listing.
8. Calls `scheduleListingAIIndex(savedListing)`.
9. Shows a success flash.
10. Redirects to `/listings`.

The cover photo is required for publication.

## 10.2 Edit listing

The edit route verifies ownership.

The edit form:

- Shows the existing cover photo.
- Allows one replacement cover image.
- Shows existing gallery photos.
- Allows appending up to eight new gallery images.

The update controller:

1. Finds and updates basic listing fields.
2. Replaces `image` if a cover upload exists.
3. Appends additional gallery images.
4. Loads the updated listing.
5. Calls `scheduleListingAIIndex(updatedListing)`.
6. Redirects to the listing detail page.

Existing gallery photos are kept.

## 10.3 Delete listing

The delete route verifies ownership.

The Listing deletion hook removes associated review documents.

The delete operation does not remove Cloudinary assets explicitly.

## 10.4 Listing detail

The detail page populates:

- Reviews.
- Review authors.
- Listing owner.

If the listing no longer exists, it flashes an error and redirects to `/listings`.

---

## 11. Search and AI discovery

## 11.1 Normal browsing

`GET /listings` supports:

- `category`.
- `search`.

Normal search uses case-insensitive MongoDB regular expressions across:

- Title.
- Location.
- Country.

It does not use Cloudflare.

## 11.2 AI text search

The navbar submits to:

```text
POST /listings/ai-search
```

The request supports:

- `query`
- `referenceImage`
- `destination`
- `category`
- `minPrice`
- `maxPrice`

Text queries are encoded with:

```text
task: search result | query: <text>
```

## 11.3 AI image search

Reference images are stored in memory.

Accepted formats:

- JPEG
- PNG
- WebP

Maximum size:

- 5 MB

The image is converted to a base64 data URI and sent to the same Cloudflare EmbeddingGemma model used for listing image embeddings.

## 11.4 Listing embeddings

Listing text is encoded as:

```text
task: search result | title: <title> | text: <description and fields>
```

Listing images are downloaded only from public HTTPS Cloudinary URLs and encoded as JPEG for AI requests.

Listing metadata stores:

- Text embedding.
- Cover-image embedding.
- Gallery-image embeddings.
- Perceptual hashes.

## 11.5 Ranking

`rankListings()` supports:

- Semantic text similarity.
- Reference-image similarity.

It compares the query vector against:

- Listing text vectors.
- Cover-image vectors.
- Gallery-image vectors.

Cosine similarity provides per-listing similarity.

When text and image ranking are both used, reciprocal rank fusion combines rankings.

The public card UI currently hides technical rank and similarity values.

## 11.6 Hard filters

AI search applies:

- Category.
- Destination.
- Minimum price.
- Maximum price.

If category conflicts between the text and category form are detected, search returns no candidates.

## 11.7 AI fallback

If Cloudflare throws `AIServiceError`, the controller:

1. Logs the provider failure.
2. Builds a fallback MongoDB filter.
3. Matches title, location and country by text regex.
4. Displays a standard keyword-matches message.

Normal browsing remains available.

## 11.8 Metadata freshness

A cached AI feature is current only when:

- Text fingerprint matches.
- Image fingerprint matches.
- Embedding model version matches.
- Text vector is valid.
- Cover vector is valid when required.
- Gallery vector count matches.
- Gallery vectors are valid.

Listing text or image changes cause AI metadata refresh by search-time indexing or the indexing script.

No reindexing is automatically performed for already-valid metadata.

---

## 12. Host AI listing check

## 12.1 Purpose

The host check is advisory. It:

- Does not create or modify Listing documents.
- Does not reject publication.
- Does not delete data.
- Does not block form submission.

## 12.2 Create check

Route:

```text
POST /listings/ai-check
```

The host drafts are uploaded with memory-only Multer storage.

## 12.3 Edit check

Route:

```text
POST /listings/:id/ai-check
```

The route uses `isOwner`, so only the existing owner can check the edit draft.

The current listing is excluded from edit-catalog matches.

## 12.4 Comparisons

The host check compares the draft with all existing listings, including:

- Listings owned by the same host.
- Listings owned by other hosts.

It checks:

- Duplicate perceptual image hashes.
- Visual embedding similarity.
- Listing text/title similarity.
- Category and listing-text mismatch.
- Image and listing-text mismatch.
- Image and selected-category mismatch.
- Missing fields.
- Price anomalies.
- Unusually high photo count.

## 12.5 Duplicate-image signals

Duplicate image detection uses:

- Perceptual-hash Hamming distance.
- Cover/gallery image embedding similarity.

Hash distance is not shown to ordinary hosts.

## 12.6 Cross-host duplicate listings

A listing is considered potentially duplicate when:

- Normalized titles match exactly.
- Text embeddings exceed the text-similarity threshold.
- It has a duplicate or similar image match.

Matching results identify whether the existing listing belongs to:

- The same host.
- Another host.

## 12.7 Price anomalies

The trust utility compares numeric prices with the category-level interquartile range.

Price analysis is only applied when the relevant category contains enough listings.

## 12.8 Image/category and image/content checks

The existing Cloudflare text and image embeddings are reused.

The host feature builder:

1. Normalizes uploaded images with Sharp.
2. Encodes each uploaded photo.
3. Encodes listing text.
4. Encodes category descriptions.
5. Compares image vectors against text/category vectors.

When a photo is more strongly associated with another category, a mismatch warning is possible.

This is a potential mismatch signal, not a certainty.

## 12.9 Fallback

When Cloudflare is unavailable:

- The host check uses title keyword overlap.
- Image and semantic checks are not run.
- The user-facing result indicates that the AI check is unavailable.

---

## 13. Admin trust review

## 13.1 Access

Admin routes use `router.use(isAdmin)`.

Ordinary users cannot run scans or modify review decisions.

## 13.2 Full-catalog scan

Route:

```text
POST /ai/review/scan
```

The scan:

1. Loads every Listing.
2. Ensures text and image AI metadata for each listing.
3. Attempts perceptual hashing.
4. Runs trust analysis across the catalog.
5. Saves or updates AITrustReview records.
6. Reuses existing human statuses where possible.
7. Shows a success or provider-failure flash.

The scan does not modify Listing documents.

## 13.3 Perceptual-hash limitation

Hash failures are counted separately.

Available embedding and text signals continue to run even if perceptual hashing fails.

## 13.4 Scan summary

The dashboard uses latest-scan records to report:

- Listings scanned.
- Listings with duplicate-photo signals.
- Unique or directional similar-listing pairs.
- Potential duplicate listing records.
- Price anomalies.
- Content inconsistencies.
- Missing-information signals.
- Listings requiring human review.
- Perceptual-hash failures.

The summary is not an accuracy, precision or recall report.

## 13.5 Human review actions

Available actions:

- Record a clarification request.
- Mark a listing review legitimate.
- Escalate a listing review.

Actions update the AI trust review record:

- Status.
- Admin note.
- Clarification text.
- Reviewed-by user.
- Reviewed date.

Recording a clarification request does not send an email automatically.

The template may provide a `mailto:` link for manual contact.

## 13.6 Latest-scan grouping

Records are grouped using their exact `analyzedAt` timestamp.

An invalid or missing timestamp should be handled as a missing scan value. The current dashboard template should display invalid values safely rather than converting them to a 1970 date.

---

## 14. Frontend structure

## 14.1 Layout

`views/layouts/boilerplate.ejs` wraps all pages:

- HTML document.
- Navbar.
- Flash message area.
- Main page body.
- Footer.
- Bootstrap JavaScript.
- Shared `script.js`.

## 14.2 Navbar

`views/includes/navbar.ejs` contains:

- Compass brand icon.
- Explore link.
- Search text and reference-image controls.
- Search button.
- Airbnb your home link.
- Sign up and Login for guests.
- Logout for authenticated users.
- AI Trust & Results for administrators.
- Responsive Bootstrap collapse menu.

The login and signup controllers set `page`, allowing the navbar to hide the public search form on those pages.

## 14.3 Listings index

`views/listings/index.ejs` contains:

- Category links.
- Active category logic.
- GST display switch.
- AI fallback warning.
- No-results message.
- Listing card grid.
- Listing photo.
- Title.
- Price.
- Optional description.

The card grid is responsive through Bootstrap classes.

## 14.4 Listing detail

`views/listings/show.ejs` contains:

- Cover and gallery images.
- Host username.
- Description.
- Price.
- Location and country.
- Owner-only edit/delete controls.
- Review form.
- Star rating.
- Comment field.
- Existing review cards.
- Review delete form.
- Mapbox map section.

## 14.5 Create listing

`views/listings/new.ejs` contains:

- Title.
- Description.
- Cover photo.
- Additional photos.
- Price.
- Country.
- Category.
- Location.
- AI listing-check button.
- Add button.
- Host AI result partial.

## 14.6 Edit listing

`views/listings/edit.ejs` contains:

- Existing values.
- Current cover preview.
- Replacement cover upload.
- Existing gallery preview.
- New gallery upload.
- AI edit-check button.
- Edit submit button.
- Host AI result partial.

## 14.7 Admin review

`views/ai/review.ejs` displays:

- Latest scan data.
- Summary counts.
- Flagged listing cards.
- Signals.
- Related listing matches.
- Human review controls.
- Clarification email link.

## 14.8 Shared CSS

`public/css/style.css` controls:

- Sticky footer layout.
- Navbar.
- Footer.
- Listing card dimensions.
- Listing description truncation.
- Filter icons.
- Category active underline.
- Tax switch styling.
- Edit/add button color.
- Detail page image/map sizing.

## 14.9 Shared JavaScript

`public/js/script.js`:

- Applies Bootstrap validation classes.
- Prevents duplicate form submission.
- Resets submitted form state after browser back-navigation.

`public/js/map.js`:

- Loads the Mapbox token.
- Creates the map.
- Centers it on listing geometry.
- Adds a marker and popup.

---

## 15. Image storage

## 15.1 Cloudinary

`CloudConfig.js` configures:

- Cloud name.
- API key.
- API secret.
- Multer storage.
- `wanderlust_DEV` upload folder.
- Allowed formats.

## 15.2 Cover upload

Creation requires `req.files.image[0]`.

The Cloudinary result is stored as:

```javascript
{
  url: file.path,
  filename: file.filename
}
```

## 15.3 Gallery upload

Additional listing photos are stored in `listing.images`.

Creation allows up to eight additional files.

Editing appends additional files instead of replacing the existing gallery.

## 15.4 Maximum sizes

Listing uploads allow 10 MB per file.

Maximum number of files for listing create/edit is nine:

- One cover.
- Eight gallery additions.

AI image search and host AI memory checks allow 5 MB per image.

## 15.5 AI image security

Stored AI images must use public HTTPS URLs on `res.cloudinary.com`.

The AI client:

- Rejects HTTP URLs.
- Rejects non-Cloudinary hosts.
- Rejects credentials in URLs.
- Rejects private DNS addresses.
- Rejects redirects in image download.
- Limits bytes to 5 MB.
- Forces Cloudinary JPEG transformation for indexing.
- Times out downloads.

---

## 16. Map and geocoding

## 16.1 Geocoding

During listing creation, `@mapbox/mapbox-sdk/services/geocoding` sends `listing.location` to Mapbox.

The first geometry is stored in `listing.geometry`.

If geocoding has no result, the current controller may throw rather than create a fallback location.

## 16.2 Map display

The map script:

- Reads `mapToken`.
- Reads listing title and geometry coordinates.
- Creates a Mapbox map.
- Adds a red marker.
- Adds a location popup.

Listing coordinate order is `[longitude, latitude]`, as required by Mapbox.

---

## 17. Validation and error handling

## 17.1 Joi validation

Server-side listing validation checks:

- Required title.
- Required description.
- Required location.
- Required country.
- Required price.
- Valid category if supplied.

Review validation checks:

- Rating 1 through 5.
- Required comment.

AI search validation checks text length and optional filters.

## 17.2 Client validation

Forms include `.needs-validation`.

Shared `script.js`:

- Prevents submission if `checkValidity()` fails.
- Adds Bootstrap's `was-validated` class.
- Prevents duplicate submission.
- Restores submission state on browser back-navigation.

## 17.3 Flash messages

Connect-Flash is used for:

- Login/logout.
- Registration.
- Listing creation/update/deletion.
- Review creation/deletion.
- Authorization failures.
- AI scan success/failure.

## 17.4 Global error handling

The final Express middleware renders `views/error.ejs`.

It uses:

- `statusCode`, defaulting to 500.
- `message`, defaulting to “something went wrong”.

## 17.5 Async routes

`utils/wrapAsync.js` forwards rejected promise values to Express error handling.

---

## 18. Security controls

### Passwords

Passport-local-mongoose stores hash and salt fields and does not store plain-text passwords.

The password reset utility uses `setPassword()` and verifies through `authenticate()`.

### Authorization

Ownership checks protect listing and review modifications.

Admin routes protect trust review and scan actions.

### Credentials

Cloudflare credentials stay server-side in environment variables.

Database, Cloudinary and Mapbox credentials are not intentionally rendered in browser HTML.

### AI image requests

The AI client allows only Cloudinary HTTPS image URLs and public resolved IPv4 addresses.

### Form validation

Joi, Mongoose and browser validation provide separate validation layers.

### Session security

The app uses an Atlas Mongo session store and the `httpOnly` cookie flag.

For production, cookie `secure`, trust proxy and stronger CSP settings should be reviewed.

### Mass data operations

Seed and maintenance scripts require explicit flags or fixed Atlas configuration.

The AI indexing script targets stale metadata records only.

---

## 19. Testing

Tests use Node.js built-in `node:test`.

Run:

```bash
npm test
```

This executes:

```text
node --test
```

## 19.1 Test areas

### AI client

Tests verify:

- Credential handling.
- Cloudflare model identity.
- 768-dimensional vectors.
- Invalid/non-finite embeddings.
- Query/listing text prefixes.
- Image data URI generation.
- Cloudinary URL restrictions.
- Private network protections.
- Download size and redirect protections.
- Free-quota error handling.

### AI search

Tests cover:

- Cosine similarity.
- Reciprocal rank fusion.
- Text and image ranking.
- Stale embedding detection.
- Keyword fallback.
- Budget/category/destination parsing.
- Search controller behavior.

### Host checks

Tests cover:

- Same-host matches.
- Cross-host matches.
- Missing data.
- Price anomalies.
- Image-text mismatch.
- Category mismatch.
- No database writes during a check.
- AI provider fallback.

### Admin trust review

Tests cover:

- Admin middleware.
- Admin route guard.
- Scan persistence.
- Flagged and unflagged listing records.
- Dashboard summary values.
- Latest-scan grouping.

### Perceptual hash

Tests cover:

- Stable 64-bit hash output.
- Hamming distance.
- Duplicate hash behavior.

## 19.2 Current test status

A complete run performed during implementation passed:

```text
39/39 tests
```

Run the suite after code or dependency changes before deployment.

---

## 20. Database maintenance scripts

## 20.1 AI indexing

```bash
npm run index:ai
```

This script:

- Requires Cloudflare credentials.
- Connects to Atlas.
- Finds stale `ListingAI` records.
- Finds matching Listing documents.
- Refreshes stale metadata.
- Never modifies Listing documents.
- Stops if a provider error occurs.

It does not reindex metadata that already has valid current vectors.

## 20.2 User role

```bash
npm run user:role -- <username> admin
```

To revoke admin:

```bash
npm run user:role -- <username> user
```

This updates only `role`.

## 20.3 Password reset

```bash
node scripts/resetAdminPassword.js
```

The script:

- Targets `Jyoti` only.
- Requires an interactive terminal.
- Hides both password entries.
- Requires at least 12 characters.
- Confirms matching entries.
- Requires the account to be an administrator.
- Calls `setPassword()`.
- Calls `save()`.
- Authenticates the new password.
- Verifies the role remains `admin`.
- Does not print or store the plain-text password.

It is not a website password-reset flow.

## 20.4 Atlas seeding

```bash
node init/index.js --seed
```

The seed script:

- Requires Atlas configuration.
- Uses a fixed existing seed owner ID.
- Inserts only titles not already present.
- Requires an explicit `--seed` argument.

## 20.5 Image repair

`fixImages.js` updates missing Listing image URLs in Atlas.

Run it only if intentionally repairing empty image fields.

It is not an AI reindexing script.

---

## 21. Local setup

### Prerequisites

- Node.js 22 or a compatible modern Node release.
- MongoDB Atlas database.
- Cloudinary account.
- Mapbox token.
- Optional Cloudflare Workers AI credentials.
- A local interactive terminal for password reset.

### Install

```powershell
npm install
```

### Create `.env`

Populate all required variables, especially `ATLASDB_URL`, `SECRET`, Cloudinary values and Mapbox token.

### Run

```powershell
npm start
```

The application will listen on:

```text
http://127.0.0.1:8080
```

or whichever `PORT` is configured.

### Run tests

```powershell
npm test
```

### Assign an admin

```powershell
npm run user:role -- <existing-username> admin
```

Do not create a separate account merely to test admin features; use or promote an existing account.

---

## 22. Render deployment

The existing README says the application is deployed on Render.

## 22.1 Render environment variables

Configure:

- `ATLASDB_URL`
- `SECRET`
- `CLOUD_NAME`
- `CLOUD_API_KEY`
- `CLOUD_API_SECRET`
- `MAP_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`
- `CLOUDFLARE_API_TOKEN`

Set `NODE_ENV=production` if required.

Do not use a localhost MongoDB URL.

## 22.2 Render build/start

Expected start command:

```text
npm start
```

Node should execute `app.js`.

Render supplies `PORT`; the application uses `process.env.PORT`.

## 22.3 Production session settings

Review:

- `secure` cookies behind HTTPS.
- Express `trust proxy`.
- Cookie domain.
- Session secret rotation.
- Mongo session collection indexing.

## 22.4 Cloudflare free tier

Keep Cloudflare on the free tier.

Do not enable paid usage or automatic paid fallback.

If quota is exhausted or credentials fail:

- Search falls back to keywords.
- Host checks show unavailable or fallback behavior.
- Admin scans do not save a partial AI result.

## 22.5 Render verification

Production verification requires:

- Opening the deployed public URL.
- Testing signup/login.
- Testing listing CRUD.
- Testing Cloudinary uploads.
- Testing text search.
- Testing reference-image search.
- Testing host AI check.
- Testing admin routes with an actual admin.
- Testing AI unavailable behavior.

Do not claim Render verification unless these deployed workflows have been tested.

---

## 23. Troubleshooting

## “Cloudflare Workers AI is unavailable”

Check:

- `CLOUDFLARE_ACCOUNT_ID`
- `CLOUDFLARE_API_TOKEN`
- Account free-tier quota.
- Network access to Cloudflare.
- Credentials are present in the environment.

Keyword search and normal browsing should still work.

## “ATLASDB_URL is required”

Create or configure `ATLASDB_URL`.

The URL must be a MongoDB Atlas `.mongodb.net` URL.

## MongoDB connection fails

Check:

- IP allowlist.
- Atlas username/password.
- Database name.
- SRV DNS.
- Network access.
- Atlas cluster availability.

## Cloudinary upload fails

Check:

- `CLOUD_NAME`
- `CLOUD_API_KEY`
- `CLOUD_API_SECRET`
- Allowed file format.
- File size limit.

## Map does not render

Check:

- `MAP_TOKEN`.
- Mapbox browser token permissions.
- Listing geometry.
- Geocoding result.
- Browser network access.

## Search returns no results

Check:

- Active hard filters.
- Category conflict.
- Destination.
- Price range.
- Listing fields.
- Case-insensitive keyword matches.

## Host check returns no semantic results

Cloudflare may be unavailable or the current AI request may have failed.

The host check should remain a non-blocking UI fallback.

## Admin scan does not save results

The scan intentionally stops and surfaces an error if Cloudflare is unavailable during the snapshot.

No partial scan should be saved.

## Password reset is refused

Run from a real interactive terminal.

Do not pass a password or username in shell arguments.

Make sure the account exists and still has the `admin` role.

---

## 24. Known limitations

- AI signals are heuristic review aids, not certainty or fraud proof.
- Price anomaly detection depends on enough same-category records.
- Category and image-text mismatch detection uses embeddings and heuristics.
- A visually similar image may not represent duplicate ownership.
- A textually similar listing may be genuine.
- Cloudflare quota may make AI unavailable.
- Image-search relevance depends on metadata freshness and provider behavior.
- The existing Mongoose admin review status has no separate “Clarification requested” enum; clarification is represented by the clarificationRequest field while status may remain Pending or Escalated.
- The public UI may display no technical AI details and must rely on normal property-card presentation.
- Cloudinary assets are not automatically deleted when listing documents are deleted.
- Geocoding relies on Mapbox and may vary based on location ambiguity.
- Seed scripts and maintenance utilities can affect Atlas data and should be used carefully.
- The exact deployed service may differ from local code until deployed.
- Security headers and stronger production cookie settings may require future hardening.

---

## 25. File reference

### Core application

- [app.js](app.js): Express startup, sessions, Passport, route mounting.
- [middleware.js](middleware.js): login, owner, review-author and admin authorization.
- [schema.js](schema.js): Joi listing/review/AI search validation.
- [CloudConfig.js](CloudConfig.js): Cloudinary configuration.

### Routes

- [routes/listing.js](routes/listing.js): Listing and host AI routes.
- [routes/reviews.js](routes/reviews.js): Review routes.
- [routes/user.js](routes/user.js): Authentication routes.
- [routes/aiAdmin.js](routes/aiAdmin.js): Admin AI routes.

### Controllers

- [controllers/listing.js](controllers/listing.js): Listing CRUD and AI search.
- [controllers/reviews.js](controllers/reviews.js): Review CRUD.
- [controllers/users.js](controllers/users.js): Signup/login/logout.
- [controllers/hostAi.js](controllers/hostAi.js): Host draft checks.
- [controllers/aiAdmin.js](controllers/aiAdmin.js): Scan and human review.

### Models

- [models/listing.js](models/listing.js): Listing schema.
- [models/review.js](models/review.js): Review schema.
- [models/user.js](models/user.js): User/admin schema.
- [models/listingAI.js](models/listingAI.js): AI metadata.
- [models/aiTrustReview.js](models/aiTrustReview.js): Stored trust scan and decisions.

### AI utilities

- [utils/aiClient.js](utils/aiClient.js): Cloudflare client and image security.
- [utils/aiSearch.js](utils/aiSearch.js): Embeddings, freshness, cosine similarity and RRF.
- [utils/aiTrust.js](utils/aiTrust.js): Duplicate, price and consistency heuristics.
- [utils/perceptualHash.js](utils/perceptualHash.js): Perceptual hashing.
- [utils/atlasDatabaseUrl.js](utils/atlasDatabaseUrl.js): Atlas URL validation.

### Views

- [views/layouts/boilerplate.ejs](views/layouts/boilerplate.ejs): Shared layout.
- [views/includes/navbar.ejs](views/includes/navbar.ejs): Main navigation.
- [views/listings/index.ejs](views/listings/index.ejs): Listing browse/search page.
- [views/listings/show.ejs](views/listings/show.ejs): Listing details.
- [views/listings/new.ejs](views/listings/new.ejs): Create listing.
- [views/listings/edit.ejs](views/listings/edit.ejs): Edit listing.
- [views/listings/_hostAiCheck.ejs](views/listings/_hostAiCheck.ejs): Host check UI.
- [views/ai/review.ejs](views/ai/review.ejs): Admin dashboard.
- [views/users/login.ejs](views/users/login.ejs): Login.
- [views/users/signup.ejs](views/users/signup.ejs): Signup.

### Scripts and maintenance

- [scripts/indexListingAI.js](scripts/indexListingAI.js): Refresh stale AI metadata.
- [scripts/setUserRole.js](scripts/setUserRole.js): Assign or revoke admin role.
- [scripts/resetAdminPassword.js](scripts/resetAdminPassword.js): Secure hidden terminal password reset.
- [scripts/prepare-own-images.js](scripts/prepare-own-images.js): Helper for preparing seed evaluation images.
- [init/index.js](init/index.js): Optional Atlas seed script.
- [fixImages.js](fixImages.js): Repair missing Listing image URLs.

### Tests

- [tests/](tests/)
