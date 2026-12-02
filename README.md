# 🌍 Wanderlust - Travel Listing & Booking Platform

![Node.js](https://img.shields.io/badge/Node.js-22.x-green)
![Express.js](https://img.shields.io/badge/Express.js-Backend-black)
![MongoDB](https://img.shields.io/badge/MongoDB-Database-green)
![Cloudinary](https://img.shields.io/badge/Cloudinary-Image%20Storage-blue)
![License](https://img.shields.io/badge/License-MIT-yellow)

---

# ✨ Airbnb-Inspired Travel Accommodation Platform

Wanderlust is a full-stack travel accommodation platform inspired by Airbnb that allows users to explore destinations, create property listings, upload images, leave reviews, and manage travel stays through a secure and user-friendly interface.

The application follows the MVC (Model-View-Controller) architecture and implements secure authentication, authorization, image management, and cloud database integration.

---

## 🚀 Live Demo

🔗 https://wanderlust-h0hr.onrender.com


## 📸 Project Screenshots

### 🏠 Home Page

_Add screenshot here_

### 🏡 Listing Details Page

_Add screenshot here_

### ➕ Create Listing

_Add screenshot here_

### ⭐ Reviews & Ratings

_Add screenshot here_

---

## 📖 Project Overview

Wanderlust enables travelers to discover unique accommodations while allowing property owners to list and manage their stays.

Users can:

- Browse travel destinations
- Create and manage property listings
- Upload accommodation images
- Add reviews and ratings
- Securely register and log in
- Edit and delete their own listings
- Manage reviews with ownership control

---

# ✨ Features

## 👤 User Authentication

- User Registration
- User Login
- User Logout
- Session-Based Authentication
- Password Hashing using Passport Local Mongoose
- Flash Messages for Authentication Feedback

---

## 🏡 Listing Management

- Create New Listings
- View All Listings
- View Individual Listings
- Edit Existing Listings
- Delete Listings
- Category-Based Organization
- Owner-Based Listing Control

---

## 📷 Image Uploads

- Upload Property Images
- Cloudinary Integration
- Cloud-Based Image Storage
- Automatic Image URL Management
- Optional listing photo galleries; the existing main image remains the cover

---

## ⭐ Reviews & Ratings

- Add Reviews
- Delete Reviews
- Star Rating System
- Review Ownership Verification

---

## 🔐 Authorization

- Only Listing Owners Can Edit Listings
- Only Listing Owners Can Delete Listings
- Only Review Authors Can Delete Reviews
- Route Protection Middleware

---

## 🛡️ Security Features

- Passport Authentication
- Session Management
- Password Hashing
- Authorization Middleware
- Authentication Middleware
- Joi Data Validation
- MongoDB Session Store
- Error Handling Middleware
- Protected Routes

---

# 🛠️ Tech Stack

## Frontend

- HTML5
- CSS3
- JavaScript
- Bootstrap 5
- EJS

---

## Backend

- Node.js
- Express.js

---

## Database

- MongoDB Atlas
- Mongoose ODM

---

## Authentication

- Passport.js
- Passport Local
- Passport Local Mongoose

---

## Cloud Services

- Cloudinary

---

## Additional Packages

- Multer
- Multer Storage Cloudinary
- Connect Flash
- Connect Mongo
- Express Session
- Method Override
- Joi
- Dotenv

---

# 🏗️ System Architecture

```text
                    ┌─────────────┐
                    │    User     │
                    └──────┬──────┘
                           │
                           ▼
                 ┌──────────────────┐
                 │   EJS Frontend   │
                 └────────┬─────────┘
                          │
                          ▼
                 ┌──────────────────┐
                 │ Express.js Server│
                 └────────┬─────────┘
                          │
         ┌────────────────┼────────────────┐
         ▼                                 ▼

┌──────────────────┐          ┌──────────────────┐
│ Passport.js Auth │          │   Cloudinary     │
│ Authentication   │          │ Image Storage    │
└──────────────────┘          └──────────────────┘

                          │
                          ▼

                 ┌──────────────────┐
                 │ MongoDB Atlas    │
                 │ Listings         │
                 │ Reviews          │
                 │ Users            │
                 └──────────────────┘
```

---

# 🔄 Application Workflow

```text
User Registration/Login
          │
          ▼
Browse Listings
          │
          ▼
View Listing Details
          │
          ▼
Add Reviews & Ratings
          │
          ▼
Create/Edit/Delete Listings
          │
          ▼
Upload Images to Cloudinary
          │
          ▼
Store Data in MongoDB Atlas
```

---

# 🔗 RESTful Routes

| Method | Route | Description |
|----------|----------|-------------|
| GET | /listings | View all listings |
| GET | /listings/:id | View single listing |
| POST | /listings | Create listing |
| GET | /listings/new | Create listing page |
| GET | /listings/:id/edit | Edit listing page |
| PUT | /listings/:id | Update listing |
| DELETE | /listings/:id | Delete listing |
| POST | /listings/:id/reviews | Add review |
| DELETE | /listings/:id/reviews/:reviewId | Delete review |
| GET | /signup | User registration |
| POST | /signup | Register user |
| GET | /login | Login page |
| POST | /login | Authenticate user |
| GET | /logout | Logout user |

---

# 📂 Project Structure

```text
wanderlust/
│
├── controllers/
│   ├── listings.js
│   ├── reviews.js
│   └── users.js
│
├── models/
│   ├── listing.js
│   ├── review.js
│   └── user.js
│
├── routes/
│   ├── listing.js
│   ├── review.js
│   └── user.js
│
├── views/
│   ├── listings/
│   ├── users/
│   ├── layouts/
│   └── includes/
│
├── public/
│   ├── css/
│   ├── js/
│   └── images/
│
├── middleware.js
├── schema.js
├── cloudConfig.js
├── app.js
├── package.json
├── .env
└── README.md
```

---

# 🗄️ Database Design

## User Schema

```javascript
{
 username: String,
 email: String,
 password: String,
 role: "user" | "admin"
}
```

The role defaults to `user`; administrators are provisioned manually with the `user:role` command above.

---

## Listing Schema

```javascript
{
 title: String,
 description: String,
 image: Object,
 price: Number,
 location: String,
 country: String,
 category: String,
 owner: ObjectId,
 reviews: [ObjectId]
}
```

---

## Review Schema

```javascript
{
 comment: String,
 rating: Number,
 author: ObjectId
}
```

---

# ⚙️ Installation Guide

## 1️⃣ Clone Repository

```bash
git clone https://github.com/YOUR_USERNAME/Wanderlust.git
```

## 2️⃣ Navigate to Project

```bash
cd Wanderlust
```

## 3️⃣ Install Dependencies

```bash
npm install
```

## 4️⃣ Create .env File

```env
ATLASDB_URL=your_mongodb_atlas_connection_string

SECRET=your_secret_key

CLOUD_NAME=your_cloudinary_name

CLOUD_API_KEY=your_cloudinary_api_key

CLOUD_API_SECRET=your_cloudinary_api_secret

MAP_TOKEN=your_mapbox_token

```

`ATLASDB_URL` must be a MongoDB Atlas connection string. The application uses this same URL for listings, users, reviews, and sessions, and will not fall back to a local MongoDB instance. For local development, store it in `.env`; for Render, configure `ATLASDB_URL` in the service's environment settings. The server will not start if the variable is missing, invalid, or the Atlas connection fails.

## 5️⃣ Run Application

```bash
npm start
```

or

```bash
nodemon app.js
```

## 6️⃣ Open Browser

```text
http://localhost:8080
```

## 🤖 Optional Multimodal AI Discovery

Wanderlust has three separate AI-assisted features: public property search, a host-side draft check, and an admin-only trust-review dashboard. They run through the existing Node.js/Express application and Cloudflare Workers AI; there is no second Render service, Python server, or local AI port. Text and image embeddings use Cloudflare's `@cf/google/embeddinggemma-2` model and are stored as AI metadata separate from Listing documents. AI outputs are relevance rankings or potential review signals, not proof of fraud or property authenticity.

For the deployed Render service, set `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` in Render's environment settings. The token must have Workers AI permissions. Keep credentials server-side and never commit `.env` or credentials to the repository. Keep the Cloudflare account on Workers Free: its 10,000-Neuron daily allocation is shared across the account, and requests fail when the free quota is exhausted. Do not upgrade to Workers Paid or enable paid overages.

### AI property search

The public search form accepts a text description, an optional reference image, or both. Text and reference images are embedded, then compared with each eligible listing's text, cover-photo and gallery-photo embeddings. When both query types are provided, the ranked results are combined using reciprocal-rank fusion. The results page shows normal property cards; technical ranks and similarity scores are not part of the visitor-facing cards.

Search also supports category, destination and minimum/maximum price constraints. Category and destination may be selected in the form or inferred from the query when possible; explicit price limits in the query are parsed as filters. These filters narrow the candidate listings before AI ranking. Reference-image search accepts JPEG, PNG or WebP images up to 5 MB.

If Cloudflare is unavailable or its credentials are not configured, AI search logs the provider error and falls back to ordinary MongoDB keyword matching across title, location and country, while retaining the selected hard filters. This fallback does not provide semantic or visual ranking; image-only searches cannot get image-based relevance without Cloudflare. The regular listings page and its normal category/keyword browsing do not depend on AI.

### Listing AI metadata and indexing

The `listing_ai_features` collection stores AI-generated metadata separately from listings, including text embeddings, cover/gallery image embeddings, model/version and source fingerprints, plus perceptual image hashes used by duplicate-photo checks. Cloudinary listing images are fetched through public HTTPS URLs before they are sent for embedding. Metadata generation does not rewrite Listing documents.

New and edited listings schedule metadata indexing in the background, so a provider error is logged and does not block the listing save. Search and trust scans refresh missing or stale features when needed. A metadata record is considered current only when its source text/image fingerprints, model version, vector dimensions and gallery-image count are valid. Existing valid embeddings should not be reindexed unnecessarily. To refresh stale records manually from an environment with the required database and Cloudflare credentials:

```bash
npm run index:ai
```

The indexing script does not run at application startup and never modifies Listing documents. It refreshes stale AI metadata and stops scheduling additional work after a provider failure.

### Host AI listing check

Logged-in hosts can run the optional check from the create-listing form (`POST /listings/ai-check`) or an edit form (`POST /listings/:id/ai-check`). The edit check is restricted to the listing owner and excludes the listing being edited from comparison results. Draft photos are processed in memory for the check; the check itself does not create, save, reject or delete a listing, and does not block normal publishing.

The draft is checked against existing listings from both the same host and other hosts for:

- Potential duplicate or visually similar photos, using perceptual hashes and image-embedding similarity across cover and gallery images.
- Potentially duplicate listing details, using normalized-title and text-embedding comparisons.
- Price outliers compared with prices in the same property category; this check runs only when there are at least five usable prices in that category.
- Possible category/content mismatches, including text that appears inconsistent with the selected category.
- Possible image/description and image/category mismatches, using the existing image and text embeddings.
- Missing or invalid listing information and unusually high photo counts.

Results are advisory. A visual or content mismatch can be uncertain, and a check cannot guarantee a listing is genuine or unique. When Cloudflare is unavailable, the host check can use a limited title-keyword fallback; semantic and image-based analysis is unavailable, and the result indicates the AI limitation. Hosts can review the match information, adjust the listing or photos, and rerun the check.

## 🛡️ Admin AI Trust Review & Results

The admin tools are restricted to accounts with an explicitly assigned `admin` role. Existing accounts remain regular users unless an operator promotes them. With the app's Atlas connection configured locally, assign a role with:

```bash
npm run user:role -- <existing-username> admin
```

Use `user` instead of `admin` to revoke the role. The command updates only the selected account's role. Admins can open **AI Trust & Results** to scan every existing listing and review actual, explainable signals including duplicate/similar photos, potentially duplicate listing details, category price outliers, content mismatches, and missing information. Dashboard counts come from the latest completed scan; they are not accuracy or fraud-probability metrics. Admin decisions are human-only and never automatically edit a listing, remove content, or suspend an account. Clarification requests are recorded for the admin and are not emailed automatically.

The admin workflow is separate from the host check. Server-side admin authorization protects the scan, dashboard and review-action routes. A scan loads the listing catalog, ensures the relevant AI metadata is available, calculates duplicate/similar-photo and listing-pair signals, checks category price outliers and possible text/image/category inconsistencies, identifies missing information, then saves scan results in the `ai_trust_reviews` collection. It does not modify any Listing documents. If Cloudflare or required AI metadata is unavailable, the scan reports a failure rather than presenting a successful scan with fabricated results; perceptual-hash failures are tracked separately from other available signals.

The dashboard reports actual counts from the latest completed scan, such as scanned listings, listings requiring review, similar listing pairs, potential duplicate listings/photos, price anomalies, content inconsistencies and missing information. These are counts of signals, not model accuracy, precision, recall, fraud probabilities or confirmed violations. Admins can inspect a listing's signals and related listings, add an admin note, record a clarification request, mark a case legitimate or escalate it. Recording a clarification request does not email the host; an admin can use the provided contact link separately.

To securely reset the existing `Jyoti` administrator account's password against the configured Atlas database, run `node scripts/resetAdminPassword.js` in a local interactive terminal. Enter and confirm the new password at the hidden prompts; do not pass it as a command-line argument. The script uses the existing passport-local-mongoose password hashing and verifies the saved password without changing the account role.

---

# ☁️ Deployment

The application is deployed using:

- Render (Backend Hosting)
- MongoDB Atlas (Database Hosting)
- Cloudinary (Image Storage)

Set `ATLASDB_URL` in the Render environment using the same Atlas database configured for local development. Do not use a localhost MongoDB URL. The existing Render web service calls Cloudflare Workers AI server-to-server using the Render environment variables above; the website's public URL and port remain unchanged. Keep the account on Workers Free so quota exhaustion fails closed instead of creating paid overages.

Listings keep their existing `image` as the cover. Owners can optionally add up to eight extra gallery photos per upload; JPEG, PNG, WebP, AVIF, HEIC/HEIF, GIF, BMP, and TIFF image formats are allowed (up to 10 MB per photo). Editing appends photos without replacing the cover or removing existing gallery photos.

---

# 🎓 Key Concepts Implemented

- MVC Architecture
- RESTful APIs
- CRUD Operations
- Authentication & Authorization
- Session Management
- Middleware
- Image Upload Handling
- Cloud Storage Integration
- Data Validation
- Error Handling
- Responsive Web Design

---

# 📊 Project Highlights

| Feature | Status |
|----------|--------|
| User Authentication | ✅ |
| Property Listings | ✅ |
| Reviews & Ratings | ✅ |
| Image Uploads | ✅ |
| Cloud Storage | ✅ |
| Authorization | ✅ |
| MongoDB Integration | ✅ |
| Responsive UI | ✅ |
| Deployment Ready | ✅ |

---

# 🎯 Learning Outcomes

Through this project, I gained practical experience with:

- Full Stack Web Development
- MVC Architecture
- RESTful API Development
- Authentication & Authorization
- MongoDB Database Design
- Cloudinary Integration
- Session Management
- Middleware Design
- File Upload Handling
- Error Handling
- Deployment & Hosting

---
